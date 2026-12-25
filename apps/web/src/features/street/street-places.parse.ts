import { z } from "zod";
import type { StreetPlace } from "./street-places.ts";

/** Checks the places that the renderer of the lane wrote. */
export function readStreetPlace(value: unknown): StreetPlace {
  return placeSchema.parse(value);
}

const point = z.tuple([z.number(), z.number()]);

const placeSchema = z.object({
  size: point,
  part: z.tuple([z.number(), z.number(), z.number(), z.number()]),
  at: z.array(point),
  wok: point,
  rice: point,
  plate: point,
  eyes: z.array(point),
  eye: z.number(),
});
