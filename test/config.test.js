import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig keeps user values and coerces numeric strings', () => {
  const config = normalizeConfig({ area: 'fi', vat_percent: '25.5', cheap_threshold: '0.1' });
  assert.equal(config.area, 'fi');
  assert.equal(config.vat_percent, 25.5);
  assert.equal(config.cheap_threshold, 0.1);
});

test('normalizeConfig falls back to the defaults for an unknown zone or a bad number', () => {
  const config = normalizeConfig({ area: 'xx', vat_percent: 'abc' });
  assert.equal(config.area, DEFAULT_CONFIG.area);
  assert.equal(config.vat_percent, DEFAULT_CONFIG.vat_percent);
});
