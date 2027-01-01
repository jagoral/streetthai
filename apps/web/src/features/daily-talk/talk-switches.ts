import {
  createDeviceSwitch,
  type DeviceSwitch,
  type SettingStorage,
} from "../../lib/device-switch.ts";

/**
 * What the sheet "Sound" keeps on this device. "I can talk here" is not among them, because it lasts only until the
 * visit ends. No screen asks for them yet: the first one that does adds them to the composition root (`router.tsx`).
 */
export interface TalkSwitches {
  /** On: nobody is heard, and everything that is said stands in writing. */
  readonly soundOff: DeviceSwitch;
  /** On: every voice speaks slower. */
  readonly slowVoices: DeviceSwitch;
  /** On: what people say stands in writing too. */
  readonly writeVoices: DeviceSwitch;
  /** On: no turn asks the Learner to speak. */
  readonly neverSpeak: DeviceSwitch;
}

export function createTalkSwitches(openStorage: () => SettingStorage): TalkSwitches {
  const offAtFirst = (key: string) => createDeviceSwitch(openStorage, { key, isOnAtFirst: false });
  return {
    soundOff: offAtFirst("streetthai.sound-off.v1"),
    slowVoices: offAtFirst("streetthai.slow-voices.v1"),
    writeVoices: offAtFirst("streetthai.write-voices.v1"),
    neverSpeak: offAtFirst("streetthai.never-speak.v1"),
  };
}
