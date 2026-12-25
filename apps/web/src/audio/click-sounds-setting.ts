import {
  createDeviceSwitch,
  useDeviceSwitch,
  type DeviceSwitch,
  type SettingStorage,
} from "../lib/device-switch.ts";

/**
 * Whether keys and choices sound, on until the Learner turns it off. Injected from the composition root
 * (`router.tsx`) through the router context key `clickSoundsSetting`.
 */
export type ClickSoundsSetting = DeviceSwitch;

export function createClickSoundsSetting(openStorage: () => SettingStorage): ClickSoundsSetting {
  return createDeviceSwitch(openStorage, { key: "streetthai.click-sounds.v1", isOnAtFirst: true });
}

export function useClickSoundsSetting(setting: ClickSoundsSetting): boolean {
  return useDeviceSwitch(setting);
}

export type { SettingStorage } from "../lib/device-switch.ts";
