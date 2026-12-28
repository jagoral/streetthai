import { answersTitle } from "../answer-drill/answers-words.ts";
import { pricesTitle } from "../price-drill/prices-words.ts";
import { soundsTitle } from "../sounds/sounds-link.tsx";
import type { OfferCounts, PassAbility } from "./offer.ts";

export const abilitiesTitle = "In Thai, you learn to";

/**
 * Three things that a Learner can say with the Pass. The Topic that led to the offer comes first, then those
 * that people who stay in Thailand need most.
 */
export function offeredAbilities(
  { passAbilities }: OfferCounts,
  leadTopicId: string | undefined,
): readonly PassAbility[] {
  const wanted = new Set([leadTopicId, ...mostNeeded]);
  return [...wanted]
    .flatMap((id) => passAbilities.filter(({ topicId }) => topicId === id))
    .slice(0, mostNeeded.length);
}

/** One line under "You get". */
export interface PassLine {
  readonly icon: "phrases" | "replies" | "practice" | "words";
  readonly text: string;
}

/** Everything the Thailand Pass opens. A kind that this build does not sell is left out. */
export function passLines({ pass, passAnswered }: OfferCounts): readonly PassLine[] {
  const practice = [
    counted(pass.wordSets, "more set of words", "more sets of words"),
    counted(pass.buildUps, "more sentence to build", "more sentences to build"),
  ].filter((part) => part !== undefined);
  return [
    {
      icon: "phrases",
      text: `${pass.phrases} more ${pass.phrases === 1 ? "phrase" : "phrases"}, in a male and a female voice. Both are AI voices for now.`,
    },
    { icon: "replies", text: `Replies you may hear back to ${passAnswered} of them` },
    {
      icon: "practice",
      text: "Some of these phrases come back for practice, as the free ones do.",
    },
    ...(practice.length === 0 ? [] : [{ icon: "words", text: practice.join(", and ") } as const]),
  ];
}

/** Everything that needs no Pass, as one sentence. */
export function alwaysFree(counts: OfferCounts): string {
  const { free, dishes, hasPrices, hasAnswers, hasSoundIntro, hasFirstConversation } = counts;
  const parts = [
    counted(free.phrases, "phrase with its replies", "phrases with their replies"),
    counted(free.wordSets, "set of words", "sets of words"),
    counted(free.buildUps, "sentence to build", "sentences to build"),
    counted(dishes, "dish", "dishes"),
    hasPrices ? `“${pricesTitle}”` : undefined,
    hasAnswers ? `“${answersTitle}” with the free phrases` : undefined,
    hasSoundIntro ? `“${soundsTitle}”` : undefined,
    hasFirstConversation ? "the first conversation" : undefined,
  ].filter((part) => part !== undefined);
  return `${inOneLine.format(parts)}.`;
}

const mostNeeded = ["getting-around", "home", "plans"];

function counted(count: number, one: string, more: string): string | undefined {
  return count === 0 ? undefined : `${count} ${count === 1 ? one : more}`;
}

const inOneLine = new Intl.ListFormat("en-GB", { type: "conjunction" });
