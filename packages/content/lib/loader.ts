import type { BuildMode } from "./build-mode.ts";
import { currentPhraseId } from "./current-phrase-id.ts";
import { conversationTopic, helloTopic } from "./data/first-conversation.ts";
import { notYetLive } from "./data/not-yet-live.ts";
import { soundIntroPack, soundIntroScreens } from "./data/sound-intro.ts";
import { wordGroups } from "./data/word-groups.ts";
import { retiredPhrases } from "./data/retired-phrases.ts";
import { firstConversationFrom, type FirstConversation } from "./first-conversation.ts";
import {
  indexOf,
  stepId,
  type IndexedPack,
  type SpecialLetter,
  type Stroke,
} from "./library-index.ts";
import { isLiveReady } from "./live-ready.ts";
import type { OrderChange } from "./order-lines.ts";
import type { VerbUse } from "./verb-lines.ts";
import type { PackEntry, PackLibrary } from "./packs.ts";
import { parseStudioPack } from "./parse/studio-pack.ts";
import type {
  BuildUp,
  CultureNote,
  Dish,
  GoodToKnow,
  PhraseAccess,
  PhraseCard,
  PriceItem,
  ReviewStatus,
  StudioPack,
  Voice,
  WordCard,
  WordLine,
} from "./schema.ts";

/** What the app knows about a phrase without loading its pack. */
export interface PhraseSummary {
  readonly id: string;
  readonly meaning: string;
  readonly topicId: string;
  readonly access: PhraseAccess;
  /** The tone of its first syllable, which draws the phrase as one stroke. */
  readonly tones: Readonly<Record<Voice, Stroke["tone"]>>;
  /** How many Reply Variants the card has. */
  readonly replies: number;
  /** When to say a reaction. */
  readonly cue?: string;
}

/** What the app knows about a dish of Food without loading its pack. Every dish is free. */
export type DishSummary = Pick<Dish, "slug" | "name" | "kind" | "description">;

/** What the app knows about a Topic without loading its pack. */
export interface TopicSummary {
  readonly id: string;
  readonly title: string;
  readonly access: PhraseAccess;
  readonly story: string;
  /** What the Learner can say once the Topic is finished. Missing until somebody has checked it. */
  readonly canSay?: string | undefined;
  /** Only notes that a native speaker confirmed. */
  readonly cultureNotes: readonly CultureNote[];
  readonly scenes: readonly SceneSummary[];
  /** The phrase that stands for the Topic, with its strokes and no Sound Spelling. */
  readonly bestKnown: BestKnownLine;
  /** Whether a line of the Topic is Preview Audio. */
  readonly hasPreviewAudio: boolean;
}

export interface SceneSummary {
  readonly id: string;
  readonly title: string;
  readonly phrases: readonly PhraseSummary[];
  /** The Build-ups that end on one of its phrases. */
  readonly buildUps: readonly BuildUpSummary[];
}

/** What the app knows about a Build-up without loading its steps. */
export interface BuildUpSummary {
  /** The name in its address, such as `can`. */
  readonly id: string;
  /** What its first step means, such as "can". */
  readonly meaning: string;
  readonly topicId: string;
  readonly access: PhraseAccess;
  /** The Phrase Card it ends on. */
  readonly phrase: PhraseSummary;
  /** The tone of the first new word of each step. There are as many as steps. */
  readonly tones: Readonly<Record<Voice, readonly Stroke["tone"][]>>;
}

/** What the app knows about a word of a Word Set without loading its pack. */
export interface WordSummary {
  readonly id: string;
  readonly meaning: string;
}

/** What the app knows about a Word Set without loading its pack. */
export interface WordSetSummary {
  readonly id: string;
  readonly title: string;
  readonly note?: string;
  /** The Topic of its phrase, which also decides its access. */
  readonly topicId: string;
  readonly access: PhraseAccess;
  /** The Phrase Card it ends on. */
  readonly phrase: PhraseSummary;
  /** Its words with both clips, in the order they are said. There is at least one. */
  readonly words: readonly WordSummary[];
  /** The id of the word that the phrase says as it is. */
  readonly saidWordId?: string;
  /** Whether a word is Preview Audio. */
  readonly hasPreviewAudio: boolean;
  /** The letters of its Sound Spelling that English does not have. */
  readonly specialLetters: readonly SpecialLetter[];
}

/** One line of a Build-up. */
export interface StepCard {
  readonly id: string;
  readonly meaning: string;
  readonly lines: Readonly<Record<Voice, WordLine>>;
}

/** A Build-up with every line it says. */
export interface LoadedBuildUp {
  readonly summary: BuildUpSummary;
  readonly steps: readonly StepCard[];
  /** The Phrase Card that the last step is. */
  readonly card: TopicPhrase;
}

export interface BestKnownLine {
  readonly id: string;
  readonly meaning: string;
  readonly strokes: Readonly<Record<Voice, readonly Stroke[]>>;
}

/** A Phrase Card as the app uses it, with what its Topic decides. */
export interface TopicPhrase extends PhraseCard {
  readonly topicId: string;
  readonly access: PhraseAccess;
  /** The note beside the phrase, when it has one that this build may show. */
  readonly goodToKnow?: GoodToKnow;
}

/** Everything in the pack of one Topic. */
export interface LoadedTopic {
  readonly summary: TopicSummary;
  /** The cards in the order of the Scenes. */
  readonly phrases: readonly TopicPhrase[];
  readonly words: readonly WordCard[];
  readonly buildUps: readonly BuildUp[];
}

/** The words of the four screens of the Sound Spelling intro, in the order they are said. */
export type SoundIntro = readonly (readonly WordCard[])[];

/**
 * The content this build shows. Summaries of the whole library are there at once; cards load with the
 * pack that holds them. A screen reads `topics` and `phrases` from the route context while it renders.
 * A route loader returns only the cards of its page, such as `(await loadTopic(id))?.phrases`: what it
 * returns is written into the page's HTML, and the summaries of the library in every page would make the
 * app grow with its square. The page of a Topic that needs the Thailand Pass has no cards in its loader,
 * because it shows a locked Topic from its summary, and loads them once the Learner has access.
 */
export interface ContentCatalog {
  /** Every Topic in the order of the library map. */
  readonly topics: readonly TopicSummary[];
  /** Every phrase in the order of the Topics and their Scenes. */
  readonly phrases: readonly PhraseSummary[];
  /** Every Word Set with sound, in the order of `wordGroups`. */
  readonly wordSets: readonly WordSetSummary[];
  /** Every dish of Food. */
  readonly dishes: readonly DishSummary[];
  readonly priceCount: number;
  /** Whether this build has every word of the Sound Spelling intro, each with both clips. */
  readonly hasSoundIntro: boolean;
  /** Whether this build has every line that the first conversation needs, each with both clips. */
  readonly hasFirstConversation: boolean;
  /**
   * The longer or more polite version of a simple phrase. Nothing when it has none, or when this build does
   * not show it.
   */
  fullerVersion(this: void, id: string): PhraseSummary | undefined;
  /** Loads one Topic, or `undefined` when this build has no such Topic. */
  loadTopic(id: string): Promise<LoadedTopic | undefined>;
  /** The Topic when its pack is loaded already. */
  peekTopic(this: void, id: string): LoadedTopic | undefined;
  /** Loads the words that a Word Set shows, or `undefined` when this build has no such set. */
  loadWordSet(id: string): Promise<readonly WordCard[] | undefined>;
  /** The id a phrase has today, so that an old link leads to the phrase that replaced it. */
  currentId(id: string): string;
  /** Loads one Phrase Card, or `undefined` when this build has no such phrase. */
  getPhrase(id: string): Promise<TopicPhrase | undefined>;
  /** The card when its pack is loaded already, so a screen the Learner comes back to is whole at once. */
  peekPhrase(this: void, id: string): TopicPhrase | undefined;
  /** Loads the Build-up at an address, or `undefined` when this build cannot show all of it. */
  getBuildUp(id: string): Promise<LoadedBuildUp | undefined>;
  /** Loads the words of each screen of the Sound Spelling intro, or `undefined` while one is missing. */
  getSoundIntro(): Promise<SoundIntro | undefined>;
  /** Loads the first conversation, or `undefined` while a line that it needs is missing. */
  getFirstConversation(): Promise<FirstConversation | undefined>;
  listPrices(): Promise<readonly PriceItem[]>;
  listDishes(): Promise<readonly Dish[]>;
  /** Loads one dish by its slug. */
  getDish(slug: string): Promise<Dish | undefined>;
  /** What a Learner can ask for after the order of a dish, only with sound. Often nothing. */
  getOrderChanges(this: void, slug: string): Promise<readonly OrderChange[]>;
  /** How people use a verb of a Word Set, by its word card: up to three lines, only with sound. Often nothing. */
  getVerbUses(this: void, wordId: string): Promise<readonly VerbUse[]>;
}

/**
 * Builds the catalog of one ADR-0009 build mode. Each pack is loaded and validated on the first request
 * for something in it, then kept. A pack that did not load is asked for again by the next call.
 */
export function createContentCatalog(
  mode: BuildMode,
  { index, entries, loadOrderLines, loadVerbLines }: PackLibrary,
  waiting: readonly string[] = notYetLive,
  retired: ReadonlyMap<string, string> = retiredPhrases,
): ContentCatalog {
  const admitted = index.filter((pack) => admitsPack(pack, mode, waiting));
  const shows = ({ status }: Reviewed): boolean => mode === "internal" || status !== "placeholder";
  const sayable = new Set(
    admitted.flatMap(({ words, phrases: said }) =>
      [...words, ...said].filter(shows).map(({ id }) => id),
    ),
  );
  const topics = admitted.flatMap((pack) => summaryOf(pack, shows, sayable));
  const phrases = new Map(
    topics.flatMap(({ scenes }) =>
      scenes.flatMap((scene) => scene.phrases.map((phrase) => [phrase.id, phrase] as const)),
    ),
  );
  const fullerIds = new Map(
    admitted.flatMap(({ topic }) =>
      Object.entries(topic?.fullerVersions ?? {}).map(([fuller, simple]) => [simple, fuller]),
    ),
  );
  const wordSets = admitted
    .flatMap((pack) => wordSetOf(pack, shows, phrases))
    .map((set) => ({ set, place: placeOf(set) }))
    .toSorted((one, other) => one.place - other.place)
    .map(({ set }) => set);
  const load = packLoader(entries);
  const introWords = admitted.find(({ id }) => id === soundIntroPack)?.words.filter(shows) ?? [];
  const hasSoundIntro = soundIntroScreens
    .flat()
    .every((id) => introWords.some((word) => word.id === id && word.isVoiced));
  const hasFirstConversation =
    admitted.some(({ holdsFirstConversation }) => holdsFirstConversation === true) &&
    admitted.some(({ id }) => id === helloTopic);
  const opened = new Map<string, LoadedTopic>();

  async function loadTopic(id: string): Promise<LoadedTopic | undefined> {
    const summary = topics.find((topic) => topic.id === id);
    if (summary === undefined) return undefined;
    const pack = await load(id);
    const topic = opened.get(id) ?? topicOf(summary, pack);
    opened.set(id, topic);
    return topic;
  }

  function topicOf(summary: TopicSummary, pack: StudioPack): LoadedTopic {
    const cards = new Map(pack.phrases.map((card) => [card.id, card]));
    return {
      summary,
      phrases: summary.scenes.flatMap((scene) =>
        scene.phrases.flatMap((phrase) => {
          const card = cards.get(phrase.id);
          if (card === undefined) return [];
          const note = pack.topic?.goodToKnow?.[phrase.id];
          const isShown =
            note !== undefined && (mode === "internal" || note.confirmedBy === "native");
          return [
            {
              ...card,
              topicId: summary.id,
              access: summary.access,
              ...(isShown ? { goodToKnow: note } : {}),
            },
          ];
        }),
      ),
      words: pack.words.filter(shows),
      buildUps: pack.buildUps.filter((buildUp) =>
        buildUp.steps.every((step) => sayable.has(stepId(step))),
      ),
    };
  }

  function peekPhrase(id: string): TopicPhrase | undefined {
    const topic = opened.get(phrases.get(id)?.topicId ?? "");
    return topic?.phrases.find((card) => card.id === id);
  }

  async function getBuildUp(id: string): Promise<LoadedBuildUp | undefined> {
    const summary = topics
      .flatMap(({ scenes }) => scenes.flatMap(({ buildUps }) => buildUps))
      .find((buildUp) => buildUp.id === id);
    const steps = admitted
      .flatMap(({ buildUps }) => buildUps)
      .find((buildUp) => addressOf(buildUp.id) === id)?.steps;
    if (summary === undefined || steps === undefined) return undefined;
    const ids = steps.map(stepId);
    const holders = admitted.filter(({ words, phrases: said }) =>
      [...words, ...said].some((card) => ids.includes(card.id)),
    );
    const packs = await Promise.all(holders.map((pack) => load(pack.id)));
    const cards = packs.flatMap(({ words, phrases: said }): StepCard[] => [...words, ...said]);
    const card = await getPhrase(summary.phrase.id);
    if (card === undefined) return undefined;
    return {
      summary,
      card,
      steps: ids.flatMap((step) => {
        const found = cards.find((candidate) => candidate.id === step);
        return found === undefined
          ? []
          : [{ id: found.id, meaning: found.meaning, lines: found.lines }];
      }),
    };
  }

  async function getPhrase(id: string): Promise<TopicPhrase | undefined> {
    const topicId = phrases.get(id)?.topicId;
    if (topicId !== undefined) await loadTopic(topicId);
    return peekPhrase(id);
  }

  async function loadAll<Item extends Reviewed>(
    holds: (pack: IndexedPack) => readonly Reviewed[],
    itemsOf: (pack: StudioPack) => readonly Item[],
  ): Promise<readonly Item[]> {
    const packs = admitted.filter((pack) => holds(pack).some(shows));
    const loaded = await Promise.all(packs.map(({ id }) => load(id)));
    return loaded.flatMap(itemsOf).filter(shows);
  }

  async function loadWordSet(id: string): Promise<readonly WordCard[] | undefined> {
    const set = wordSets.find((candidate) => candidate.id === id);
    if (set === undefined) return undefined;
    const { words } = await load(id);
    const shown = new Set(set.words.map((word) => word.id));
    return words.filter((word) => shown.has(word.id));
  }

  async function getSoundIntro(): Promise<SoundIntro | undefined> {
    if (!hasSoundIntro) return undefined;
    const { words } = await load(soundIntroPack);
    return soundIntroScreens.map((screen) =>
      screen.flatMap((id) => words.filter((word) => word.id === id)),
    );
  }

  async function getFirstConversation(): Promise<FirstConversation | undefined> {
    if (!hasFirstConversation) return undefined;
    const packs = await Promise.all([load(helloTopic), load(conversationTopic)]);
    return firstConversationFrom({
      phrases: packs.flatMap(({ phrases: said }) => said),
      words: packs.flatMap(({ words }) => words),
    });
  }

  let dishChanges: Promise<(slug: string) => readonly OrderChange[]> | undefined;

  async function loadDishChanges() {
    const [{ orderChangesOf }, lines] = await Promise.all([
      import("./order-lines.ts"),
      loadOrderLines(),
    ]);
    return orderChangesOf(
      lines,
      (line) => shows(line) && admitted.some(({ id }) => id === line.packId),
    );
  }

  /** Loads the lines once, so that the arrow keys go from dish to dish without a wait. */
  async function getOrderChanges(slug: string): Promise<readonly OrderChange[]> {
    dishChanges ??= loadDishChanges().catch((error: unknown) => {
      dishChanges = undefined;
      throw error;
    });
    return (await dishChanges)(slug);
  }

  let usesOfVerbs: Promise<(wordId: string) => readonly VerbUse[]> | undefined;

  async function loadVerbUses() {
    const [{ verbUsesOf }, lines] = await Promise.all([import("./verb-lines.ts"), loadVerbLines()]);
    return verbUsesOf(
      lines,
      (line) => shows(line) && admitted.some(({ id }) => id === line.packId),
    );
  }

  async function getVerbUses(wordId: string): Promise<readonly VerbUse[]> {
    usesOfVerbs ??= loadVerbUses().catch((error: unknown) => {
      usesOfVerbs = undefined;
      throw error;
    });
    return (await usesOfVerbs)(wordId);
  }

  const listDishes = () =>
    loadAll(
      ({ dishes }) => dishes,
      ({ dishes }) => dishes,
    );

  return {
    topics,
    phrases: [...phrases.values()],
    wordSets,
    dishes: admitted.flatMap((pack) =>
      pack.dishes
        .filter(shows)
        .map(({ slug, name, kind, description }) => ({ slug, name, kind, description })),
    ),
    priceCount: admitted.flatMap(({ prices }) => prices.filter(shows)).length,
    fullerVersion: (id) => phrases.get(fullerIds.get(id) ?? ""),
    loadTopic,
    peekTopic: (id) => opened.get(id),
    loadWordSet,
    currentId: (id) => currentPhraseId(id, retired),
    getPhrase,
    peekPhrase,
    getBuildUp,
    hasSoundIntro,
    getSoundIntro,
    hasFirstConversation,
    getFirstConversation,
    listPrices: () =>
      loadAll(
        ({ prices }) => prices,
        ({ prices }) => prices,
      ),
    listDishes,
    async getDish(slug) {
      return (await listDishes()).find((dish) => dish.slug === slug);
    },
    getOrderChanges,
    getVerbUses,
  };
}

/** Wraps already parsed packs as a library with its index, for tests and tools. */
export function libraryFrom(packs: readonly StudioPack[]): PackLibrary {
  return {
    index: indexOf(packs),
    entries: packs.map((pack) => ({ id: pack.id, load: async () => pack })),
    async loadOrderLines() {
      const { orderLinesOf } = await import("./order-lines.ts");
      return orderLinesOf(packs);
    },
    async loadVerbLines() {
      const { verbLinesOf } = await import("./verb-lines.ts");
      return verbLinesOf(packs);
    },
  };
}

interface Reviewed {
  readonly status: ReviewStatus;
}

/** Thrown when the index names a pack that the app does not have. */
class UnknownPackError extends Error {
  constructor(id: string) {
    super(`The index has the pack ${id}, and packs.ts has no entry for it.`);
    this.name = "UnknownPackError";
  }
}

function packLoader(entries: readonly PackEntry[]): (id: string) => Promise<StudioPack> {
  const cache = new Map<string, Promise<StudioPack>>();
  return (id) => {
    const existing = cache.get(id);
    if (existing !== undefined) return existing;
    const entry = entries.find((candidate) => candidate.id === id);
    if (entry === undefined) return Promise.reject(new UnknownPackError(id));
    const loading = entry.load().then(parseStudioPack);
    cache.set(id, loading);
    loading.catch(() => cache.delete(id));
    return loading;
  };
}

type ShowsItem = (item: Reviewed) => boolean;

/** The Topic of a pack without the phrases this build hides, or nothing when none is left. */
function summaryOf(
  { id, topic, phrases, buildUps }: IndexedPack,
  shows: ShowsItem,
  sayable: ReadonlySet<string>,
): readonly TopicSummary[] {
  if (topic === undefined) return [];
  const { strokes, bestKnown, fullerVersions: _fullerVersions, ...rest } = topic;
  const visible = new Map(phrases.filter(shows).map((phrase) => [phrase.id, phrase]));
  const scenes = topic.scenes
    .map((scene) => ({
      ...scene,
      phrases: scene.phrases.flatMap((phraseId) => {
        const phrase = visible.get(phraseId);
        if (phrase === undefined) return [];
        const { status: _status, cue, ...known } = phrase;
        return [
          {
            ...known,
            topicId: id,
            access: topic.access,
            ...(cue === undefined ? {} : { cue }),
          },
        ];
      }),
    }))
    .filter((scene) => scene.phrases.length > 0)
    .map((scene) => ({
      ...scene,
      buildUps: buildUps
        .filter(({ steps }) => steps.every((step) => sayable.has(stepId(step))))
        .flatMap(({ id: buildUpId, meaning, steps, tones }) => {
          const end = steps.at(-1);
          const phrase = scene.phrases.find((one) => end && one.id === stepId(end));
          if (phrase === undefined) return [];
          const { topicId, access } = phrase;
          return [{ id: addressOf(buildUpId), meaning, topicId, access, phrase, tones }];
        }),
    }));
  const best = visible.get(bestKnown);
  if (scenes.length === 0 || best === undefined) return [];
  return [{ ...rest, id, scenes, bestKnown: { id: best.id, meaning: best.meaning, strokes } }];
}

/** The Word Set of a pack without words that lack sound, or nothing while its phrase is not there. */
/** The place of a set in the list, and the end for one that no group has. */
function placeOf({ id }: WordSetSummary): number {
  const place = wordGroups.flatMap(({ setIds }) => setIds).indexOf(id);
  return place < 0 ? Number.MAX_SAFE_INTEGER : place;
}

function wordSetOf(
  { id, wordSet, words }: IndexedPack,
  shows: ShowsItem,
  phrases: ReadonlyMap<string, PhraseSummary>,
): readonly WordSetSummary[] {
  if (wordSet === undefined) return [];
  const phrase = phrases.get(wordSet.endsOn);
  const voiced = words
    .filter((word) => word.isVoiced && shows(word))
    .map((word) => ({ id: word.id, meaning: word.meaning }));
  const saidWord = voiced.find((word) => word.id === wordSet.saidWordId);
  if (phrase === undefined || voiced.length === 0) return [];
  const { title, note, hasPreviewAudio, specialLetters } = wordSet;
  return [
    {
      id,
      title,
      ...(note === undefined ? {} : { note }),
      topicId: phrase.topicId,
      access: phrase.access,
      phrase,
      words: voiced,
      ...(saidWord === undefined ? {} : { saidWordId: saidWord.id }),
      hasPreviewAudio,
      specialLetters,
    },
  ];
}

function admitsPack(pack: IndexedPack, mode: BuildMode, waiting: readonly string[]): boolean {
  switch (mode) {
    case "internal":
      return true;
    case "user-testing":
      return pack.automatedChecksPassed;
    case "live":
      return isLiveReady(pack, waiting);
  }
}

/** The library names a Build-up `build-up-can`, and its address says `can`. */
function addressOf(id: string): string {
  return id.replace(/^build-up-/, "");
}
