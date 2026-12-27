import {
  currentPhraseId,
  type PhraseSummary,
  type SceneSummary,
  type TopicSummary,
} from "@streetthai/content";
import { doneIds, metIds, progressIn } from "./opened-phrases.ts";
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
 * What Home shows: the next new phrase of the Topic that the Learner has begun last and not finished, or else
 * the first phrase of all that was not opened yet. A Topic is begun once its Start opened a phrase, or once
 * its first two phrases were opened, so a phrase from further on, or a few, never move Home away from the
 * lesson. Paid Topics count with paid access only; without it, or while access is not known, Home goes on in
 * the free Topics. Once every phrase was opened, it goes through them again, on from the one that was opened
 * last. Home never sells.
 */
export function nextOnHome(
  topics: readonly TopicSummary[],
  places: Places,
  hasPaidAccess: boolean,
): NextPhrase | undefined {
  const open = openIn(topics, hasPaidAccess);
  const begun = begunLast(open, places);
  const walk = begun === undefined ? open.flatMap(phrasesIn) : phrasesIn(begun);
  return nextIn(walk, places);
}

/**
 * The Topic that the Learner has just finished, while Home stands at the first phrase that they do of another
 * one. Hearing that phrase does not end it, so nothing moves while its sound plays.
 */
export function finishedBefore(
  topics: readonly TopicSummary[],
  places: Places,
  { topic, phrase, isRepeat }: NextPhrase,
): TopicSummary | undefined {
  const known = doneIds(places);
  const isBegun = phrasesIn(topic).some(
    (one) => one.phrase.id !== phrase.id && known.has(one.phrase.id),
  );
  if (isRepeat || isBegun) return undefined;
  const recent = places.recent.filter((id) => currentPhraseId(id) !== phrase.id);
  const last = topicOpenedLast(topics, { ...places, recent });
  return last !== undefined && progressIn(last, places).isFinished ? last : undefined;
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
  if (step === undefined || !doneIds(places).has(step.phrase.id)) return undefined;
  return { ...step, isRepeat: next.isRepeat };
}

/** What Start of a Topic opens: its first phrase that was neither opened nor built. */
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
    const steps = walk.map((phrase) => ({ phrase }));
    const further = steps.slice(latestIn(steps, [...metIds(places)]) + 1);
    const next = newPhraseIn(further, known) ?? newPhraseIn(steps, known);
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

function nextIn(walk: readonly Step[], places: Places): NextPhrase | undefined {
  const step = phraseToOpen(walk, places);
  const known = doneIds(places);
  return step && { ...step, isRepeat: walk.every(({ phrase }) => known.has(phrase.id)) };
}

/**
 * The Topic that was gone on with last, by its Start or from its first phrase on, and is not finished. Without
 * Start one phrase does not begin a Topic, because somebody may only need it, and neither do phrases from further
 * on. A sentence that was only built begins nothing, and leaves no gap between the first phrases either.
 * Start opens the first phrase that is not done. So one with several before it, and none of them done, was started in
 * another Topic and came here with an update, and it does not count.
 */
function begunLast(topics: readonly TopicSummary[], places: Places): TopicSummary | undefined {
  const { opened, started = [] } = places;
  const known = doneIds(places);
  const byStart = new Set(started.map((id) => currentPhraseId(id)));
  const turns = new Map(opened.map((id, turn) => [currentPhraseId(id), turn]));
  let begun: TopicSummary | undefined;
  let last = -1;
  for (const topic of topics) {
    const ids = phrasesIn(topic).map(({ phrase }) => phrase.id);
    const gap = ids.findIndex((id) => !known.has(id));
    if (gap < 0) continue;
    const inOrder = ids.slice(0, gap).filter((id) => turns.has(id));
    const isStart = (id: string, at: number) =>
      byStart.has(id) && (at < 2 || ids.slice(0, at).some((before) => known.has(before)));
    const begins = [...(inOrder.length > 1 ? inOrder : []), ...ids.filter(isStart)];
    const turn = Math.max(...begins.map((id) => turns.get(id) ?? -1));
    if (turn > last) [begun, last] = [topic, turn];
  }
  return begun;
}

/**
 * The first phrase of `walk` that was not opened yet. When all were opened, it is the one after the phrase of
 * `walk` that was opened last, and after the end the first.
 */
function phraseToOpen<Item extends Pick<NextPhrase, "phrase">>(
  walk: readonly Item[],
  places: Places,
): Item | undefined {
  return newPhraseIn(walk, places) ?? walk[latestIn(walk, places.recent) + 1] ?? walk[0];
}

/** The first phrase of `walk` that was neither opened nor built. */
function newPhraseIn<Item extends Pick<NextPhrase, "phrase">>(
  walk: readonly Item[],
  places: Places,
): Item | undefined {
  const known = doneIds(places);
  return walk.find(({ phrase }) => !known.has(phrase.id));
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
