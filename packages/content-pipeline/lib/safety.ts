import { allergyWords, factChecks, safetyWords, type FactCheck } from "./data/safety-rules.ts";
import { allergyWord } from "./data/thai-rules.ts";
import { cardLines, type LibraryCard } from "./map-lines.ts";
import { textHash } from "./text-hash.ts";

/**
 * Why AI may not approve a card that could hurt somebody when it is wrong. A line on allergies is
 * never approved by AI. One on medicine or danger needs its facts checked in exactly this text.
 */
export function safetyDoubts(
  id: string,
  card: LibraryCard,
  checks: readonly FactCheck[] = factChecks,
): readonly string[] {
  const read = englishOf(card);
  if (
    allergyWords.test(read) ||
    cardLines(card).some(({ line }) => line.thai.includes(allergyWord))
  ) {
    return ["It is about an allergy. AI never writes or approves such a line."];
  }
  if (!safetyWords.test(read)) return [];
  const hash = textHash(card);
  return checks.some((check) => check.id === id && check.textHash === hash)
    ? []
    : ["It is about medicine or danger, and nobody checked its facts against an official source."];
}

function englishOf(card: LibraryCard): string {
  if ("slug" in card) return card.name;
  if ("amount" in card) return "";
  if (!("replyVariants" in card)) return card.meaning;
  const { meaning, tip, cue = "", replyVariants } = card;
  return [meaning, tip, cue, ...replyVariants.map((reply) => reply.meaning)].join("\n");
}
