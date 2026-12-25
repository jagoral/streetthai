import { nativeDoubts } from "./data/native-doubts.ts";
import { hashOf } from "./text-hash.ts";
import { isWanted, libraryItems, reviewPasses, type LibraryItem } from "./library-item.ts";
import type { Library } from "./library.ts";
import type { NativeList } from "./parse/library-records.ts";

/** The seed of the native speaker's sample. Changing it would draw another sample. */
const nativeSeed = 20261224;

/** The share of the other items of a Topic that the native speaker reads. */
const nativeShare = 0.2;

/**
 * Why each item must be read by the native speaker. The stored list is only ever added to, so an item
 * cannot leave it, and an easier sample cannot be drawn by drawing again.
 */
export function nativeList(library: Library): NativeList {
  const { required } = library.nativeList;
  const items = libraryItems(library).filter(isWanted);
  const steps = new Set(
    library.manifest.topics
      .flatMap(({ buildUps }) => buildUps)
      .flatMap((buildUp) =>
        buildUp.steps.map((step) => ("word" in step ? step.word : step.phrase)),
      ),
  );
  const reasons = new Map(Object.entries(required).map(([id, why]) => [id, new Set(why)]));
  const add = (id: string, why: string) => {
    reasons.set(id, (reasons.get(id) ?? new Set<string>()).add(why));
  };
  for (const item of items) for (const why of reasonsOf(item, steps)) add(item.id, why);
  for (const [topic, rest] of byTopic(
    items.filter((item) => reasonsOf(item, steps).length === 0),
  )) {
    const missing = Math.ceil(rest.length * nativeShare) - sampledOf(rest, required).length;
    const drawn = rest
      .filter(({ id }) => required[id]?.includes(sampled) !== true)
      .toSorted((one, other) => (drawOf(one.id) < drawOf(other.id) ? -1 : 1))
      .slice(0, Math.max(0, missing));
    for (const { id } of drawn) add(id, sampled);
    if (hasSampleError(topic, library)) {
      for (const { id } of items.filter((item) => item.topic.id === topic))
        add(id, "error in the sample");
    }
  }
  for (const item of items) {
    if (item.tones.length > 0) add(item.id, "tone");
    if (item.review !== undefined && !reviewPasses(item.review)) add(item.id, "blind reviewer");
  }
  return {
    seed: nativeSeed,
    required: Object.fromEntries(
      [...reasons]
        .toSorted(([one], [other]) => (one < other ? -1 : 1))
        .map(([id, why]) => [id, [...why].toSorted()]),
    ),
  };
}

/** The items the stored list lacks. A test keeps it empty for the committed library. */
export function missingFromNativeList(library: Library): readonly string[] {
  const { required } = library.nativeList;
  return Object.keys(nativeList(library).required).filter((id) => required[id] === undefined);
}

const sampled = "sample";

const doubted: ReadonlySet<string> = new Set(nativeDoubts.map(({ id }) => id));

/** What puts an item on the list whatever its text says. */
function reasonsOf(
  { id, brief, topic }: LibraryItem,
  steps: ReadonlySet<string>,
): readonly string[] {
  return [
    ...(brief.kind === "phrase" && topic.about?.access === "free" ? ["free"] : []),
    ...(brief.kind === "phrase" && brief.cue !== undefined ? ["reaction"] : []),
    ...(brief.kind === "word" ? ["single word"] : []),
    ...(steps.has(id) ? ["Build-up"] : []),
    ...(topic.nativeReads === "all" ? ["whole Topic"] : []),
    ...(doubted.has(id) ? ["a reader's doubt"] : []),
  ];
}

function sampledOf(items: readonly LibraryItem[], required: NativeList["required"]) {
  return items.filter(({ id }) => required[id]?.includes(sampled) === true);
}

/** An error in the Thai or the Sound Spelling of a sampled line. A tip is not taught by ear. */
function hasSampleError(topic: string, { manifest, nativeList: list, nativeVerdicts }: Library) {
  const ids = new Set(
    manifest.topics.find(({ id }) => id === topic)?.items.map(({ id }) => id) ?? [],
  );
  return nativeVerdicts.some(
    ({ id, marks }) =>
      ids.has(id) &&
      list.required[id]?.includes(sampled) === true &&
      (marks.thai === "no" || marks.soundSpelling === "no"),
  );
}

function byTopic(items: readonly LibraryItem[]): ReadonlyMap<string, readonly LibraryItem[]> {
  return Map.groupBy(items, ({ topic }) => topic.id);
}

function drawOf(id: string): string {
  return hashOf([nativeSeed, id]);
}
