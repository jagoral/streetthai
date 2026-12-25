import { SwitchTrack } from "../../components/switch-track.tsx";
import {
  createDeviceSwitch,
  useDeviceSwitch,
  type DeviceSwitch,
  type SettingStorage,
} from "../../lib/device-switch.ts";
import { cn } from "../../lib/utils.ts";
import { ignoreHeldKey } from "../../stage/stage-keys.ts";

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

export interface EnglishFirstSwitchProps {
  setting: EnglishFirst;
  className?: string;
}

/**
 * Stands right before Play all. Like a skip link it is out of sight until it has the focus, and then it
 * stands over the button, inside the nearest positioned element.
 */
export function EnglishFirstSwitch({ setting, className }: EnglishFirstSwitchProps) {
  const isOn = useDeviceSwitch(setting);
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      onKeyDown={ignoreHeldKey}
      onClick={() => setting.set(!isOn)}
      className={cn(
        "pointer-events-auto sr-only touch-control focus:not-sr-only focus:absolute focus:bottom-full focus:left-0 focus:z-20 focus:mb-3 focus:flex focus:min-h-14 focus:w-max focus:max-w-full focus:scroll-my-4 focus:flex-wrap focus:items-center focus:gap-x-4 focus:gap-y-2 focus:rounded-3xl focus:bg-card focus:ring-4 focus:ring-background focus:px-4 focus:py-2 focus:text-left focus:text-card-foreground",
        className,
      )}
    >
      <span className="flex min-w-0 flex-col">
        <span className="text-ui-lead">Say the English first</span>
        <span aria-hidden="true" className="text-ui-sm text-muted-foreground">
          For screen readers
        </span>
      </span>
      <SwitchTrack isOn={isOn} />
    </button>
  );
}
