import desktop from "./places/desktop.json" with { type: "json" };
import phone from "./places/phone.json" with { type: "json" };
import { readStreetPlace } from "./street-places.parse.ts";

/** Where things are in one picture of the lane, 0 to 1 from its top left, as the renderer wrote it. */
export interface StreetPlace {
  readonly size: Point;
  /** The part that changes when the food comes: left, top, right, bottom. */
  readonly part: readonly [number, number, number, number];
  /** The thing of each light, in the order of `streetLights`. */
  readonly at: readonly Point[];
  readonly wok: Point;
  readonly rice: Point;
  readonly plate: Point;
  readonly eyes: readonly Point[];
  /** How large an eye of the cat is, in heights of the picture. */
  readonly eye: number;
}

export type Point = readonly [x: number, y: number];

export type StreetPlaceName = keyof typeof streetPlaces;

/** The two pictures of the lane: a tall one and a wide one. */
export const streetPlaces = {
  phone: readStreetPlace(phone),
  desktop: readStreetPlace(desktop),
} satisfies Readonly<Record<string, StreetPlace>>;

/** The picture that fits a window better. */
export function streetPlaceFor(width: number, height: number): StreetPlaceName {
  return width / Math.max(1, height) > 0.95 ? "desktop" : "phone";
}
