import { createHash } from "node:crypto";
import type { ReplyVariant } from "@streetthai/content";
import type { LibraryCard } from "./map-lines.ts";

/**
 * A hash of everything a Learner reads or hears in an item. Where it stands, whether it is free, its
 * part of the menu, its layout and its clips are left out, so moving or recording a phrase keeps every
 * verdict on its text. So are the Word Meanings of its replies, which have a check of their own.
 */
export function textHash(card: LibraryCard): string {
  return onceForCard(textHashes, card, () => hashOf(withoutReplyMeanings(card), besideText));
}

const besideText: ReadonlySet<string> = new Set([
  "id",
  "slug",
  "status",
  "kind",
  "firstRow",
  "clip",
]);

/**
 * A hash of what the main line of a card says in both voices: its Thai and Sound Spelling. A refusal is
 * tied to it, so neither another tip nor another reply lifts one.
 */
export function spokenHash(card: LibraryCard): string {
  return onceForCard(spokenHashes, card, () => {
    const { male, female } = "slug" in card ? card.sentences : card.lines;
    return hashOf([male, female].map((line) => ({ thai: line?.thai, syllables: line?.syllables })));
  });
}

/** A hash of the text and the clips of a card, which a spot-check is tied to. Nobody hears Word Meanings of a reply. */
export function heardHash(card: LibraryCard): string {
  return hashOf(withoutReplyMeanings(card), new Set(["status", "kind", "firstRow"]));
}

export function hashOf(value: object, leftOut: ReadonlySet<string> = new Set()): string {
  return createHash("sha256").update(inOrder(value, leftOut)).digest("hex");
}

/** The JSON of a value with the fields of every object in the order of the alphabet. */
function inOrder(value: unknown, leftOut: ReadonlySet<string>): string {
  if (typeof value !== "object" || value === null) return JSON.stringify(value) ?? "null";
  if (Array.isArray(value)) return `[${value.map((one) => inOrder(one, leftOut)).join(",")}]`;
  const fields: string[] = [];
  for (const [key, one] of Object.entries(value).toSorted(byName)) {
    if (one !== undefined && !leftOut.has(key))
      fields.push(`${JSON.stringify(key)}:${inOrder(one, leftOut)}`);
  }
  return `{${fields.join(",")}}`;
}

function byName([one]: readonly [string, unknown], [other]: readonly [string, unknown]): number {
  return one < other ? -1 : 1;
}

type HashOfCard = WeakMap<LibraryCard, string>;

const textHashes: HashOfCard = new WeakMap();
const spokenHashes: HashOfCard = new WeakMap();

/** A card never changes, and every question about the library asks for its hash again. */
function onceForCard(hashes: HashOfCard, card: LibraryCard, work: () => string): string {
  const hash = hashes.get(card) ?? work();
  hashes.set(card, hash);
  return hash;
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
