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
 * What Home shows. It goes on after the phrase that was opened for the first time last, into the next Scene
 * and the next Topic, and passes by every phrase that was opened before. While one is left to open, looking
 * back changes nothing. Paid Topics count with paid access only; without it, or while access is not known,
 * Home goes on in the free Topics. At the end it takes up what was passed over. Once every phrase was
 * opened, it goes through them again, on from the one that was opened last. Home never sells.
 */
export function nextOnHome(
  topics: readonly TopicSummary[],
  places: Places,
  hasPaidAccess: boolean,
): NextPhrase | undefined {
  const open = topics.filter(({ access }) => hasPaidAccess || access === "free");
  return phraseToOpen(open.flatMap(phrasesIn), places);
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

/** What Start of a Topic opens. It goes through the Topic as Home goes through all of them. */
export function startOfTopic(topic: TopicSummary, places: Places): NextPhrase | undefined {
  return phraseToOpen(phrasesIn(topic), places);
}

/** What a Build-up opens in the Scene it belongs to. It goes through the Scene as Home goes through all. */
export function startOfScene({ phrases }: SceneSummary, places: Places): PhraseSummary | undefined {
  return phraseToOpen(
    phrases.map((phrase) => ({ phrase })),
    places,
  )?.phrase;
}

/** The Topic of the phrase that was opened last. */
export function topicOpenedLast(
  topics: readonly TopicSummary[],
  { last }: Places,
): TopicSummary | undefined {
  if (last === undefined) return undefined;
  const id = currentPhraseId(last);
  return topics.find((topic) => phrasesIn(topic).some(({ phrase }) => phrase.id === id));
}

/**
 * The first phrase of `walk` that was not opened yet, after the newest one that was, or else from its start.
 * When all were opened, it is the one after the phrase that was opened last, and after the end the first.
 */
function phraseToOpen<Item extends Pick<NextPhrase, "phrase">>(
  walk: readonly Item[],
  { opened, last }: Places,
): Item | undefined {
  const known = opened.map((id) => currentPhraseId(id));
  const isNew = ({ phrase }: Item) => !known.includes(phrase.id);
  const indexIn = (id: string | undefined) => walk.findIndex(({ phrase }) => phrase.id === id);
  const newest = indexIn(known.findLast((id) => indexIn(id) !== -1));
  return (
    walk.slice(newest + 1).find(isNew) ??
    walk.find(isNew) ??
    walk[indexIn(last && currentPhraseId(last)) + 1] ??
    walk[0]
  );
}

function phrasesIn(topic: TopicSummary): readonly NextPhrase[] {
  return topic.scenes.flatMap((scene) =>
    scene.phrases.map((phrase, index) => ({ topic, scene, phrase, index })),
  );
}
