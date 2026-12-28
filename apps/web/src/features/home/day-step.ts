import { conversationTitle } from "../conversation/conversation-title.ts";
import { inWholeNames } from "../../lib/in-whole-names.ts";
import type { NextPhrase } from "../topics/next-phrase.ts";
import { howManyDone } from "./how-many-done.ts";

/** What the list of the steps is called. */
export const dayTitle = "Today";

/** One line of the program of today. It is there to read, and nothing opens from it. */
export interface DayStep {
  readonly state: "done" | "now" | "later";
  readonly text: string;
  /** How many phrases: how many of the new ones are done, or how many there are at most. */
  readonly detail?: string;
  /** The Topic of the new phrases. */
  readonly topic?: string;
}

/** The first step of a first day, for a Learner who has not skipped it. */
export const conversationStep: DayStep = { state: "done", text: conversationTitle };

/** The step of the new phrases, which every day has. */
export function learnStep(
  { topic, scene: { title, phrases } }: Pick<NextPhrase, "topic" | "scene">,
  done: ReadonlySet<string>,
  state: DayStep["state"],
): DayStep {
  const doneHere = phrases.filter(({ id }) => done.has(id)).length;
  const isWhole = doneHere === phrases.length;
  return {
    state,
    text: `Learn “${inWholeNames(title)}”`,
    detail: howManyDone(isWhole ? 0 : doneHere, phrases.length),
    topic: topic.title,
  };
}

/** What is known of the program before the phrases from earlier days are chosen: the new ones. */
export function firstSteps(
  next: Pick<NextPhrase, "topic" | "scene" | "isRepeat"> | undefined,
  done: ReadonlySet<string>,
): readonly DayStep[] {
  return next === undefined || next.isRepeat ? [] : [learnStep(next, done, "now")];
}
