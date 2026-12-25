import {
  createDeviceSwitch,
  type DeviceSwitch,
  type SettingStorage,
} from "../../lib/device-switch.ts";

/**
 * Whether a screen reader says the English of each word before Play all plays its Thai, off until the
 * Learner turns it on. Injected from the composition root (`router.tsx`) through the router context key
 * `englishFirst`.
 */
export type EnglishFirst = DeviceSwitch;

export function createEnglishFirst(openStorage: () => SettingStorage): EnglishFirst {
  return createDeviceSwitch(openStorage, {
    key: "streetthai.english-first.v1",
    isOnAtFirst: false,
  });
}
