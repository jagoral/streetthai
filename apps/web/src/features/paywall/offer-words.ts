import { answersTitle } from "../answer-drill/answers-words.ts";
import { pricesTitle } from "../price-drill/prices-words.ts";
import { soundsTitle } from "../sounds/sounds-link.tsx";
import { THAILAND_PASS_DAYS } from "@streetthai/entitlements/client";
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

/** How long the Scenes of the Pass take. It is left out when one a day does not fit into the Pass. */
export function passPlan({ passScenes }: OfferCounts): string | undefined {
  return passScenes < 2 || passScenes > THAILAND_PASS_DAYS
    ? undefined
    : `There are ${passScenes} short scenes from everyday life. With one a day, you finish in ${passScenes} days.`;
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

/** What ends with the Pass. It points at the list, so that the two never differ. */
export const afterThePass =
  "everything under “You get” locks. Nothing else changes, and you can extend before it ends or get a new one later.";

const mostNeeded = ["getting-around", "home", "plans"];

function counted(count: number, one: string, more: string): string | undefined {
  return count === 0 ? undefined : `${count} ${count === 1 ? one : more}`;
}

const inOneLine = new Intl.ListFormat("en-GB", { type: "conjunction" });
