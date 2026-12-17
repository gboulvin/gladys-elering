// -----------------------------------------------------------------------------
// Scene actions, declared in the manifest `scene_actions` and keyed by the same
// `key`. They never fire a scene event (it would loop through the integration):
// the level trigger is the poll's job.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { refreshPrices } from './devices/elering.js';
import { cheapestAhead, loadPrices, localTime } from './prices.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Reload the prices from Elering now and publish the states.
  async refresh_prices(gladys, { config }) {
    logger.info('Scene action refresh_prices');
    const { current } = await refreshPrices(gladys, config, { force: true });
    return { price: current?.price ?? 0 };
  },

  // Find the cheapest slot starting in the next `hours` hours.
  async get_cheapest_hour(gladys, { fields, config }) {
    const hours = Math.min(48, Math.max(1, Number(fields.hours) || 24));
    logger.info(`Scene action get_cheapest_hour <- ${hours} h`);
    const entries = await loadPrices(config);
    const slot = cheapestAhead(entries, config, hours);
    if (!slot) {
      return { found: false, price: 0, start_time: '', hours_from_now: 0 };
    }
    return {
      found: true,
      price: slot.price,
      start_time: localTime(slot.start),
      hours_from_now: Math.max(0, Math.round(((slot.start - Date.now()) / 3_600_000) * 10) / 10),
    };
  },
};
