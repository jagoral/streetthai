import type { DayPart } from "../old-lines/offer.ts";
import type { PhraseGate, PhraseSummary, TopicSummary } from "@streetthai/content";
import type { ListAccess } from "../../billing/last-access.ts";
import { learnName } from "../../components/learn-name.ts";
import { asTitle } from "../../lib/as-title.ts";
import { nextOnHome, startOfTopic, type NextPhrase } from "./next-phrase.ts";
import { chosenNote, waitsAt } from "./chosen-topic.ts";
import { doneIds } from "./opened-phrases.ts";
import type { Places } from "./places.ts";

/** The one button of an open Topic. */
export interface TopicAct {
  /** Where it leads: to Learn, which teaches the Topic, or to a phrase of a Topic that is repeated. */
  readonly leadsTo: "learn" | "phrase";
  /** The phrase from which Learn goes on, or which the button opens. */
  readonly phrase: PhraseSummary;
  readonly text: string;
  /** What Learn goes on with, or when it takes this Topic and where the one before waits. */
  readonly next?: string;
  /** Whether a press makes this Topic the one that Learn goes on with. */
  readonly begins: boolean;
  /** What Learn says right after that press. */
  readonly chosen?: string;
  /** Its name for a screen reader, which says what it leads to. */
  readonly name: string;
  /** The phrases of the Topic that are still new, while one of them stands before one that is done. Else none. */
  readonly notOpened: readonly PhraseSummary[];
  /** Repeats a finished Topic from its first phrase, while the button itself leads to Learn. */
  readonly repeat?: Pick<TopicAct, "phrase" | "text" | "name">;
  /** Whether every phrase of this Topic is done. */
  readonly isFinished: boolean;
  /** Whether nothing new is left in any Topic that the Learner may open. Never while that is not known. */
  readonly isAllFinished: boolean;
}

/** What a press on the button remembers: "Learn this next" begins the Topic, and the other ways do not. */
export function pressAct(
  button: TopicAct | undefined,
  onStart: (phrase: PhraseSummary) => void,
): void {
  if (button?.begins === true) onStart(button.phrase);
}

export interface TopicActSource {
  readonly topic: TopicSummary;
  readonly topics: readonly TopicSummary[];
  readonly gate: PhraseGate;
  readonly access: ListAccess | undefined;
  readonly places: Places;
  /** Where the Learner is in the program of today, which says when this Topic comes. */
  readonly dayPart?: DayPart | undefined;
}

/**
 * A Topic is learned on Learn and only looked up here. So the button makes Learn go on with this Topic, from its
 * first new phrase. Where Learn stands in this Topic already, and where the Topic is finished, it leads there
 * and says what comes next. When nothing new is left anywhere, it repeats this Topic.
 */
export function topicAct({
  topic,
  topics,
  gate,
  access,
  places,
  dayPart = "learn",
}: TopicActSource): TopicAct | undefined {
  const start = gate === "open" ? startOfTopic(topic, places) : undefined;
  if (start === undefined) return undefined;
  const { phrase, isRepeat: isFinished } = start;
  const onward = nextOnHome(topics, places, access?.hasPaidAccess === true);
  if (!isFinished) {
    const isHere = onward?.isRepeat === false && onward.topic.id === topic.id;
    return {
      ...(isHere
        ? toLearn(phrase, asTitle(phrase.meaning))
        : {
            ...learnThis,
            phrase,
            next: whenAndThen(dayPart, onward),
            chosen: chosenNote(topic, onward, dayPart),
            name: `${learnThis.text}: ${topic.title}`,
          }),
      notOpened: notOpenedIn(topic, places),
      isFinished,
      isAllFinished: false,
    };
  }
  if (onward === undefined || onward.isRepeat) {
    return {
      leadsTo: "phrase",
      begins: false,
      ...repeatFrom(phrase),
      notOpened: [],
      isFinished,
      isAllFinished: access !== undefined,
    };
  }
  const first = topic.scenes[0]?.phrases[0];
  return {
    ...toLearn(onward.phrase, onward.topic.title),
    ...(first && { repeat: repeatFrom(first) }),
    notOpened: [],
    isFinished,
    isAllFinished: false,
  };
}

/** Says when Learn takes the Topic, and where the one waits that Learn stands in until then. */
function whenAndThen(dayPart: DayPart, onward: NextPhrase | undefined): string {
  const when = {
    repeat: "You start it today, after the phrases that you repeat.",
    learn: "You start it today.",
    after: "It comes after what you have learned today.",
  }[dayPart];
  const waits = waitsAt(onward);
  return waits === undefined ? when : `${when} ${waits}`;
}

const learnThis = { leadsTo: "learn", text: "Learn this next", begins: true } as const;

const repeatText = "Repeat this Topic";

function notOpenedIn({ scenes }: TopicSummary, places: Places): readonly PhraseSummary[] {
  const known = doneIds(places);
  const phrases = scenes.flatMap((scene) => scene.phrases);
  const isNew = ({ id }: PhraseSummary) => !known.has(id);
  const hasGap = phrases.findIndex(isNew) < phrases.findLastIndex((phrase) => !isNew(phrase));
  return hasGap ? phrases.filter(isNew) : [];
}

function toLearn(phrase: PhraseSummary, title: string) {
  const [text, next] = [`Go to ${learnName}`, `Next: ${title}`];
  return { leadsTo: "learn", phrase, text, next, begins: false, name: `${text}. ${next}` } as const;
}

function repeatFrom(phrase: PhraseSummary) {
  return { phrase, text: repeatText, name: `${repeatText}: ${asTitle(phrase.meaning)}` };
}
