import type { DayPart } from "../old-lines/offer.ts";
import type { TopicSummary } from "@streetthai/content";
import { startOfTopic, type NextPhrase } from "./next-phrase.ts";
import type { Places } from "./places.ts";

declare module "@tanstack/react-router" {
  interface HistoryState {
    /** What Learn says over its steps right after the Learner chose another Topic. */
    readonly chosen?: string | undefined;
  }
}

/** Where a chosen Topic begins, unless all of it is done. */
export function startOf(topic: TopicSummary, places: Places): NextPhrase | undefined {
  const start = startOfTopic(topic, places);
  return start?.isRepeat === false ? start : undefined;
}

/** Says that the choice worked, and where the Topic before waits. The words say when the Topic comes. */
export function chosenNote(
  { title }: Pick<TopicSummary, "title">,
  before: NextPhrase | undefined,
  dayPart: DayPart,
): string {
  const waits = waitsAt(before);
  const now = {
    repeat: `You learn “${title}” today, after the phrases that you repeat.`,
    learn: `You learn “${title}” now.`,
    after: `“${title}” comes next.`,
  }[dayPart];
  return waits === undefined ? now : `${now} ${waits}`;
}

/** Where a Topic waits that the Learner has left for another one, such as "“First words” waits at phrase 13 and comes back after that." */
export function waitsAt(before: NextPhrase | undefined): string | undefined {
  if (before === undefined || before.isRepeat) return undefined;
  const { topic, phrase } = before;
  const at = topic.scenes.flatMap(({ phrases }) => phrases).findIndex(({ id }) => id === phrase.id);
  if (at === 0) return `“${topic.title}” comes after that.`;
  return `“${topic.title}” waits at phrase ${at + 1} and comes back after that.`;
}
