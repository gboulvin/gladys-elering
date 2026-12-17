import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import {
  DEVICE_BLUEPRINTS,
  buildDiscoveredDevices,
  findBlueprintByDevice,
} from '../src/devices/index.js';
import { PRICE_LEVEL_TRIGGER, eleringPrice, resetLevel } from '../src/devices/elering.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { PRICE_OVERVIEW_WIDGET, WIDGETS } from '../src/widgets.js';
import { clearPriceCache } from '../src/prices.js';
import { normalizeConfig } from '../src/config.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig();
const declarationOf = (list, key) => manifest[list].find((entry) => entry.key === key);
const keysOf = (list) => (list ?? []).map((entry) => entry.key);

// A schedule around "now": the running hour, then cheaper or dearer ones.
function mockApi(t, prices) {
  const base = Math.floor(Date.now() / 3_600_000) * 3_600;
  const rows = prices.map((price, i) => ({ timestamp: base + i * 3_600, price }));
  t.mock.method(globalThis, 'fetch', async () => ({
    ok: true,
    status: 200,
    json: async () => ({ success: true, data: { ee: rows } }),
  }));
}

test.beforeEach(() => {
  clearPriceCache();
  resetLevel();
});

test('Gladys accepts the discovery payload, every feature has its columns', async () => {
  const gladys = createFakeGladys();
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
  assert.equal(gladys.fake.discoveredDevices.length, DEVICE_BLUEPRINTS.length);
  for (const device of buildDiscoveredDevices(gladys, config)) {
    for (const feature of device.features) {
      for (const column of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
        assert.notEqual(feature[column], undefined, `${feature.external_id}.${column}`);
      }
      assert.ok(feature.min <= feature.max);
    }
  }
});

test('findBlueprintByDevice routes the device back to its blueprint', () => {
  const gladys = createFakeGladys();
  const external_id = eleringPrice.deviceExternalId(gladys);
  assert.equal(findBlueprintByDevice(gladys, { external_id }), eleringPrice);
  assert.equal(findBlueprintByDevice(gladys, { external_id: 'nope' }), undefined);
});

test('onPoll publishes the price states', async (t) => {
  mockApi(t, [50, 300]);
  const gladys = createFakeGladys();
  await eleringPrice.onPoll(gladys, config);
  const featureIds = new Set(
    buildDiscoveredDevices(gladys, config)[0].features.map((f) => f.external_id),
  );
  assert.ok(gladys.fake.states.length >= 2);
  for (const { device_feature_external_id: id } of gladys.fake.states) {
    assert.ok(featureIds.has(id), `unknown feature ${id}`);
  }
});

test('the level trigger fires on a change only, with declared data', async (t) => {
  const gladys = createFakeGladys();
  mockApi(t, [50]); // 0.062 EUR/kWh: normal
  await eleringPrice.onPoll(gladys, config);
  await eleringPrice.onPoll(gladys, config);
  assert.equal(gladys.fake.sceneEvents.length, 0, 'first poll and repeat fire nothing');

  clearPriceCache();
  t.mock.restoreAll();
  mockApi(t, [400]); // expensive
  await eleringPrice.onPoll(gladys, config);
  assert.equal(gladys.fake.sceneEvents.length, 1);
  const [{ key, data }] = gladys.fake.sceneEvents;
  assert.equal(key, PRICE_LEVEL_TRIGGER);
  assert.equal(data.level, 'expensive');
  assert.equal(data.previous_level, 'normal');
  const trigger = declarationOf('scene_triggers', PRICE_LEVEL_TRIGGER);
  const declared = [...keysOf(trigger.fields), ...keysOf(trigger.variables)];
  for (const [k, v] of Object.entries(data)) {
    assert.ok(declared.includes(k), `data.${k} is not declared`);
    assert.ok(typeof v !== 'object');
  }
  assert.equal(data.device, eleringPrice.deviceExternalId(gladys));
});

test('refresh_prices publishes states, never fires an event, and returns its outputs', async (t) => {
  const gladys = createFakeGladys();
  mockApi(t, [50]);
  await eleringPrice.onPoll(gladys, config);
  clearPriceCache();
  t.mock.restoreAll();
  mockApi(t, [400]);
  const outputs = await SCENE_ACTIONS.refresh_prices(gladys, { fields: {}, config });
  assert.equal(gladys.fake.sceneEvents.length, 0);
  assert.equal(typeof outputs.price, 'number');
  for (const key of Object.keys(outputs)) {
    assert.ok(keysOf(declarationOf('scene_actions', 'refresh_prices').outputs).includes(key));
  }
});

test('get_cheapest_hour returns the declared outputs', async (t) => {
  mockApi(t, [300, 20, 100]);
  const gladys = createFakeGladys();
  const outputs = await SCENE_ACTIONS.get_cheapest_hour(gladys, { fields: { hours: 3 }, config });
  assert.equal(outputs.found, true);
  assert.equal(outputs.price, 0.0248);
  assert.match(outputs.start_time, /^\d\d:\d\d$/);
  const declared = keysOf(declarationOf('scene_actions', 'get_cheapest_hour').outputs);
  assert.deepEqual(Object.keys(outputs).sort(), [...declared].sort());
});

test('get_cheapest_hour reports found: false on an empty schedule', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => ({
    ok: true,
    status: 200,
    json: async () => ({ success: true, data: { ee: [] } }),
  }));
  const outputs = await SCENE_ACTIONS.get_cheapest_hour(createFakeGladys(), {
    fields: {},
    config,
  });
  assert.equal(outputs.found, false);
});

test('the widget content is valid, live tile bound to a published feature', async (t) => {
  mockApi(t, [50, 300]);
  const gladys = createFakeGladys();
  const content = await WIDGETS[PRICE_OVERVIEW_WIDGET].get(gladys, {
    settings: {},
    language: 'en',
    units: 'metric',
    config,
  });
  assert.deepEqual(validateWidgetContent(content), []);
  const featureIds = buildDiscoveredDevices(gladys, config)[0].features.map((f) => f.external_id);
  const tile = content.components.find((c) => c.device_feature);
  assert.ok(featureIds.includes(tile.device_feature));
});

test('the widget degrades to a valid message when Elering is down', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('offline');
  });
  const content = await WIDGETS[PRICE_OVERVIEW_WIDGET].get(createFakeGladys(), {
    settings: {},
    language: 'en',
    units: 'metric',
    config,
  });
  assert.deepEqual(validateWidgetContent(content), []);
});

test('the widget refresh button is handled and answers a short toast', async (t) => {
  mockApi(t, [50]);
  const gladys = createFakeGladys();
  const message = await WIDGETS[PRICE_OVERVIEW_WIDGET].action(gladys, {
    actionKey: 'refresh',
    params: {},
    config,
  });
  assert.ok(message.en.length <= 200);
  await assert.rejects(
    WIDGETS[PRICE_OVERVIEW_WIDGET].action(gladys, { actionKey: 'nope', params: {}, config }),
  );
});

test('the test_connection action reports the prices loaded', async (t) => {
  mockApi(t, [50, 60]);
  const message = await eleringPrice.actions.test_connection(createFakeGladys(), { config });
  assert.match(message.en, /2 prices loaded/);
});
