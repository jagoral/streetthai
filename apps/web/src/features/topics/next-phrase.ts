import {
  currentPhraseId,
  type PhraseSummary,
  type SceneSummary,
  type TopicSummary,
} from "@streetthai/content";
import { placesAfter, type Places } from "./places.ts";

/** The phrase that comes next for the Learner, and the Scene it stands in. */
export interface NextPhrase {
  readonly topic: TopicSummary;
  readonly scene: SceneSummary;
  readonly phrase: PhraseSummary;
  /** The place of the phrase in its Scene, which is how many phrases of the Scene are done. */
  readonly index: number;
}

/**
 * What Home shows. It goes on after the last phrase that was opened, into the next Scene and the next
 * Topic. Paid Topics count with paid access only; without it, or while access is not known, Home goes on
 * in the last free Topic. After the last phrase of the last Topic it takes up the first Topic that is not
 * finished, and when there is none it starts again. Home never sells.
 */
export function nextOnHome(
  topics: readonly TopicSummary[],
  places: Places,
  hasPaidAccess: boolean,
): NextPhrase | undefined {
  const open = topics.filter(({ access }) => hasPaidAccess || access === "free");
  const lastId = hasPaidAccess ? places.topicId : places.freeTopicId;
  const at = open.findIndex(({ id }) => id === lastId);
  const last = open[at];
  if (last === undefined) return firstUnfinished(open, places);
  const following = open[at + 1];
  return (
    phraseAfterPlace(last, places) ??
    (following === undefined ? firstUnfinished(open, places) : startOfTopic(following, places))
  );
}

/** What follows on Home once `next` was opened. */
export function followingOnHome(
  topics: readonly TopicSummary[],
  places: Places,
  hasPaidAccess: boolean,
  { phrase }: NextPhrase,
): NextPhrase | undefined {
  return nextOnHome(topics, placesAfter(places, phrase), hasPaidAccess);
}

/** What Start of a Topic opens: the phrase after the last one that was opened, or the first again. */
export function startOfTopic(topic: TopicSummary, places: Places): NextPhrase | undefined {
  return phraseAfterPlace(topic, places) ?? phraseAt(topic, 0);
}

/**
 * What a Build-up opens in the Scene it belongs to: the phrase after the Learner's place when both are in
 * this Scene, else its first one.
 */
export function startOfScene(
  { phrases }: SceneSummary,
  opened: string | undefined,
): PhraseSummary | undefined {
  const at = phrases.findIndex(({ id }) => opened !== undefined && id === currentPhraseId(opened));
  return at === -1 ? phrases[0] : (phrases[at + 1] ?? phrases[0]);
}

/** The next phrase of a Topic, or nothing when its last phrase was opened last. */
function phraseAfterPlace(topic: TopicSummary, { opened }: Places): NextPhrase | undefined {
  const kept = opened[topic.id];
  if (kept === undefined) return phraseAt(topic, 0);
  const id = currentPhraseId(kept);
  const phrases = topic.scenes.flatMap((scene) => scene.phrases);
  return phraseAt(topic, phrases.findIndex((phrase) => phrase.id === id) + 1);
}

function firstUnfinished(topics: readonly TopicSummary[], places: Places): NextPhrase | undefined {
  for (const topic of topics) {
    const next = phraseAfterPlace(topic, places);
    if (next !== undefined) return next;
  }
  const [first] = topics;
  return first === undefined ? undefined : phraseAt(first, 0);
}

function phraseAt(topic: TopicSummary, position: number): NextPhrase | undefined {
  let index = position;
  for (const scene of topic.scenes) {
    const phrase = scene.phrases[index];
    if (phrase !== undefined) return { topic, scene, phrase, index };
    index -= scene.phrases.length;
  }
  return undefined;
}
