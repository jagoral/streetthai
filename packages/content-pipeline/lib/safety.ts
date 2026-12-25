import {
  allergyWords,
  factChecks,
  safetyThai,
  safetyWords,
  type FactCheck,
} from "./data/safety-rules.ts";
import { allergyWord } from "./data/thai-rules.ts";
import { cardLines, type LibraryCard } from "./map-lines.ts";
import { textHash } from "./text-hash.ts";

/**
 * Why AI may not approve a card that could hurt somebody when it is wrong. A line on allergies is
 * never approved by AI. One on health, medicine or danger needs its facts checked in exactly this text.
 */
export function safetyDoubts(
  id: string,
  card: LibraryCard,
  checks: readonly FactCheck[] = factChecks,
): readonly string[] {
  const read = englishOf(card);
  const said = cardLines(card).map(({ line }) => line.thai);
  if (isAboutAllergy(card)) {
    return ["It is about an allergy. AI never writes or approves such a line."];
  }
  const namesDanger = said.some((thai) => safetyThai.some((word) => thai.includes(word)));
  if (!safetyWords.test(read) && !namesDanger) return [];
  const hash = textHash(card);
  return checks.some((check) => check.id === id && check.textHash === hash)
    ? []
    : [
        "It is about health, medicine or danger, and nobody checked its facts against an official source.",
      ];
}

/** Whether a card is about an allergy. AI never approves one, and no second reader gets one. */
export function isAboutAllergy(card: LibraryCard): boolean {
  return (
    allergyWords.test(englishOf(card)) ||
    cardLines(card).some(({ line }) => line.thai.includes(allergyWord))
  );
}

function englishOf(card: LibraryCard): string {
  if ("slug" in card) return card.name;
  if ("amount" in card) return "";
  if (!("replyVariants" in card)) return card.meaning;
  const { meaning, tip, cue = "", replyVariants } = card;
  return [meaning, tip, cue, ...replyVariants.map((reply) => reply.meaning)].join("\n");
}
