import { currentPhraseId, type TopicSummary } from "@streetthai/content";
import { conversationStep, learnStep, type DayStep } from "../home/day-step.ts";
import { nextOnHome, type NextPhrase } from "../topics/next-phrase.ts";
import { doneIds } from "../topics/opened-phrases.ts";
import { firstLeft, phrasesOf, type EndOfDaySource } from "./end-of-day.ts";
import { moreText } from "./names.ts";
import { offerToday, oldLinesBefore } from "./offer.ts";

export interface DayStepsSource extends EndOfDaySource {
  /** Whether the Learner has had the first conversation today. */
  readonly hadConversation: boolean;
  /** Whether the Learner has just gone on after the end of the day, on this screen. */
  readonly goesOn?: boolean;
}

/**
 * The program of today, in the order in which Home leads through it: some old phrases, the new ones, and the other old
 * ones. The first day begins with the conversation in place of old phrases. Whoever goes on after the end sees
 * what they learn then as one more step. Exactly one step is the one of now, until all are done.
 */
export function daySteps(source: DayStepsSource): readonly DayStep[] {
  const { content, metDays, places, hasPaidAccess, hadConversation, goesOn = false } = source;
  const offer = offerToday(metDays);
  const old = phrasesOf(content, offer?.lines ?? [], hasPaidAccess);
  const kept = new Set(offer?.lines.slice(0, oldLinesBefore));
  const before = old.filter(({ id }) => kept.has(id));
  const after = old.filter(({ id }) => !kept.has(id));
  const isLeft = (phrases: typeof old) => firstLeft(metDays, phrases, 0) !== undefined;

  const done = doneIds(places);
  const next = nextOnHome(content.topics, places, hasPaidAccess === true);
  const day = placeOf(content.topics, offer?.until);
  const ofDay = day?.scene;
  const isEndMet =
    offer?.until !== undefined && metDays.isToday(metDays.read().get(offer.until)?.last ?? "");
  const isLearned = ofDay !== undefined && ofDay.phrases.every(({ id }) => done.has(id));
  const hasNew = next?.isRepeat === false;
  const isOver = isEndMet && isLearned;
  const stage = isLeft(before) ? "before" : isEndMet && isLeft(after) ? "after" : "learn";
  const stateOf = (part: typeof stage, isDone: boolean): DayStep["state"] => {
    if (stage === part) return "now";
    return isDone ? "done" : "later";
  };

  const steps: DayStep[] = [];
  if (hadConversation) steps.push(conversationStep);
  if (before.length > 0) {
    steps.push({ state: stateOf("before", true), text: repeatText(before.length) });
  }
  if (!isOver && hasNew && next.scene !== ofDay) {
    steps.push(learnStep(next, done, stateOf("learn", false)));
    if (day !== undefined && !isLearned) steps.push(learnStep(day, done, "later"));
  } else if (day !== undefined && (isOver || hasNew)) {
    steps.push(learnStep(day, done, isOver ? "done" : stateOf("learn", false)));
  }
  if (after.length > 0 && (isOver || hasNew)) {
    const state = stateOf("after", isEndMet && !isLeft(after));
    const detail = state === "done" ? {} : { detail: `up to ${after.length}` };
    steps.push({ state, text: moreText, ...detail });
  }
  if (isOver && stage === "learn" && hasNew && (goesOn || hasGoneOn(source, next))) {
    steps.push(learnStep(next, done, "now"));
  }
  return steps;
}

/**
 * Whether the Learner has opened something of what follows since the last new phrase of today. A phrase that they only chose
 * to learn next, and have not met, changes what follows and leaves the day done.
 */
export function hasGoneOn(
  { metDays, places }: Pick<EndOfDaySource, "metDays" | "places">,
  { scene }: Pick<NextPhrase, "scene">,
): boolean {
  const opened = places.opened.map((id) => currentPhraseId(id));
  const end = opened.indexOf(offerToday(metDays)?.until ?? "");
  const { unheard = [], started = [] } = places;
  const chosen = new Set(
    started.filter((id) => unheard.includes(id)).map((id) => currentPhraseId(id)),
  );
  return scene.phrases.some(({ id }) => opened.indexOf(id) > end && !chosen.has(id));
}

/** Where a phrase stands. */
export function placeOf(
  topics: readonly TopicSummary[],
  id: string | undefined,
): Pick<NextPhrase, "topic" | "scene"> | undefined {
  for (const topic of topics) {
    const scene = topic.scenes.find(({ phrases }) => phrases.some((phrase) => phrase.id === id));
    if (scene !== undefined) return { topic, scene };
  }
  return undefined;
}

function repeatText(count: number): string {
  return count === 1 ? "Repeat one phrase" : `Repeat ${count} phrases`;
}
