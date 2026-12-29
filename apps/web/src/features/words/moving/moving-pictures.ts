import type { ComponentType } from "react";
import type { RideMotion } from "../../../ride/ride-motion.ts";

/** The pictures of one Word Set and the styles that move them. */
export interface SetPictures {
  /** A drawing for each word of the set, by the id of the word. */
  readonly drawings: Readonly<Record<string, ComponentType>>;
  readonly styles: string;
  /** The frames in which a row waits for its voice, the browser's own by default. */
  readonly motion?: RideMotion;
}

/** Gives the pictures of a Word Set, or nothing for a set without them. They load when the set opens. */
export interface MovingPictures {
  /** Whether the set has pictures, known before they are here. */
  readonly has: (setId: string) => boolean;
  readonly load: (setId: string) => Promise<SetPictures | undefined>;
}

/** A set shows its pictures only when all its words have one: a word without looks as if it had not loaded. */
const loaders: ReadonlyMap<string, () => Promise<SetPictures>> = new Map([
  [
    "size-weight-age-speed",
    async () => (await import("./size-weight-age-speed.tsx")).sizeWeightAgeSpeed,
  ],
  ["everyday-actions", async () => (await import("./everyday-actions.tsx")).everydayActions],
  ["where-things-are", async () => (await import("./where-things-are.tsx")).whereThingsAre],
  ["opposites", async () => (await import("./near-cheap-quiet-strong.tsx")).nearCheapQuietStrong],
  ["free-time-activities", async () => (await import("./hobbies.tsx")).hobbies],
]);

export const movingPictures: MovingPictures = {
  has: (setId) => loaders.has(setId),
  load: async (setId) => loaders.get(setId)?.(),
};
