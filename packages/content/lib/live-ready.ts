import type { StudioPack } from "./schema.ts";

/** Whether a live build shows a pack: whole, checked by code and by a native speaker, and not waiting. */
export function isLiveReady(
  { id, isWhole, automatedChecksPassed, spotCheck }: StudioPack,
  waiting: readonly string[],
): boolean {
  return isWhole && automatedChecksPassed && spotCheck?.passed === true && !waiting.includes(id);
}
