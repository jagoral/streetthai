import type { StudioPack } from "./schema.ts";

/** Whether a live build shows a pack: whole, checked by code and by a native speaker, and not waiting. */
export function isLiveReady(pack: CheckedPack, waiting: readonly string[]): boolean {
  return missingForLive(pack).length === 0 && !waiting.includes(pack.id);
}

/** What a pack still lacks before Learners may have it, in words for the owner. */
export function missingForLive({
  isWhole,
  automatedChecksPassed,
  spotCheck,
}: CheckedPack): readonly string[] {
  return [
    ...(isWhole ? [] : ["some of its items are not published in their approved text"]),
    ...(automatedChecksPassed ? [] : ["its automated checks did not pass"]),
    ...(spotCheck === null ? ["no native speaker has checked its sound"] : []),
    ...(spotCheck?.passed === false ? ["it failed the native spot-check"] : []),
  ];
}

type CheckedPack = Pick<StudioPack, "id" | "isWhole" | "automatedChecksPassed" | "spotCheck">;
