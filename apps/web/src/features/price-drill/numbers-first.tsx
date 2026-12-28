import { Link } from "@tanstack/react-router";
import { Chevron } from "../../components/chevron.tsx";
import {
  createDeviceSwitch,
  type DeviceSwitch,
  type SettingStorage,
} from "../../lib/device-switch.ts";
import { useDeviceSwitch } from "../../lib/use-device-switch.ts";
import { pricesSet } from "./prices-words.ts";

/**
 * Whether Listen to prices still offers the Word Set Numbers before its first question. It is on until the
 * Learner has opened that set or answered a price. Injected from the composition root (`router.tsx`) through
 * the router context key `numbersFirst`.
 */
export type NumbersFirst = DeviceSwitch;

export function createNumbersFirst(openStorage: () => SettingStorage): NumbersFirst {
  return createDeviceSwitch(openStorage, { key: "streetthai.numbers-first.v1", isOnAtFirst: true });
}

export interface NumbersFirstLinkProps {
  offer: NumbersFirst;
}

/**
 * The quiet way to Numbers on the line under the first question. Its target is taller than the line, so that
 * nothing moves when it goes.
 */
export function NumbersFirstLink({ offer }: NumbersFirstLinkProps) {
  const isOffered = useDeviceSwitch(offer);
  if (!isOffered) return null;
  return (
    <Link
      to="/phrases/words/$id"
      params={{ id: pricesSet }}
      data-slot="numbers-first"
      className="-my-3 flex min-h-11 items-center @max-[15rem]:my-0 gap-1 rounded-lg font-medium text-foreground touch-control"
    >
      Learn the numbers first
      <Chevron direction="forward" className="size-4" />
    </Link>
  );
}
