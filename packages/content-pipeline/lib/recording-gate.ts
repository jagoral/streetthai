import { parseStudioPack, type StudioPack } from "@streetthai/content";
import { aiBlockers } from "./ai-approvals.ts";
import {
  cardsOf,
  humanObjections,
  libraryItems,
  refusedCards,
  type LibraryItem,
} from "./library-item.ts";
import { mergedMain, type LibrarySource } from "./library-source.ts";
import { readLibrary, type Library } from "./library.ts";
import type { LibraryCard } from "./map-lines.ts";
import { nativeList } from "./native-list.ts";
import type { NativeList } from "./parse/library-records.ts";
import type { Topic } from "./parse/manifest.ts";
import { textHash } from "./text-hash.ts";
import { kindInPack, packTopic, packWordSet, refreshedPacks } from "./topic-packs.ts";

/** Thrown when the library itself is broken, or a Topic has nothing to record. Nothing is recorded. */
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

/** An item that is not recorded now, with every reason. It stops no other item. */
export interface HeldItem {
  readonly id: string;
  readonly topicId: string;
  readonly reasons: readonly string[];
}

/**
 * A library in which each text is either approved, by the owner or by AI for testers, or held with its
 * reasons. `open` is the only way to get one, and recording and publishing accept nothing else, so no
 * code can record a text that did not pass the gate (ADR-0009). It says nothing about live builds.
 */
export class ApprovedLibrary {
  /** The packs the app has now. */
  readonly published: readonly StudioPack[];
  /** What is not recorded, and why. An item the owner cut is not here. */
  readonly held: readonly HeldItem[];

  /**
   * Passes the library through the gate. A doubtful item is held. Only a library that lost an item, or
   * has none, throws `RecordingRefusedError`.
   */
  static open(library: Library): ApprovedLibrary {
    const items = libraryItems(library);
    const problems = [
      ...(items.length === 0 ? ["The manifest has no items."] : []),
      ...lostIds(library).map((id) => `${id} left the manifest. Ids are permanent: mark it cut.`),
    ];
    if (problems.length > 0) throw new RecordingRefusedError(problems);
    return new ApprovedLibrary(library, items);
  }

  topic(id: string): Topic {
    const topic = this.#topics.find((candidate) => candidate.id === id);
    if (topic === undefined) throw new UnknownTopicError(id);
    return topic;
  }

  /** Whether the owner or AI approved anything in a Topic. */
  hasApproved(topicId: string): boolean {
    return this.#items.some(
      ({ id, topic, state }) => topic.id === topicId && state !== "cut" && !this.#heldIds.has(id),
    );
  }

  /**
   * The approved text of a Topic as a pack. A held item stays as Learners have it now, or is left out
   * when it was never published. A cut one is left out, and so is a published one whose Thai the native
   * speaker refused. So is a Build-up that lacks a step.
   */
  packOf(topicId: string): StudioPack {
    const topic = this.topic(topicId);
    const cards = new Map(
      this.#items.flatMap((item) => {
        const card = this.#cardFor(item);
        return card === undefined ? [] : [[item.id, { item, card }] as const];
      }),
    );
    const own = topic.items.flatMap((item) => {
      const card = cards.get(item.id)?.card;
      return card === undefined ? [] : [{ id: item.id, kind: kindInPack(item, card), card }];
    });
    const ofKind = (wanted: string) =>
      own.filter(({ kind }) => kind === wanted).map(({ card }) => card);
    return parseStudioPack({
      id: topic.id,
      automatedChecksPassed: true,
      spotCheck: null,
      isWhole: this.#items.every(
        ({ id, topic: { id: itsTopic }, state }) =>
          itsTopic !== topicId || cards.has(id) || state === "held" || state === "cut",
      ),
      topic: packTopic(
        topic,
        new Set(own.flatMap(({ kind, id }) => (kind === "phrase" ? [id] : []))),
        cards,
      ),
      wordSet: packWordSet(topic),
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
   * missing, because publishing would take it away from Learners. In a Topic that is recorded in order an item
   * that Learners do not have yet may be missing.
   */
  draftProblems(draft: StudioPack): readonly string[] {
    const settled = new Map(cardsOf(this.packOf(draft.id)));
    const drafted = new Map(cardsOf(draft));
    const live = new Set(this.published.flatMap(cardsOf).map(([id]) => id));
    const mayWait = (id: string) => this.topic(draft.id).recordsInOrder === true && !live.has(id);
    return [
      ...[...drafted].flatMap(([id, card]) => {
        const approved = settled.get(id);
        const isApproved = approved !== undefined && textHash(approved) === textHash(card);
        return isApproved ? [] : [`${id} has a text nobody approved.`];
      }),
      ...[...settled.keys()]
        .filter((id) => !drafted.has(id) && !mayWait(id))
        .map((id) => `${id} is missing from the draft.`),
      ...this.published
        .filter(({ id }) => id === draft.id)
        .flatMap(cardsOf)
        .filter(([id]) => !settled.has(id) && !this.#hasLeft(id))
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
  readonly #heldIds: ReadonlySet<string>;
  readonly #refused: ReadonlySet<string>;

  private constructor(library: Library, items: readonly LibraryItem[]) {
    this.#library = library;
    this.published = library.published;
    const { required } = nativeList(library);
    this.held = items.flatMap((item) => {
      const reasons = item.state === "cut" ? [] : doubtsAbout(item, required);
      return reasons.length === 0 ? [] : [{ id: item.id, topicId: item.topic.id, reasons }];
    });
    this.#heldIds = new Set(this.held.map(({ id }) => id));
    this.#refused = refusedCards(library);
    this.#items = items;
    this.#topics = library.manifest.topics;
  }

  #cardFor({ id, state, card, hash, published }: LibraryItem): LibraryCard | undefined {
    if (state === "cut") return undefined;
    if (this.#heldIds.has(id)) return this.#refused.has(id) ? undefined : published;
    const isUnchanged = published !== undefined && textHash(published) === hash;
    return isUnchanged ? published : card;
  }

  /** Whether Learners lose a published item on purpose. */
  #hasLeft(id: string): boolean {
    return (
      this.#refused.has(id) || this.#items.some((item) => item.id === id && item.state === "cut")
    );
  }
}

/** The library as it is merged on `main`, passed through the gate. Voice and publish read nothing else. */
export async function approvedOnMain(root: string): Promise<ApprovedLibrary> {
  return (await openMain(root)).library;
}

/** The approved library together with the files of `main` it was read from, fetched once. */
export interface OpenMain {
  readonly library: ApprovedLibrary;
  readonly main: LibrarySource;
}

export async function openMain(root: string): Promise<OpenMain> {
  const main = await mergedMain(root);
  return { main, library: ApprovedLibrary.open(await readLibrary(main)) };
}

/** Why a text is not recorded, or nothing when the owner or AI approved exactly this text. */
function doubtsAbout(item: LibraryItem, required: NativeList["required"]): readonly string[] {
  const { state } = item;
  if (state === "held") return ["The owner holds it."];
  const objections = humanObjections(item);
  if (objections.length > 0) return objections;
  const fromOwner = state === "approved" ? ownerDoubts(item, required) : [];
  if (state === "approved" && fromOwner.length === 0) return [];
  const fromAi = aiDoubts(item);
  return fromAi.length === 0 ? [] : [...fromOwner, ...fromAi];
}

/** What an approval of the owner still lacks. */
function ownerDoubts(
  { id, review, native, wasRefused, tones }: LibraryItem,
  required: NativeList["required"],
): readonly string[] {
  const mustBeRead = wasRefused || required[id] !== undefined;
  return [
    ...(review === undefined ? ["The blind reviewer has not read this text."] : []),
    ...(native === undefined && mustBeRead ? ["The native speaker has not read it."] : []),
    ...tones.map(
      ({ word, written, derived }) =>
        `The native speaker has not confirmed "${word}", written ${written} but spelled ${derived}.`,
    ),
  ];
}

function aiDoubts(item: LibraryItem): readonly string[] {
  if (item.ai === undefined) return ["AI has not approved this text."];
  if (item.ai.verdict === "hold") return item.ai.reasons;
  return aiBlockers(item);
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
    ...Object.keys(library.aiApprovals),
    ...library.published.flatMap(cardsOf).map(([id]) => id),
  ];
  return [...new Set(used.filter((id) => !known.has(id)))];
}
