import type { PhraseGate, PhraseSummary, TopicSummary } from "@streetthai/content";
import type { ListAccess } from "../../billing/last-access.ts";
import { asTitle } from "../../lib/as-title.ts";
import { nextOnHome, startOfTopic } from "./next-phrase.ts";
import type { Places } from "./places.ts";

/** The one filled button of an open Topic. */
export interface TopicAct {
  readonly phrase: PhraseSummary;
  readonly text: string;
  /** Its name for a screen reader, which says which phrase it opens. */
  readonly name: string;
  /** Whether the Learner has opened every phrase of this Topic. */
  readonly isFinished: boolean;
  /** Whether nothing new is left in any Topic that the Learner may open. Never while that is not known. */
  readonly isAllFinished: boolean;
}

export interface TopicActSource {
  readonly topic: TopicSummary;
  readonly topics: readonly TopicSummary[];
  readonly gate: PhraseGate;
  readonly access: ListAccess | undefined;
  readonly places: Places;
}

/**
 * Start opens the next new phrase of the Topic. Once the Topic is finished, the button goes on where Home
 * does, into another Topic, and when nothing new is left anywhere it repeats this one.
 */
export function topicAct({
  topic,
  topics,
  gate,
  access,
  places,
}: TopicActSource): TopicAct | undefined {
  const start = gate === "open" ? startOfTopic(topic, places) : undefined;
  if (start === undefined) return undefined;
  const { phrase, isRepeat: isFinished } = start;
  if (!isFinished) return { ...act(phrase, "Start"), isFinished, isAllFinished: false };
  const onward = nextOnHome(topics, places, access?.hasPaidAccess === true);
  if (onward === undefined || onward.isRepeat) {
    return { ...act(phrase, "Repeat this Topic"), isFinished, isAllFinished: access !== undefined };
  }
  const text = `Next: ${onward.topic.title}`;
  return { phrase: onward.phrase, text, name: text, isFinished, isAllFinished: false };
}

function act(phrase: PhraseSummary, text: string) {
  return { phrase, text, name: `${text}: ${asTitle(phrase.meaning)}` };
}
