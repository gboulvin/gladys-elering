// -----------------------------------------------------------------------------
// Device type: ELERING ELECTRICITY PRICE (Nord Pool day-ahead market).
// One virtual device, refreshed by polling. It fires the `price_level_changed`
// scene trigger when the current price moves between cheap / normal / expensive.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { analyse, loadPrices } from '../prices.js';

const DEVICE_TYPE = 'elering-price';
const logger = createLogger({ name: DEVICE_TYPE });

// The platform has no device id: this stable one stands for "the price feed".
// The zone is a config option, so changing it keeps the device and its history.
const PLATFORM_DEVICE_ID = 'nps-price';

// Scene trigger key, as declared in the manifest. Keys are forever.
export const PRICE_LEVEL_TRIGGER = 'price_level_changed';

export const FEATURE = {
  CURRENT: 'price-current',
  NEXT: 'price-next',
  AVERAGE: 'price-average-today',
  MIN: 'price-min-today',
  MAX: 'price-max-today',
};

const FEATURE_NAMES = {
  [FEATURE.CURRENT]: 'Current price (EUR/kWh)',
  [FEATURE.NEXT]: 'Next price (EUR/kWh)',
  [FEATURE.AVERAGE]: 'Average price today (EUR/kWh)',
  [FEATURE.MIN]: 'Lowest price today (EUR/kWh)',
  [FEATURE.MAX]: 'Highest price today (EUR/kWh)',
};

// Level seen at the previous poll: the trigger fires on a CHANGE only.
let lastLevel;

/** External id of one of the device features. */
export function featureExternalId(gladys, key) {
  return gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID).feature(key);
}

/** Forget the previous level (tests). */
export function resetLevel() {
  lastLevel = undefined;
}

/**
 * Read the prices and publish the states.
 * `announce` lets the poll fire the level trigger; a scene action never does:
 * a scene bound to that event would loop through the integration.
 */
export async function refreshPrices(gladys, config, { force = false, announce = false } = {}) {
  const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
  const entries = await loadPrices(config, { force });
  const result = analyse(entries, config);

  const values = {
    [FEATURE.CURRENT]: result.current?.price,
    [FEATURE.NEXT]: result.next?.price,
    [FEATURE.AVERAGE]: result.average,
    [FEATURE.MIN]: result.cheapest?.price,
    [FEATURE.MAX]: result.dearest?.price,
  };
  const states = Object.entries(values)
    .filter(([, state]) => state !== undefined && state !== null)
    .map(([key, state]) => ({ device_feature_external_id: ids.feature(key), state }));
  if (states.length > 0) {
    await gladys.publishStates(states);
  }

  if (announce && result.level) {
    const previous = lastLevel;
    lastLevel = result.level;
    if (previous !== undefined && previous !== result.level) {
      logger.info(`Price level ${previous} -> ${result.level}`);
      // `data` is flat; only the declared `fields` and `variables` are kept.
      await gladys.publishSceneEvent(PRICE_LEVEL_TRIGGER, {
        device: ids.device,
        level: result.level,
        previous_level: previous,
        price: result.current.price,
      });
    }
  }
  return result;
}

export const eleringPrice = {
  key: DEVICE_TYPE,

  sceneTriggers: [PRICE_LEVEL_TRIGGER],

  deviceExternalId(gladys) {
    return gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID).device;
  },

  buildDevice(gladys) {
    const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
    return {
      name: 'Electricity price (Elering)',
      external_id: ids.device,
      // Polled once a minute; the prices themselves are cached (src/prices.js),
      // so the minute only decides how soon a new slot shows up.
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: Object.values(FEATURE).map((key) => ({
        name: FEATURE_NAMES[key],
        external_id: ids.feature(key),
        category: DEVICE_FEATURE_CATEGORIES.CURRENCY,
        type: DEVICE_FEATURE_TYPES.CURRENCY.DECIMAL,
        unit: DEVICE_FEATURE_UNITS.EURO,
        // Day-ahead prices can go below zero and spike far above 1 EUR/kWh.
        min: -10,
        max: 10,
        read_only: true,
        has_feedback: false,
        keep_history: true,
      })),
    };
  },

  actions: {
    async test_connection(gladys, { config }) {
      const entries = await loadPrices(config, { force: true });
      const { current } = analyse(entries, config);
      const price = current ? `${current.price} EUR/kWh` : '-';
      return {
        en: `Elering OK: ${entries.length} prices loaded, current price ${price}.`,
        fr: `Elering OK : ${entries.length} prix chargés, prix actuel ${price}.`,
        de: `Elering OK: ${entries.length} Preise geladen, aktueller Preis ${price}.`,
        es: `Elering OK: ${entries.length} precios cargados, precio actual ${price}.`,
      };
    },
  },

  async onPoll(gladys, config) {
    await refreshPrices(gladys, config, { announce: true });
  },
};
