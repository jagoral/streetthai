import type { PhraseGate, PhraseSummary, TopicSummary } from "@streetthai/content";
import type { ListAccess } from "../../billing/last-access.ts";
import { asTitle } from "../../lib/as-title.ts";
import { nextOnHome, startOfTopic } from "./next-phrase.ts";
import { openedIds, progressIn } from "./opened-phrases.ts";
import type { Places } from "./places.ts";

/** The one filled button of an open Topic. */
export interface TopicAct {
  readonly phrase: PhraseSummary;
  readonly text: string;
  /** The phrase that comes next, once the Learner has begun the Topic and not finished it. */
  readonly next?: string;
  /** Its name for a screen reader, which says which phrase it opens. */
  readonly name: string;
  /** The phrases of the Topic that are still new, while one of them stands before an opened one. Else none. */
  readonly notOpened: readonly PhraseSummary[];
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
 * Start opens the next new phrase of the Topic, and is called Continue once one was opened. Once the Topic
 * is finished, the button goes on where Home does, into another Topic, and when nothing new is left
 * anywhere it repeats this one.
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
  if (!isFinished) {
    const isNew = progressIn(topic, places).opened === 0;
    return {
      ...act(phrase, isNew ? "Start" : "Continue"),
      ...(!isNew && { next: asTitle(phrase.meaning) }),
      notOpened: notOpenedIn(topic, places),
      isFinished,
      isAllFinished: false,
    };
  }
  const onward = nextOnHome(topics, places, access?.hasPaidAccess === true);
  if (onward === undefined || onward.isRepeat) {
    return {
      ...act(phrase, "Repeat this Topic"),
      notOpened: [],
      isFinished,
      isAllFinished: access !== undefined,
    };
  }
  const text = `Next: ${onward.topic.title}`;
  return {
    phrase: onward.phrase,
    text,
    name: text,
    notOpened: [],
    isFinished,
    isAllFinished: false,
  };
}

function notOpenedIn({ scenes }: TopicSummary, places: Places): readonly PhraseSummary[] {
  const known = openedIds(places);
  const phrases = scenes.flatMap((scene) => scene.phrases);
  const isNew = ({ id }: PhraseSummary) => !known.has(id);
  const hasGap = phrases.findIndex(isNew) < phrases.findLastIndex((phrase) => !isNew(phrase));
  return hasGap ? phrases.filter(isNew) : [];
}

function act(phrase: PhraseSummary, text: string) {
  return { phrase, text, name: `${text}: ${asTitle(phrase.meaning)}` };
}
