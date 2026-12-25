import {
  currentPhraseId,
  type PhraseSummary,
  type SceneSummary,
  type TopicSummary,
} from "@streetthai/content";
import { openedIds } from "./opened-phrases.ts";
import { placesAfter, type Places } from "./places.ts";

/** The phrase that comes next for the Learner, and the Scene it stands in. */
export interface NextPhrase {
  readonly topic: TopicSummary;
  readonly scene: SceneSummary;
  readonly phrase: PhraseSummary;
  /** The place of the phrase in its Scene, which is how many phrases of the Scene are done. */
  readonly index: number;
  /** Whether it was opened before. Then nothing where it comes from is left to open: all is finished. */
  readonly isRepeat: boolean;
}

type Step = Omit<NextPhrase, "isRepeat">;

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
  return nextIn(openIn(topics, hasPaidAccess).flatMap(phrasesIn), places);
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

/** What stands directly before `next` on the way of Home, if it was opened. */
export function openedBefore(
  topics: readonly TopicSummary[],
  places: Places,
  hasPaidAccess: boolean,
  next: NextPhrase,
): NextPhrase | undefined {
  const walk = openIn(topics, hasPaidAccess).flatMap(phrasesIn);
  const step = walk[walk.findIndex(({ phrase }) => phrase.id === next.phrase.id) - 1];
  if (step === undefined || !openedIds(places).has(step.phrase.id)) return undefined;
  return { ...step, isRepeat: next.isRepeat };
}

/** What Start of a Topic opens. It goes through the Topic as Home goes through all of them. */
export function startOfTopic(topic: TopicSummary, places: Places): NextPhrase | undefined {
  return nextIn(phrasesIn(topic), places);
}

/**
 * What Next opens after the last step of a Build-up: a phrase that was not opened yet, in the Scene that the
 * Build-up belongs to, or else in its Topic. The sentence that was just built is not new any more. `undefined`
 * when every phrase of the Topic was opened.
 */
export function phraseAfterBuildUp(
  topic: Pick<TopicSummary, "scenes">,
  built: Pick<PhraseSummary, "id">,
  places: Places,
): PhraseSummary | undefined {
  const scene = topic.scenes.find(({ phrases }) => phrases.some(({ id }) => id === built.id));
  const known = placesAfter(places, built);
  const walks = [scene?.phrases ?? [], topic.scenes.flatMap(({ phrases }) => phrases)];
  for (const walk of walks) {
    const next = newPhraseIn(
      walk.map((phrase) => ({ phrase })),
      places,
      known,
    );
    if (next !== undefined) return next.phrase;
  }
  return undefined;
}

/** The Topic of the phrase that was opened last. */
export function topicOpenedLast(
  topics: readonly TopicSummary[],
  { recent }: Places,
): TopicSummary | undefined {
  const walk = topics.flatMap(phrasesIn);
  return walk[latestIn(walk, recent)]?.topic;
}

/** A sentence that was only built is never passed by, so a Build-up does not move the place. */
function nextIn(walk: readonly Step[], places: Places): NextPhrase | undefined {
  const { opened, recent } = places;
  const step = phraseToOpen(walk, { opened, recent });
  const known = openedIds(places);
  return step && { ...step, isRepeat: walk.every(({ phrase }) => known.has(phrase.id)) };
}

/**
 * The first phrase of `walk` that was not opened yet, after the newest one that was, or else from its start.
 * When all were opened, it is the one after the phrase of `walk` that was opened last, and after the end the
 * first.
 */
function phraseToOpen<Item extends Pick<NextPhrase, "phrase">>(
  walk: readonly Item[],
  places: Places,
): Item | undefined {
  return newPhraseIn(walk, places) ?? walk[latestIn(walk, places.recent) + 1] ?? walk[0];
}

/** The first phrase of `walk` that is not in `known`, after the newest one that was opened, or from its start. */
function newPhraseIn<Item extends Pick<NextPhrase, "phrase">>(
  walk: readonly Item[],
  places: Places,
  known = places,
): Item | undefined {
  const ids = openedIds(known);
  const isNew = ({ phrase }: Item) => !ids.has(phrase.id);
  return walk.slice(latestIn(walk, places.opened) + 1).find(isNew) ?? walk.find(isNew);
}

/** Where the last of `ids` that is in `walk` stands there, or -1. */
function latestIn(walk: readonly Pick<NextPhrase, "phrase">[], ids: readonly string[]): number {
  const indexes = new Map(walk.map(({ phrase }, index) => [phrase.id, index]));
  const latest = ids.findLast((id) => indexes.has(currentPhraseId(id)));
  return latest === undefined ? -1 : (indexes.get(currentPhraseId(latest)) ?? -1);
}

function openIn(topics: readonly TopicSummary[], hasPaidAccess: boolean): readonly TopicSummary[] {
  return topics.filter(({ access }) => hasPaidAccess || access === "free");
}

function phrasesIn(topic: TopicSummary): readonly Step[] {
  return topic.scenes.flatMap((scene) =>
    scene.phrases.map((phrase, index) => ({ topic, scene, phrase, index })),
  );
}
