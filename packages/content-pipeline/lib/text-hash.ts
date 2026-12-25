import { createHash } from "node:crypto";
import type { LibraryCard } from "./map-lines.ts";

/**
 * A hash of everything a Learner reads or hears in an item. Where it stands, whether it is free, its
 * layout and its clips are left out, so moving or recording a phrase keeps every verdict on its text.
 */
export function textHash(card: LibraryCard): string {
  return hashOf(card, new Set(["id", "slug", "status", "firstRow", "clip"]));
}

/**
 * A hash of what the main line of a card says in both voices: its Thai and Sound Spelling. A refusal is
 * tied to it, so neither another tip nor another reply lifts one.
 */
export function spokenHash(card: LibraryCard): string {
  const { male, female } = "slug" in card ? card.sentences : card.lines;
  return hashOf([male, female].map((line) => ({ thai: line?.thai, syllables: line?.syllables })));
}

/** A hash of the text and the clips of a card, which a spot-check is tied to. */
export function heardHash(card: LibraryCard): string {
  return hashOf(card, new Set(["status", "firstRow"]));
}

export function hashOf(value: object, leftOut: ReadonlySet<string> = new Set()): string {
  const text = JSON.stringify(value, (key, field) => {
    if (leftOut.has(key)) return undefined;
    if (field === null || typeof field !== "object" || Array.isArray(field)) return field;
    return Object.fromEntries(
      Object.entries(field).toSorted(([one], [other]) => (one < other ? -1 : 1)),
    );
  });
  return createHash("sha256").update(text).digest("hex");
}
