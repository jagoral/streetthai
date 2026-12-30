import type { Shown } from "./bar.ts";

/** The light that shines first at each stop of the lights. */
export const firstLights: ReadonlyMap<Shown, number> = new Map([
  ["lights", 2],
  ["roof", 14],
  ["last-light", 18],
]);

const firstOfRoof = 7;
const firstOfLastPart = 17;

export function stopOfLight(at: number): "lights" | "roof" | "last-light" {
  if (at >= firstOfLastPart) return "last-light";
  return at >= firstOfRoof ? "roof" : "lights";
}
