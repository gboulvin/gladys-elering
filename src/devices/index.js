// -----------------------------------------------------------------------------
// Device registry. Each device type lives in its own file and exposes:
//   - key, deviceExternalId(gladys), buildDevice(gladys, config): discovery.
//     Every feature carries `name`, `min`, `max`, `read_only` and `has_feedback`
//   - onPoll(gladys, config) (optional): periodic read
//   - actions (optional): manifest action handlers keyed by action `key`
//   - sceneTriggers (optional): manifest `scene_triggers` keys the device fires
// -----------------------------------------------------------------------------

import { eleringPrice } from './elering.js';

export const DEVICE_BLUEPRINTS = [eleringPrice];

// Every scene trigger key the devices fire: each one must be declared in the
// manifest `scene_triggers` field, or the core answers 404 (see the tests).
export const SCENE_TRIGGER_KEYS = DEVICE_BLUEPRINTS.flatMap((bp) => bp.sceneTriggers ?? []);

export function buildDiscoveredDevices(gladys, config) {
  return DEVICE_BLUEPRINTS.map((bp) => bp.buildDevice(gladys, config));
}

/** Find the blueprint that owns a device, from its external_id. */
export function findBlueprintByDevice(gladys, device) {
  return DEVICE_BLUEPRINTS.find((bp) => bp.deviceExternalId(gladys) === device.external_id);
}
