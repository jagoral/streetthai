import { createHash } from "node:crypto";
import type { StudioPack } from "@streetthai/content";
import type { LibraryCard } from "./map-lines.ts";

/**
 * A hash of everything a Learner reads or hears in an item. Where it stands, whether it is free, its
 * layout and its clips are left out, so moving or recording a phrase keeps every verdict on its text.
 */
export function textHash(card: LibraryCard): string {
  return hashOf(card, new Set(["id", "slug", "status", "access", "firstRow", "clip"]));
}

/** A hash of the text and the clips of a pack, which a spot-check is tied to. */
export function packHash(pack: StudioPack): string {
  const { phrases, prices, dishes, words, buildUps } = pack;
  return hashOf({ phrases, prices, dishes, words, buildUps }, new Set(["status", "access"]));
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
