import type { BuildMode } from "./build-mode.ts";
import { listOrder } from "./data/list-order.ts";
import { notYetLive } from "./data/not-yet-live.ts";
import { indexOf, type IndexedPack, type Stroke } from "./library-index.ts";
import { isLiveReady } from "./live-ready.ts";
import type { PackEntry, PackLibrary } from "./packs.ts";
import { parseStudioPack } from "./parse/studio-pack.ts";
import type {
  BuildUp,
  CultureNote,
  Dish,
  PhraseAccess,
  PhraseCard,
  PriceItem,
  ReviewStatus,
  StudioPack,
  Voice,
  WordCard,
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

/** What the app knows about a Topic without loading its pack. */
export interface TopicSummary {
  readonly id: string;
  readonly title: string;
  readonly access: PhraseAccess;
  readonly story: string;
  /** Only notes that a native speaker confirmed. */
  readonly cultureNotes: readonly CultureNote[];
  readonly scenes: readonly SceneSummary[];
  /** The phrase that stands for the Topic, with its strokes and no Sound Spelling. */
  readonly bestKnown: BestKnownLine;
}

export interface SceneSummary {
  readonly id: string;
  readonly title: string;
  readonly phrases: readonly PhraseSummary[];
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
}

/** Everything in the pack of one Topic. */
export interface LoadedTopic {
  readonly summary: TopicSummary;
  /** The cards in the order of the Scenes. */
  readonly phrases: readonly TopicPhrase[];
  readonly words: readonly WordCard[];
  readonly buildUps: readonly BuildUp[];
}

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
  /** Every phrase in the order of the Phrases tab, free and locked ones mixed. */
  readonly phrases: readonly PhraseSummary[];
  readonly dishCount: number;
  /** Loads one Topic, or `undefined` when this build has no such Topic. */
  loadTopic(id: string): Promise<LoadedTopic | undefined>;
  /** Loads one Phrase Card, or `undefined` when this build has no such phrase. */
  getPhrase(id: string): Promise<TopicPhrase | undefined>;
  /** The card when its pack is loaded already, so a screen the Learner comes back to is whole at once. */
  peekPhrase(this: void, id: string): TopicPhrase | undefined;
  listPrices(): Promise<readonly PriceItem[]>;
  listDishes(): Promise<readonly Dish[]>;
  /** Loads one dish by its slug. */
  getDish(slug: string): Promise<Dish | undefined>;
}

/**
 * Builds the catalog of one ADR-0009 build mode. Each pack is loaded and validated on the first request
 * for something in it, then kept. A pack that did not load is asked for again by the next call.
 */
export function createContentCatalog(
  mode: BuildMode,
  { index, entries }: PackLibrary,
  waiting: readonly string[] = notYetLive,
): ContentCatalog {
  const admitted = index.filter((pack) => admitsPack(pack, mode, waiting));
  const shows = ({ status }: Reviewed): boolean => mode === "internal" || status !== "placeholder";
  const topics = admitted.flatMap((pack) => summaryOf(pack, shows));
  const phrases = new Map(
    topics.flatMap(({ scenes }) =>
      scenes.flatMap((scene) => scene.phrases.map((phrase) => [phrase.id, phrase] as const)),
    ),
  );
  const steps = new Set([
    ...phrases.keys(),
    ...admitted.flatMap(({ words }) => words.filter(shows).map(({ id }) => id)),
  ]);
  const load = packLoader(entries);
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
          return card === undefined
            ? []
            : [{ ...card, topicId: summary.id, access: summary.access }];
        }),
      ),
      words: pack.words.filter(shows),
      buildUps: pack.buildUps.filter((buildUp) =>
        buildUp.steps.every((step) => steps.has("word" in step ? step.word : step.phrase)),
      ),
    };
  }

  function peekPhrase(id: string): TopicPhrase | undefined {
    const topic = opened.get(phrases.get(id)?.topicId ?? "");
    return topic?.phrases.find((card) => card.id === id);
  }

  async function loadAll<Item extends Reviewed>(
    holds: (pack: IndexedPack) => readonly Reviewed[],
    itemsOf: (pack: StudioPack) => readonly Item[],
  ): Promise<readonly Item[]> {
    const packs = admitted.filter((pack) => holds(pack).some(shows));
    const loaded = await Promise.all(packs.map(({ id }) => load(id)));
    return loaded.flatMap(itemsOf).filter(shows);
  }

  const listDishes = () =>
    loadAll(
      ({ dishes }) => dishes,
      ({ dishes }) => dishes,
    );

  return {
    topics,
    phrases: inListOrder([...phrases.values()]),
    dishCount: admitted.flatMap(({ dishes }) => dishes.filter(shows)).length,
    loadTopic,
    async getPhrase(id) {
      const topicId = phrases.get(id)?.topicId;
      if (topicId !== undefined) await loadTopic(topicId);
      return peekPhrase(id);
    },
    peekPhrase,
    listPrices: () =>
      loadAll(
        ({ prices }) => prices,
        ({ prices }) => prices,
      ),
    listDishes,
    async getDish(slug) {
      return (await listDishes()).find((dish) => dish.slug === slug);
    },
  };
}

/** Wraps already parsed packs as a library with its index, for tests and tools. */
export function libraryFrom(packs: readonly StudioPack[]): PackLibrary {
  return {
    index: indexOf(packs),
    entries: packs.map((pack) => ({ id: pack.id, load: async () => pack })),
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
function summaryOf({ id, topic, phrases }: IndexedPack, shows: ShowsItem): readonly TopicSummary[] {
  if (topic === undefined) return [];
  const { strokes, bestKnown, ...rest } = topic;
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
    .filter((scene) => scene.phrases.length > 0);
  const best = visible.get(bestKnown);
  if (scenes.length === 0 || best === undefined) return [];
  return [{ ...rest, id, scenes, bestKnown: { id: best.id, meaning: best.meaning, strokes } }];
}

/** Phrases the list does not know stand last, in the order of their Topics. */
function inListOrder(phrases: readonly PhraseSummary[]): readonly PhraseSummary[] {
  const place = new Map(listOrder.map((id, index) => [id, index]));
  const placeOf = ({ id }: PhraseSummary) => place.get(id) ?? listOrder.length;
  return phrases.toSorted((one, other) => placeOf(one) - placeOf(other));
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
