import type { Shown } from "./bar.ts";

/** The light that shines first at each stop of the lights. */
export const firstLights: ReadonlyMap<Shown, number> = new Map([
  ["lights", 0],
  ["roof", 14],
  ["last-light", 18],
]);

const firstOfRoof = 7;
const firstOfLastPart = 17;

export type LightStop = "lights" | "roof" | "last-light";

export function isLightStop(shown: Shown | undefined): shown is LightStop {
  return shown === "lights" || shown === "roof" || shown === "last-light";
}

export function stopOfLight(at: number): LightStop {
  if (at >= firstOfLastPart) return "last-light";
  return at >= firstOfRoof ? "roof" : "lights";
}
