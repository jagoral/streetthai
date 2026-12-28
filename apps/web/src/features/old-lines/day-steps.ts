import { currentPhraseId, type TopicSummary } from "@streetthai/content";
import { conversationStep, learnStep, type DayStep } from "../home/day-step.ts";
import { nextOnHome, type NextPhrase } from "../topics/next-phrase.ts";
import { doneIds } from "../topics/opened-phrases.ts";
import { firstLeft, phrasesOf, type EndOfDaySource } from "./end-of-day.ts";
import { moreText, repeatText } from "./names.ts";
import type { AfterTheEnd } from "./after-the-end.ts";
import { offerToday, oldLinesBefore } from "./offer.ts";

export interface DayStepsSource extends EndOfDaySource {
  /** Whether the Learner has had the first conversation today. */
  readonly hadConversation: boolean;
  /** What the Learner has taken up on a desktop after the end of the day. */
  readonly takesUp?: AfterTheEnd | undefined;
}

/**
 * The program of today, in the order in which Learn leads through it: some old phrases, and the new ones. The first day
 * begins with the conversation in place of old phrases. The other old phrases are an offer after the end, and a step
 * only for as many as the Learner has repeated, or while they do. Whoever goes on to new phrases after the end sees them
 * as one more step.
 */
export function daySteps(source: DayStepsSource): readonly DayStep[] {
  const { content, metDays, places, hasPaidAccess, hadConversation, takesUp } = source;
  const offer = offerToday(metDays);
  const old = phrasesOf(content, offer?.lines ?? [], hasPaidAccess);
  const kept = new Set(offer?.lines.slice(0, oldLinesBefore));
  const before = old.filter(({ id }) => kept.has(id));
  const after = old.filter(({ id }) => !kept.has(id));
  const isMetToday = (id: string | undefined) =>
    metDays.isToday(metDays.read().get(id ?? "")?.last ?? "");
  const repeated = after.filter(({ id }) => isMetToday(id));

  const done = doneIds(places);
  const next = nextOnHome(content.topics, places, hasPaidAccess === true);
  const day = placeOf(content.topics, offer?.until);
  const ofDay = day?.scene;
  const isLearned = ofDay !== undefined && ofDay.phrases.every(({ id }) => done.has(id));
  const hasNew = next?.isRepeat === false;
  const isOver = isMetToday(offer?.until) && isLearned;
  const repeatsBefore = firstLeft(metDays, before, 0) !== undefined;
  const learning = repeatsBefore ? "later" : "now";

  const steps: DayStep[] = [];
  if (hadConversation) steps.push(conversationStep);
  if (before.length > 0) {
    steps.push({ state: repeatsBefore ? "now" : "done", text: repeatText(before.length) });
  }
  if (!isOver && hasNew && next.scene !== ofDay) {
    steps.push(learnStep(next, done, learning));
    if (day !== undefined && !isLearned) steps.push(learnStep(day, done, "later"));
  } else if (day !== undefined && (isOver || hasNew)) {
    steps.push(learnStep(day, done, isOver ? "done" : learning));
  }
  if (!isOver) return steps;
  if (takesUp === "more") steps.push({ state: "now", text: moreText(after.length) });
  else if (repeated.length > 0) steps.push({ state: "done", text: moreText(repeated.length) });
  if (hasNew && takesUp !== "more" && (takesUp === "next" || hasGoneOn(source, next))) {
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
