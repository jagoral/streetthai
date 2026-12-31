import type { BuildMode } from "./build-mode.ts";
import { freeTopics } from "./data/free-topics.ts";
import { notYetLive } from "./data/not-yet-live.ts";
import { stepId } from "./library-index.ts";
import { isLiveReady, missingForLive } from "./live-ready.ts";
import type { StudioPack } from "./schema.ts";

/** Thrown when the packs do not make one library this build may show. It names every problem. */
export class LibraryError extends Error {
  readonly problems: readonly string[];

  constructor(problems: readonly string[]) {
    super(`This build cannot show the library:\n${problems.map((p) => `  - ${p}`).join("\n")}`);
    this.name = "LibraryError";
    this.problems = problems;
  }
}

/**
 * Refuses to build a library that breaks a rule. In every build each id is used once, a Build-up says only
 * lines that the library has, a fuller version belongs to one simple phrase of the library, a note belongs to
 * a phrase of its Topic without a fuller version, and exactly the `freeTopics` are free. A live build also shows phrases in both free Topics, sells more than it gives away,
 * and leaves out no pack that is not on the `waiting` list, so a Topic somebody paid for never disappears
 * unnoticed.
 */
export function checkLibrary(
  mode: BuildMode,
  packs: readonly StudioPack[],
  waiting: readonly string[] = notYetLive,
): void {
  const problems = [
    ...repeated(packs.map(({ id }) => id)).map((id) => `The pack ${id} is there twice.`),
    ...repeated(packs.flatMap(itemIds)).map((id) => `The id ${id} is used twice.`),
    ...repeated(packs.flatMap(({ topic }) => topic?.scenes.map(({ id }) => id) ?? [])).map(
      (id) => `The Scene ${id} is there twice.`,
    ),
    ...packs.flatMap(accessProblems),
    ...lostSteps(packs),
    ...fullerVersionProblems(packs),
    ...noteProblems(packs),
    ...cueProblems(packs),
    ...(mode === "live" ? liveProblems(packs, waiting) : []),
  ];
  if (problems.length > 0) throw new LibraryError(problems);
}

function itemIds({ phrases, prices, dishes, words, buildUps }: StudioPack): readonly string[] {
  return [
    ...[...phrases, ...prices, ...words, ...buildUps].map(({ id }) => id),
    ...dishes.map(({ slug }) => slug),
  ];
}

function lostSteps(packs: readonly StudioPack[]): readonly string[] {
  const said = new Set(
    packs.flatMap(({ words, phrases }) => [...words, ...phrases].map(({ id }) => id)),
  );
  return packs
    .flatMap(({ buildUps }) => buildUps)
    .flatMap(({ id, steps }) =>
      steps
        .map(stepId)
        .filter((step) => !said.has(step))
        .map((step) => `The Build-up ${id} says ${step}, which no pack has.`),
    );
}

function fullerVersionProblems(packs: readonly StudioPack[]): readonly string[] {
  const pairs = packs.flatMap(({ id: topicId, topic, phrases }) =>
    Object.entries(topic?.fullerVersions ?? {}).map(([fuller, simple]) => ({
      topicId,
      fuller,
      simple,
      isInTopic: phrases.some(({ id }) => id === fuller),
    })),
  );
  const said = new Set(packs.flatMap(({ phrases }) => phrases.map(({ id }) => id)));
  const fullerIds = new Set(pairs.map(({ fuller }) => fuller));
  return [
    ...pairs
      .filter(({ isInTopic }) => !isInTopic)
      .map(
        ({ topicId, fuller }) =>
          `The Topic ${topicId} has no phrase ${fuller}, which it calls a fuller version.`,
      ),
    ...pairs
      .filter(({ simple }) => !said.has(simple))
      .map(
        ({ fuller, simple }) => `${fuller} is a fuller version of ${simple}, which no pack has.`,
      ),
    ...pairs
      .filter(({ simple }) => fullerIds.has(simple))
      .map(
        ({ fuller, simple }) =>
          `${fuller} is a fuller version of ${simple}, which is a fuller version itself.`,
      ),
    ...repeated(pairs.map(({ simple }) => simple)).map(
      (simple) => `The phrase ${simple} has more than one fuller version.`,
    ),
  ];
}

/** A phrase has one more row at most, so one with a fuller version has no note. */
function noteProblems(packs: readonly StudioPack[]): readonly string[] {
  const simple = new Set(packs.flatMap(({ topic }) => Object.values(topic?.fullerVersions ?? {})));
  return packs.flatMap(({ id: topicId, topic, phrases }) =>
    Object.keys(topic?.goodToKnow ?? {}).flatMap((id) => [
      ...(phrases.some((phrase) => phrase.id === id)
        ? []
        : [`The Topic ${topicId} has a note for ${id}, which is no phrase of it.`]),
      ...(simple.has(id) ? [`The phrase ${id} has a note and a fuller version.`] : []),
    ]),
  );
}

function cueProblems(packs: readonly StudioPack[]): readonly string[] {
  return packs.flatMap(({ id: topicId, topic, phrases }) =>
    Object.keys(topic?.cues ?? {}).flatMap((id) => {
      const card = phrases.find((phrase) => phrase.id === id);
      if (card === undefined) {
        return [`The Topic ${topicId} has a Cue for ${id}, which is no phrase of it.`];
      }
      return card.cue === undefined ? [] : [`The phrase ${id} has two Cues.`];
    }),
  );
}

function accessProblems({ id, topic }: StudioPack): readonly string[] {
  if (topic === undefined || (topic.access === "free") === freeTopics.includes(id)) return [];
  return [
    topic.access === "free"
      ? `The Topic ${id} must need the Thailand Pass.`
      : `The Topic ${id} must be free.`,
  ];
}

function liveProblems(packs: readonly StudioPack[], waiting: readonly string[]): readonly string[] {
  const live = packs.filter((pack) => isLiveReady(pack, waiting));
  const free = shownPhrases(live, "free");
  const sold = shownPhrases(live, "pass");
  return [
    ...freeTopics
      .filter((id) => !packs.some((pack) => pack.id === id))
      .map((id) => `The free Topic ${id} is missing from packages/content/lib/packs.ts.`),
    ...packs
      .filter((pack) => !waiting.includes(pack.id) && !showsPhrases(pack))
      .filter(({ id, topic }) => topic !== undefined || freeTopics.includes(id))
      .map(({ id }) => `The Topic ${id} has no phrase to show.`),
    ...freeTopics
      .filter((id) => waiting.includes(id))
      .map((id) => `The free Topic ${id} cannot wait.`),
    ...packs
      .filter(hasSomethingToShow)
      .filter((pack) => !live.includes(pack) && !waiting.includes(pack.id))
      .map((pack) => `The pack ${pack.id} cannot go live: ${missingForLive(pack).join(", ")}.`),
    ...(sold === 0 ? ["There is no phrase for the Thailand Pass to open."] : []),
    ...(sold > 0 && sold <= free
      ? [`The Thailand Pass opens ${sold} phrases, which is not more than the ${free} free ones.`]
      : []),
  ];
}

function shownPhrases(packs: readonly StudioPack[], access: "free" | "pass"): number {
  return packs
    .filter(({ topic }) => topic?.access === access)
    .flatMap(({ phrases }) => phrases)
    .filter(({ status }) => status !== "placeholder").length;
}

/** A live build hides placeholders, so a Topic of placeholders is an empty one. */
function showsPhrases({ topic, phrases }: StudioPack): boolean {
  return topic !== undefined && phrases.some(({ status }) => status !== "placeholder");
}

/** Single words alone keep nothing waiting: the Sound Spelling intro stays hidden until its pack is ready. */
function hasSomethingToShow({ phrases, prices, dishes }: StudioPack): boolean {
  return phrases.length + prices.length + dishes.length > 0;
}

function repeated(ids: readonly string[]): readonly string[] {
  return [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))].toSorted();
}
