import {
  createDeviceSwitch,
  type DeviceSwitch,
  type SettingStorage,
} from "../../lib/device-switch.ts";

/**
 * Whether the meaning of each word stands under it on the page of a phrase, on until the Learner turns it off:
 * on a phone in More, on a desktop with the button "Word meanings". Injected from the composition root
 * (`router.tsx`) through the router context key `meaningsSetting`.
 */
export type MeaningsSetting = DeviceSwitch;

export function createMeaningsSetting(openStorage: () => SettingStorage): MeaningsSetting {
  return createDeviceSwitch(openStorage, { key: "streetthai.word-by-word.v1", isOnAtFirst: true });
}

/** For a page that has no such setting. */
export const noMeanings: MeaningsSetting = {
  isOnAtFirst: false,
  isOn: () => false,
  set: () => {},
  subscribe: () => () => {},
};
