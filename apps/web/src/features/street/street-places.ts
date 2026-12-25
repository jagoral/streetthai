import desktop from "./places/desktop.json" with { type: "json" };
import phone from "./places/phone.json" with { type: "json" };
import { readStreetPlace } from "./street-places.parse.ts";

/** Where things are in one picture of the lane, 0 to 1 from its top left, as the renderer wrote it. */
export interface StreetPlace {
  readonly size: Point;
  /** The parts of the picture that have pictures of their own. */
  readonly parts: Readonly<Record<StreetPartName, StreetPart>>;
  /** The thing of each light, in the order of `streetLights`. */
  readonly at: readonly Point[];
  readonly wok: Point;
  readonly plate: Point;
  /** The eyes of the cat before the food, beside the food, and with the egg. */
  readonly eyes: Readonly<Record<CatPlace, readonly [Point, Point]>>;
  /** How large an eye of the cat is, in heights of the picture. */
  readonly eye: number;
}

export interface StreetPart {
  readonly at: Box;
  /** Its lights, as places in `streetLights`. The others are too weak there to matter. */
  readonly lights: readonly number[];
}

/** `close` is sharper, for a look from near. `served` has the food, `stolen` has the cat with the egg. */
export type StreetPartName = "close" | "served" | "stolen";

export type CatPlace = "floor" | "stool" | "thief";

export type Box = readonly [left: number, top: number, right: number, bottom: number];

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
