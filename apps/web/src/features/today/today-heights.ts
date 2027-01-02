import type { TodayShown } from "./today-state.ts";

/** How high the picture stands on a phone. 330 px of 844, and 178 of 640. Large text makes the picture smaller first. */
export const heights = {
  usual: "h-[clamp(6rem,calc(74.5dvh-18.7rem),50dvh)]",
  manyWords: "h-[clamp(6rem,calc(88dvh-26.8rem),50dvh)]",
  gecko: "h-[clamp(6rem,calc(51dvh-11rem),50dvh)]",
  trouble: "h-[clamp(6rem,calc(68dvh-14rem),50dvh)]",
  gain: "h-[clamp(5rem,calc(60.8dvh-18.3rem),50dvh)]",
  gainOnWall: "h-[clamp(11rem,calc(51dvh-13rem),50dvh)]",
  firstDone: "h-[clamp(6rem,calc(60.8dvh-20.5rem),50dvh)]",
} as const;

export type HeightName = keyof typeof heights;

/** The picture gives way to what stands under it. `hasTrouble`: something hangs on the tail of the gecko. */
export function heightOf(
  { firstDone, gain, gecko, note }: Pick<TodayShown, "firstDone" | "gain" | "gecko" | "note">,
  hasTrouble: boolean,
): HeightName {
  if (firstDone !== undefined) return "firstDone";
  if (gain !== undefined) return gecko === undefined ? "gain" : "gainOnWall";
  if (hasTrouble) return "trouble";
  if (gecko !== undefined) return "gecko";
  return note === undefined ? "usual" : "manyWords";
}
