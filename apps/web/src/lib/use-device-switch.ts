import { useSyncExternalStore } from "react";
import type { DeviceSwitch } from "./device-switch.ts";

/** Follows the choice. The server and the first render in the browser show what it is at first. */
export function useDeviceSwitch({ isOn, subscribe, isOnAtFirst }: DeviceSwitch): boolean {
  return useSyncExternalStore(subscribe, isOn, () => isOnAtFirst);
}
