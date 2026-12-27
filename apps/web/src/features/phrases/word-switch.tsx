import { Toggle } from "@base-ui/react/toggle";
import type { Ref } from "react";
import { keepFocus } from "../../stage/stage-keys.ts";
import type { DeviceSwitch } from "../../lib/device-switch.ts";
import { useDeviceSwitch } from "../../lib/use-device-switch.ts";

export interface WordSwitchProps {
  isOn: boolean;
  onSwitch: () => void;
  ref?: Ref<HTMLButtonElement> | undefined;
}

/** Shows or hides the meaning of each word under the large line of a stage. The key W does the same. */
export function WordSwitch({ isOn, onSwitch, ref }: WordSwitchProps) {
  return (
    <Toggle
      ref={ref}
      data-option=""
      aria-keyshortcuts="w"
      title="W"
      pressed={isOn}
      onPressedChange={onSwitch}
      onMouseDown={keepFocus}
      className="toggle-base stage-button"
    >
      Word meanings
    </Toggle>
  );
}

/** Whether the meanings show, the same for every phrase. The device keeps it. */
export function useWordSwitch(setting: DeviceSwitch, beforeSwitch: () => void) {
  const isOn = useDeviceSwitch(setting);
  return {
    isOn,
    onSwitch() {
      beforeSwitch();
      setting.set(!isOn);
    },
  };
}
