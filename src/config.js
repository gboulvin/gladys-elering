// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the `config_schema` of
// the manifest. This module provides the defaults and normalizes the object the
// SDK hands over, so the rest of the code never deals with `undefined`.
// -----------------------------------------------------------------------------

// Bidding zones published by the Elering open data API.
export const AREAS = ['ee', 'fi', 'lv', 'lt'];

// Defaults: they MUST stay consistent with the `default` values of the manifest
// `config_schema` (checked by test/manifest.test.js).
export const DEFAULT_CONFIG = {
  area: 'ee',
  // VAT added to the market price. Estonia: 24 % since July 2025.
  vat_percent: 24,
  // Thresholds in EUR/kWh, VAT included: below `cheap`, the price is "cheap";
  // from `expensive` up, it is "expensive".
  cheap_threshold: 0.05,
  expensive_threshold: 0.2,
};

const toNumber = (value, fallback) => {
  const number = Number(value ?? fallback);
  return Number.isFinite(number) ? number : fallback;
};

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    area: AREAS.includes(raw.area) ? raw.area : DEFAULT_CONFIG.area,
    // Config may arrive as strings from a form.
    vat_percent: toNumber(raw.vat_percent, DEFAULT_CONFIG.vat_percent),
    cheap_threshold: toNumber(raw.cheap_threshold, DEFAULT_CONFIG.cheap_threshold),
    expensive_threshold: toNumber(raw.expensive_threshold, DEFAULT_CONFIG.expensive_threshold),
  };
}
