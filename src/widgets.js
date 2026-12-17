// -----------------------------------------------------------------------------
// Dashboard widget: the electricity price at a glance. The content is
// declarative (the core renders it); see validateWidgetContent in the tests.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { FEATURE, featureExternalId, refreshPrices } from './devices/elering.js';
import { LEVELS, loadPrices, analyse, localTime } from './prices.js';

const logger = createLogger({ name: 'widgets' });

export const PRICE_OVERVIEW_WIDGET = 'price_overview';
const ACTIONS = { REFRESH: 'refresh' };

const LEVEL_STATUS = {
  [LEVELS.CHEAP]: {
    value: { en: 'Cheap', fr: 'Bas', de: 'Günstig', es: 'Barato' },
    color: WIDGET_COLORS.SUCCESS,
  },
  [LEVELS.NORMAL]: {
    value: { en: 'Normal', fr: 'Normal', de: 'Normal', es: 'Normal' },
    color: WIDGET_COLORS.NEUTRAL,
  },
  [LEVELS.EXPENSIVE]: {
    value: { en: 'Expensive', fr: 'Élevé', de: 'Teuer', es: 'Caro' },
    color: WIDGET_COLORS.DANGER,
  },
};

const format = (slot) => `${slot.price.toFixed(3)} @ ${localTime(slot.start)}`;

export const WIDGETS = {
  [PRICE_OVERVIEW_WIDGET]: {
    async get(gladys, { config }) {
      logger.debug(`onWidgetGet <- ${PRICE_OVERVIEW_WIDGET}`);
      const button = {
        type: 'button',
        label: { en: 'Refresh', fr: 'Actualiser', de: 'Aktualisieren', es: 'Actualizar' },
        icon: 'refresh-cw',
        style: 'secondary',
        action: { key: ACTIONS.REFRESH, params: {} },
      };
      let result;
      try {
        result = analyse(await loadPrices(config), config);
      } catch (err) {
        logger.warn(`Widget: prices unavailable: ${err.message}`);
        return {
          ttl_seconds: 60,
          components: [
            {
              type: 'text',
              text: {
                en: 'Elering prices are unavailable right now.',
                fr: 'Les prix Elering sont indisponibles pour le moment.',
                de: 'Die Elering-Preise sind derzeit nicht verfügbar.',
                es: 'Los precios de Elering no están disponibles ahora.',
              },
            },
            button,
          ],
        };
      }

      const items = [];
      if (result.level) {
        items.push({
          label: {
            en: 'Price level',
            fr: 'Niveau de prix',
            de: 'Preisniveau',
            es: 'Nivel de precio',
          },
          icon: 'trending-up',
          ...LEVEL_STATUS[result.level],
        });
      }
      if (result.cheapest) {
        items.push({
          label: {
            en: 'Cheapest today',
            fr: 'Le moins cher',
            de: 'Günstigste heute',
            es: 'Más barato hoy',
          },
          icon: 'arrow-down',
          value: format(result.cheapest),
          color: WIDGET_COLORS.SUCCESS,
        });
      }
      if (result.dearest) {
        items.push({
          label: {
            en: 'Dearest today',
            fr: 'Le plus cher',
            de: 'Teuerste heute',
            es: 'Más caro hoy',
          },
          icon: 'arrow-up',
          value: format(result.dearest),
          color: WIDGET_COLORS.DANGER,
        });
      }

      return {
        // Slots change every hour or quarter hour: a short TTL keeps the status rows right.
        ttl_seconds: 300,
        components: [
          {
            // Live tile, bound to the published state.
            type: 'value',
            label: {
              en: 'Price EUR/kWh',
              fr: 'Prix EUR/kWh',
              de: 'Preis EUR/kWh',
              es: 'Precio EUR/kWh',
            },
            icon: 'zap',
            device_feature: featureExternalId(gladys, FEATURE.CURRENT),
          },
          ...(items.length ? [{ type: 'status', items }] : []),
          button,
        ],
      };
    },

    async action(gladys, { actionKey, config }) {
      logger.info(`onWidgetAction <- ${PRICE_OVERVIEW_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        await refreshPrices(gladys, config, { force: true });
        return {
          en: 'Prices refreshed.',
          fr: 'Prix actualisés.',
          de: 'Preise aktualisiert.',
          es: 'Precios actualizados.',
        };
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull the widgets now (config changed, reconnection). */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
