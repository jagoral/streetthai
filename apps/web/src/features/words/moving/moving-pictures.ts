import type { ComponentType } from "react";

/** The pictures of one Word Set and the styles that move them. */
export interface SetPictures {
  /** A drawing for each word of the set, by the id of the word. */
  readonly drawings: Readonly<Record<string, ComponentType>>;
  readonly styles: string;
}

/** Gives the pictures of a Word Set, or nothing for a set without them. They load when the set opens. */
export interface MovingPictures {
  readonly load: (setId: string) => Promise<SetPictures | undefined>;
}

/** A set shows its pictures only when all its words have one: a word without looks as if it had not loaded. */
export const movingPictures: MovingPictures = {
  load: async (setId) => {
    if (setId !== "size-weight-age-speed") return undefined;
    const { sizeWeightAgeSpeed } = await import("./size-weight-age-speed.tsx");
    return sizeWeightAgeSpeed;
  },
};
