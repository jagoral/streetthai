import { parseStudioPack, type StudioPack } from "@streetthai/content";
import {
  cardsOf,
  isWanted,
  libraryItems,
  nativeRefuses,
  type LibraryItem,
} from "./library-item.ts";
import { mergedMain } from "./library-source.ts";
import { readLibrary, type Library } from "./library.ts";
import type { LibraryCard } from "./map-lines.ts";
import { missingFromNativeList } from "./native-list.ts";
import type { Topic } from "./parse/manifest.ts";
import { textHash } from "./text-hash.ts";
import { packTopic, refreshedPacks } from "./topic-packs.ts";

/** Thrown when anything in the library is unsettled. It names every item, and nothing is recorded. */
export class RecordingRefusedError extends Error {
  readonly problems: readonly string[];

  constructor(problems: readonly string[]) {
    super(`Nothing is recorded:\n${problems.map((problem) => `  - ${problem}`).join("\n")}`);
    this.name = "RecordingRefusedError";
    this.problems = problems;
  }
}

/** Thrown when somebody asks for a Topic the manifest does not have. */
export class UnknownTopicError extends Error {
  constructor(id: string) {
    super(`The library has no Topic ${id}.`);
    this.name = "UnknownTopicError";
  }
}

/**
 * A library the owner has settled completely. `open` is the only way to get one, and recording and
 * publishing accept nothing else, so no code can record a text that did not pass the gate (ADR-0009).
 */
export class ApprovedLibrary {
  /** The packs the app has now. */
  readonly published: readonly StudioPack[];
  readonly spotChecks: Library["spotChecks"];

  /** Passes the library through the gate, or throws `RecordingRefusedError` naming every problem. */
  static open(library: Library): ApprovedLibrary {
    const items = libraryItems(library);
    const problems = [
      ...(items.length === 0 ? ["The manifest has no items."] : []),
      ...lostIds(library).map((id) => `${id} left the manifest. Ids are permanent: mark it cut.`),
      ...missingFromNativeList(library).map(
        (id) => `${id} is missing from the native speaker's list. Run content:native.`,
      ),
      ...items.flatMap((item) => itemProblems(item, library)),
    ];
    if (problems.length > 0) throw new RecordingRefusedError(problems);
    return new ApprovedLibrary(library, items);
  }

  topic(id: string): Topic {
    const topic = this.#topics.find((candidate) => candidate.id === id);
    if (topic === undefined) throw new UnknownTopicError(id);
    return topic;
  }

  /**
   * The approved text of a Topic as a pack. A held item stays as Learners have it now, or is left out
   * when it was never published. A cut one is left out. So is a Build-up that lacks a step.
   */
  packOf(topicId: string): StudioPack {
    const topic = this.topic(topicId);
    const cards = new Map(
      this.#items.flatMap((item) => {
        const card = cardFor(item);
        return card === undefined ? [] : [[item.id, { item, card }] as const];
      }),
    );
    const own = topic.items.flatMap(({ id, kind }) => {
      const card = cards.get(id)?.card;
      return card === undefined ? [] : [{ id, kind, card }];
    });
    const ofKind = (wanted: string) =>
      own.filter(({ kind }) => kind === wanted).map(({ card }) => card);
    return parseStudioPack({
      id: topic.id,
      automatedChecksPassed: true,
      spotCheck: null,
      isWhole: true,
      topic: packTopic(
        topic,
        new Set(own.flatMap(({ kind, id }) => (kind === "phrase" ? [id] : []))),
      ),
      phrases: ofKind("phrase"),
      prices: ofKind("price"),
      dishes: ofKind("dish"),
      words: ofKind("word"),
      buildUps: topic.buildUps.filter(({ steps }) =>
        steps.every((step) => cards.has("word" in step ? step.word : step.phrase)),
      ),
    });
  }

  /**
   * What stops a draft from being published: a text that is not the settled one, and an item that is
   * missing, because publishing would take it away from Learners.
   */
  draftProblems(draft: StudioPack): readonly string[] {
    const settled = new Map(cardsOf(this.packOf(draft.id)));
    const drafted = new Map(cardsOf(draft));
    return [
      ...[...drafted].flatMap(([id, card]) => {
        const approved = settled.get(id);
        const isApproved = approved !== undefined && textHash(approved) === textHash(card);
        return isApproved ? [] : [`${id} has a text nobody approved.`];
      }),
      ...[...settled.keys()]
        .filter((id) => !drafted.has(id))
        .map((id) => `${id} is missing from the draft.`),
      ...this.published
        .filter(({ id }) => id === draft.id)
        .flatMap(cardsOf)
        .filter(([id]) => !settled.has(id) && !this.#isCut(id))
        .map(([id]) => `${id} is in the published pack, and the library has it in another Topic.`),
    ];
  }

  /**
   * The pack Learners get once `recorded` joins what is published: its cards replace theirs, and a cut
   * phrase that still waits for its replacement stays.
   */
  packWith(recorded: StudioPack): StudioPack {
    const published = [...this.published, recorded];
    const pack = refreshedPacks({ ...this.#library, published }).find(
      ({ id }) => id === recorded.id,
    );
    if (pack === undefined) throw new UnknownTopicError(recorded.id);
    return pack;
  }

  readonly #library: Library;
  readonly #items: readonly LibraryItem[];
  readonly #topics: readonly Topic[];

  private constructor(library: Library, items: readonly LibraryItem[]) {
    this.#library = library;
    this.published = library.published;
    this.spotChecks = library.spotChecks;
    this.#items = items;
    this.#topics = library.manifest.topics;
  }

  #isCut(id: string): boolean {
    return this.#items.some((item) => item.id === id && item.state === "cut");
  }
}

/** The library as the owner merged it, passed through the gate. Voice and publish read nothing else. */
export async function approvedOnMain(root: string): Promise<ApprovedLibrary> {
  return ApprovedLibrary.open(await readLibrary(await mergedMain(root)));
}

function cardFor({ state, card, hash, published }: LibraryItem): LibraryCard | undefined {
  if (state === "held") return published;
  if (state !== "approved" || card === undefined) return undefined;
  const isUnchanged = published !== undefined && textHash(published) === hash;
  return isUnchanged ? published : card;
}

function itemProblems(item: LibraryItem, { nativeList }: Library): readonly string[] {
  const { id, state, hasChanged, review, native, wasRefused, tones } = item;
  if (!isWanted(item)) return [];
  if (hasChanged) return [`${id} changed after the owner approved it.`];
  if (state === "undecided") return [`${id} is undecided.`];
  const isRequired = nativeList.required[id] !== undefined;
  return [
    ...(review === undefined ? [`${id} was not read by the blind reviewer.`] : []),
    ...(native !== undefined && nativeRefuses(native)
      ? [`${id} was refused by the native speaker.`]
      : []),
    ...(native === undefined && wasRefused
      ? [`${id} is a rewrite of a text the native speaker refused, and is unread.`]
      : []),
    ...(native === undefined && !wasRefused && isRequired
      ? [`${id} must be read by the native speaker, and is unread.`]
      : []),
    ...tones.map(
      ({ word, written, derived }) =>
        `${id}: the native speaker has not confirmed "${word}", written ${written} but spelled ${derived}.`,
    ),
  ];
}

/** Ids somebody already wrote, read, decided or published that the manifest no longer has. */
function lostIds(library: Library): readonly string[] {
  const known = new Set(library.manifest.topics.flatMap(({ items }) => items.map(({ id }) => id)));
  const used = [
    ...library.texts.keys(),
    ...Object.keys(library.reviews),
    ...Object.keys(library.nativeList.required),
    ...library.nativeVerdicts.map(({ id }) => id),
    ...Object.keys(library.decisions),
    ...library.published.flatMap(cardsOf).map(([id]) => id),
  ];
  return [...new Set(used.filter((id) => !known.has(id)))];
}
