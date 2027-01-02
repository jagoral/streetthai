import type { PartNow } from "../parts-scene.ts";
import type { CatActor } from "./cat-actor.ts";
import { asText } from "./matrix.ts";

/** The parts of the cat for a drawing that the page already has. */
export function partsOfCat(cat: CatActor): ReadonlyMap<string, PartNow> {
  const { moves, shows } = cat.parts();
  const names = new Set([...moves.keys(), ...shows.keys()]);
  return new Map(
    [...names].map((name) => {
      const [matrix, seen] = [moves.get(name), shows.get(name)];
      return [
        name,
        {
          ...(matrix !== undefined && { transform: asText(matrix) }),
          ...(seen !== undefined && { seen }),
        },
      ] as const;
    }),
  );
}
