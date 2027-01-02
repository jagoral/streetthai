import { createHash } from "node:crypto";
import type { ReplyVariant } from "@streetthai/content";
import type { LibraryCard } from "./map-lines.ts";

/**
 * A hash of everything a Learner reads or hears in an item. Where it stands, whether it is free, its
 * part of the menu, its layout and its clips are left out, so moving or recording a phrase keeps every
 * verdict on its text. So are the Word Meanings of its replies, which have a check of their own.
 */
export function textHash(card: LibraryCard): string {
  return hashOf(
    withoutReplyMeanings(card),
    new Set(["id", "slug", "status", "kind", "firstRow", "clip"]),
  );
}

/**
 * A hash of what the main line of a card says in both voices: its Thai and Sound Spelling. A refusal is
 * tied to it, so neither another tip nor another reply lifts one.
 */
export function spokenHash(card: LibraryCard): string {
  const { male, female } = "slug" in card ? card.sentences : card.lines;
  return hashOf([male, female].map((line) => ({ thai: line?.thai, syllables: line?.syllables })));
}

/** A hash of the text and the clips of a card, which a spot-check is tied to. Nobody hears Word Meanings of a reply. */
export function heardHash(card: LibraryCard): string {
  return hashOf(withoutReplyMeanings(card), new Set(["status", "kind", "firstRow"]));
}

export function hashOf(value: object, leftOut: ReadonlySet<string> = new Set()): string {
  return createHash("sha256")
    .update(JSON.stringify(inOrder(value, leftOut)))
    .digest("hex");
}

function inOrder(field: object, leftOut: ReadonlySet<string>): object {
  const ordered = (one: unknown) =>
    typeof one === "object" && one !== null ? inOrder(one, leftOut) : one;
  if (Array.isArray(field)) return field.map(ordered);
  return Object.fromEntries(
    Object.entries(field)
      .filter(([key]) => !leftOut.has(key))
      .toSorted(([one], [other]) => (one < other ? -1 : 1))
      .map(([key, one]) => [key, ordered(one)]),
  );
}

/** A reply without the Word Meanings of either voice. */
export function withoutMeanings(reply: ReplyVariant): ReplyVariant {
  const { wordMeanings: _his, ...male } = reply.lines.male;
  const { wordMeanings: _hers, ...female } = reply.lines.female;
  return { ...reply, lines: { male, female } };
}

function withoutReplyMeanings(card: LibraryCard): LibraryCard {
  if (!("replyVariants" in card)) return card;
  return { ...card, replyVariants: card.replyVariants.map(withoutMeanings) };
}
