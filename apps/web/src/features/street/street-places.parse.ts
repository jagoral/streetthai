import { z } from "zod";
import type { StreetPlace } from "./street-places.ts";

/** Checks the places that the renderer of the lane wrote. */
export function readStreetPlace(value: unknown): StreetPlace {
  return placeSchema.parse(value);
}

const point = z.tuple([z.number(), z.number()]);

const box = z.tuple([z.number(), z.number(), z.number(), z.number()]);

const part = z.object({ at: box, lights: z.array(z.number()) });

const eyes = z.tuple([point, point]);

const placeSchema = z.object({
  size: point,
  parts: z.object({ close: part, served: part, stolen: part }),
  at: z.array(point),
  wok: point,
  plate: point,
  eyes: z.object({ floor: eyes, stool: eyes, thief: eyes }),
  eye: z.number(),
});
