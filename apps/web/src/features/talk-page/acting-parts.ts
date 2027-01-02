import { useState, type ComponentType } from "react";
import type { BagOnDeskProps } from "../acts/bag-on-desk.tsx";
import type { BagsAtDoorProps } from "../acts/bags-at-door.tsx";
import type { MangoTableProps } from "../acts/mango-table.tsx";
import type { PlaceThingProps } from "../acts/place-thing.tsx";
import type { WalkingGeckoProps } from "../acts/walking-gecko.tsx";
import { useLate } from "../../lib/use-late.ts";

/** What moves in the pictures of a talk. */
export interface ActingParts {
  readonly WalkingGecko: ComponentType<WalkingGeckoProps>;
  readonly BagsAtDoor: ComponentType<BagsAtDoorProps>;
  readonly PlaceThing: ComponentType<PlaceThingProps>;
  readonly MangoTable: ComponentType<MangoTableProps>;
  readonly BagOnDesk: ComponentType<BagOnDeskProps>;
}

/** Loads each of them after the page, which opens without them. */
export type PartLoaders = {
  readonly [Name in keyof ActingParts]: () => Promise<ActingParts[Name]>;
};

export const actingParts: PartLoaders = {
  WalkingGecko: async () => (await import("../acts/walking-gecko.tsx")).WalkingGecko,
  BagsAtDoor: async () => (await import("../acts/bags-at-door.tsx")).BagsAtDoor,
  PlaceThing: async () => (await import("../acts/place-thing.tsx")).PlaceThing,
  MangoTable: async () => (await import("../acts/mango-table.tsx")).MangoTable,
  BagOnDesk: async () => (await import("../acts/bag-on-desk.tsx")).BagOnDesk,
};

/** What of it is there. A page shows and says nothing that needs a part which is still on its way, or which never came. */
export type PartsThere = { readonly [Name in keyof ActingParts]: ActingParts[Name] | undefined };

export interface ActingPartsOptions {
  /** The screen. Each new one asks again for what could not load. */
  at: number;
  isVoiceHeard: boolean;
  /** This screen shows the table or the bag. */
  isNeeded: boolean;
}

/**
 * Loads all of them in the first moments of a visit. The table and the bag stand on later screens, so they leave the line
 * to the first picture and the first voice: they come once that voice sounds, or with the second screen.
 */
export function useActingParts(
  load: PartLoaders,
  { at, isVoiceHeard, isNeeded }: ActingPartsOptions,
): PartsThere {
  const [first] = useState(at);
  const [hasBegun, setHasBegun] = useState(false);
  if (!hasBegun && (isVoiceHeard || isNeeded || at !== first)) setHasBegun(true);
  const screen = `${at}`;
  return {
    WalkingGecko: useLate(load.WalkingGecko, true, screen),
    BagsAtDoor: useLate(load.BagsAtDoor, true, screen),
    PlaceThing: useLate(load.PlaceThing, true, screen),
    MangoTable: useLate(load.MangoTable, hasBegun, screen),
    BagOnDesk: useLate(load.BagOnDesk, hasBegun, screen),
  };
}
