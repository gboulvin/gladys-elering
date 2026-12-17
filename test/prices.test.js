import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  analyse,
  cheapestAhead,
  clearPriceCache,
  fetchPrices,
  levelOf,
  loadPrices,
  priceKwh,
} from '../src/prices.js';
import { normalizeConfig } from '../src/config.js';

const config = normalizeConfig();
const NOW = Date.parse('2026-06-15T10:30:00Z'); // 13:30 in Tallinn
const hour = (h) => Date.parse(`2026-06-15T${String(h).padStart(2, '0')}:00:00Z`) / 1000;

// Prices in EUR/MWh: 08:00Z..13:00Z (11:00..16:00 in Tallinn).
const ENTRIES = [
  { timestamp: hour(8), price: 100 },
  { timestamp: hour(9), price: 40 },
  { timestamp: hour(10), price: 50 },
  { timestamp: hour(11), price: 300 },
  { timestamp: hour(12), price: -10 },
];

const mockApi = (t, body, status = 200) =>
  t.mock.method(globalThis, 'fetch', async () => ({
    ok: status === 200,
    status,
    json: async () => body,
  }));

test('priceKwh converts EUR/MWh without VAT to EUR/kWh with VAT', () => {
  assert.equal(priceKwh(100, 24), 0.124);
  assert.equal(priceKwh(-10, 0), -0.01);
});

test('levelOf compares the price with the thresholds', () => {
  assert.equal(levelOf(0.05, config), 'cheap');
  assert.equal(levelOf(0.1, config), 'normal');
  assert.equal(levelOf(0.2, config), 'expensive');
});

test('analyse picks the running and the next slot and the day figures', () => {
  const result = analyse(ENTRIES, config, NOW);
  assert.equal(result.current.price, priceKwh(50, 24));
  assert.equal(result.next.price, priceKwh(300, 24));
  assert.equal(result.level, 'normal');
  assert.equal(result.cheapest.price, priceKwh(-10, 24));
  assert.equal(result.dearest.price, priceKwh(300, 24));
  assert.equal(result.average, priceKwh(96, 24));
});

test('analyse reports no current price when the schedule stops before now', () => {
  const result = analyse(ENTRIES, config, NOW + 5 * 3_600_000);
  assert.equal(result.current, null);
  assert.equal(result.level, null);
});

test('cheapestAhead looks at the running slot and the next hours only', () => {
  assert.equal(cheapestAhead(ENTRIES, config, 1, NOW).price, priceKwh(50, 24));
  assert.equal(cheapestAhead(ENTRIES, config, 3, NOW).price, priceKwh(-10, 24));
  assert.equal(cheapestAhead([], config, 3, NOW), null);
});

test('fetchPrices reads the zone and sorts the rows', async (t) => {
  const api = mockApi(t, {
    success: true,
    data: {
      ee: [
        { timestamp: 2, price: 5 },
        { timestamp: 1, price: 4 },
      ],
      fi: [],
    },
  });
  const rows = await fetchPrices('ee', NOW);
  assert.deepEqual(rows, [
    { timestamp: 1, price: 4 },
    { timestamp: 2, price: 5 },
  ]);
  assert.match(
    api.mock.calls[0].arguments[0],
    /^https:\/\/dashboard\.elering\.ee\/api\/nps\/price\?start=/,
  );
});

test('fetchPrices rejects an HTTP error and a missing zone', async (t) => {
  mockApi(t, {}, 500);
  await assert.rejects(fetchPrices('ee'), /HTTP 500/);
  t.mock.restoreAll();
  mockApi(t, { success: true, data: {} });
  await assert.rejects(fetchPrices('ee'), /no prices/);
});

test('loadPrices caches, forces a refresh, and serves the cache when the API is down', async (t) => {
  clearPriceCache();
  const api = mockApi(t, { success: true, data: { ee: [{ timestamp: 1, price: 4 }] } });
  await loadPrices(config, { now: NOW });
  await loadPrices(config, { now: NOW + 60_000 });
  assert.equal(api.mock.callCount(), 1, 'second call served from the cache');
  await loadPrices(config, { now: NOW + 60_000, force: true });
  assert.equal(api.mock.callCount(), 2);

  t.mock.restoreAll();
  mockApi(t, {}, 503);
  const stale = await loadPrices(config, { now: NOW + 3_600_000 });
  assert.equal(stale.length, 1, 'stale cache beats an error');
  clearPriceCache();
  await assert.rejects(loadPrices(config, { now: NOW }), /HTTP 503/);
});
