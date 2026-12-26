// -----------------------------------------------------------------------------
// Elering open data: Nord Pool day-ahead electricity prices (no account, no key).
// https://dashboard.elering.ee/api/nps/price?start=...&end=... answers
// `{ success, data: { ee: [{ timestamp, price }], fi: [...], ... } }`, with the
// timestamp in seconds and the price in EUR/MWh, without VAT. A slot lasts one
// hour or 15 minutes depending on the day: nothing here assumes its length.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'elering' });

const API_URL = 'https://dashboard.elering.ee/api/nps/price';
const HOUR_MS = 3_600_000;
// Prices of the next day are published around 14:00 local time: refetching every
// half hour is cheap and picks them up soon after.
const CACHE_TTL_MS = 30 * 60_000;
// Day boundaries follow the Estonian clock, whatever the zone picked.
const TIME_ZONE = 'Europe/Tallinn';

export const LEVELS = { CHEAP: 'cheap', NORMAL: 'normal', EXPENSIVE: 'expensive' };

/**
 * Fetch the prices from yesterday to the end of tomorrow for a zone.
 * @returns {Promise<{ timestamp: number, price: number }[]>} sorted by time
 */
export async function fetchPrices(area, now = Date.now()) {
  const start = new Date(now - 24 * HOUR_MS).toISOString();
  const end = new Date(now + 48 * HOUR_MS).toISOString();
  const url = `${API_URL}?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`;
  logger.debug('Elering request ->', url);

  const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
  if (!response.ok) {
    throw new Error(`Elering HTTP ${response.status}`);
  }
  const body = await response.json();
  const rows = body?.data?.[area];
  if (body?.success === false || !Array.isArray(rows)) {
    throw new Error(`Elering returned no prices for the zone "${area}"`);
  }
  return rows
    .map((row) => ({ timestamp: Number(row.timestamp), price: Number(row.price) }))
    .filter((row) => Number.isFinite(row.timestamp) && Number.isFinite(row.price))
    .sort((a, b) => a.timestamp - b.timestamp);
}

let cache;

/** Forget the cached prices (tests). */
export function clearPriceCache() {
  cache = undefined;
}

/**
 * Prices of the configured zone, from a cache refreshed every 30 minutes.
 * When the API is down, the cached prices (same zone) are served as long as
 * they exist: they are a day-ahead schedule, still right for hours.
 */
export async function loadPrices(config, { force = false, now = Date.now() } = {}) {
  const fresh = cache && cache.area === config.area && now - cache.fetchedAt < CACHE_TTL_MS;
  if (fresh && !force) {
    return cache.entries;
  }
  try {
    const entries = await fetchPrices(config.area, now);
    cache = { area: config.area, fetchedAt: now, entries };
    return entries;
  } catch (err) {
    if (cache && cache.area === config.area) {
      logger.warn(`Elering unreachable, serving the cached prices: ${err.message}`);
      return cache.entries;
    }
    throw err;
  }
}

/** EUR/MWh without VAT -> EUR/kWh with VAT, rounded to 5 decimals. */
export function priceKwh(eurPerMwh, vatPercent) {
  return Math.round((eurPerMwh / 1000) * (1 + vatPercent / 100) * 1e5) / 1e5;
}

// Built once: each Intl.DateTimeFormat holds native memory the GC does not
// see, so creating one per call makes the container grow until it is killed.
const DAY_FORMAT = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE });
const TIME_FORMAT = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
});

/** Calendar day (YYYY-MM-DD) of a moment, on the Estonian clock. */
export function localDay(ms) {
  return DAY_FORMAT.format(new Date(ms));
}

/** HH:MM of a moment, on the Estonian clock. */
export function localTime(ms) {
  return TIME_FORMAT.format(new Date(ms));
}

export function levelOf(price, config) {
  if (price <= config.cheap_threshold) {
    return LEVELS.CHEAP;
  }
  if (price >= config.expensive_threshold) {
    return LEVELS.EXPENSIVE;
  }
  return LEVELS.NORMAL;
}

/** Convert the API rows to `{ start (ms), price (EUR/kWh, VAT incl.) }`. */
export function toSlots(entries, config) {
  return entries.map((entry) => ({
    start: entry.timestamp * 1000,
    price: priceKwh(entry.price, config.vat_percent),
  }));
}

/**
 * What the integration publishes at a given moment.
 * `current` and `next` are null when the schedule does not cover them.
 */
export function analyse(entries, config, now = Date.now()) {
  const slots = toSlots(entries, config);
  let current = null;
  for (const slot of slots) {
    if (slot.start <= now) {
      current = slot;
    }
  }
  // A slot older than two hours means the schedule stops before now.
  if (current && now - current.start >= 2 * HOUR_MS) {
    current = null;
  }
  const next = slots.find((slot) => slot.start > now) ?? null;

  const day = localDay(now);
  const today = slots.filter((slot) => localDay(slot.start) === day);
  const prices = today.map((slot) => slot.price);
  const sum = prices.reduce((total, price) => total + price, 0);
  const cheapest = today.reduce(
    (best, slot) => (!best || slot.price < best.price ? slot : best),
    null,
  );
  const dearest = today.reduce(
    (best, slot) => (!best || slot.price > best.price ? slot : best),
    null,
  );

  return {
    current,
    next,
    level: current ? levelOf(current.price, config) : null,
    average: prices.length ? Math.round((sum / prices.length) * 1e5) / 1e5 : null,
    cheapest,
    dearest,
  };
}

/**
 * Cheapest slot starting within the next `hours` hours (the running slot
 * included), or null when the schedule has nothing there.
 */
export function cheapestAhead(entries, config, hours, now = Date.now()) {
  const slots = toSlots(entries, config);
  const running = slots.filter((slot) => slot.start <= now).at(-1);
  const from = running ? running.start : now;
  const until = now + hours * HOUR_MS;
  return slots
    .filter((slot) => slot.start >= from && slot.start < until)
    .reduce((best, slot) => (!best || slot.price < best.price ? slot : best), null);
}
