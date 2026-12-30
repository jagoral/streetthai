import type { Shown } from "./bar.ts";

/** The light that shines first at each stop of the lights. */
export const firstLights: ReadonlyMap<Shown, number> = new Map([
  ["lights", 0],
  ["roof", 14],
  ["last-light", 18],
]);

const firstOfRoof = 7;
const firstOfLastPart = 17;

/** What stands over the lights at the second and the third stop of a phone, from which light to which. */
export const furtherStops = [
  {
    stop: "roof",
    title: ["Buses, hotels", "and rainy days"],
    from: firstOfRoof,
    to: firstOfLastPart,
  },
  {
    stop: "last-light",
    title: ["Friends, beach days", "and birthdays"],
    from: firstOfLastPart,
    to: undefined,
  },
] as const;

export type LightStop = "lights" | "roof" | "last-light";

export function isLightStop(shown: Shown | undefined): shown is LightStop {
  return shown === "lights" || shown === "roof" || shown === "last-light";
}

export function stopOfLight(at: number): LightStop {
  if (at >= firstOfLastPart) return "last-light";
  return at >= firstOfRoof ? "roof" : "lights";
}
