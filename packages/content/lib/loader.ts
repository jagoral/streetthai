import type { BuildMode } from "./build-mode.ts";
import { notYetLive } from "./data/not-yet-live.ts";
import { isLiveReady } from "./live-ready.ts";
import { committedPackEntries, type PackEntry } from "./packs.ts";
import { parseStudioPack } from "./parse/studio-pack.ts";
import { listOrder } from "./data/list-order.ts";
import type {
  Dish,
  PackTopic,
  PhraseAccess,
  PhraseCard,
  PriceItem,
  ReviewStatus,
  SpotCheck,
  StudioPack,
} from "./schema.ts";

/** Item counts visible inside an admitted Studio Pack. */
export interface PackCounts {
  readonly phrases: number;
  readonly prices: number;
  readonly dishes: number;
}

/** Metadata for one admitted Studio Pack without exposing filtered-out items. */
export interface PackSummary {
  readonly id: string;
  readonly automatedChecksPassed: boolean;
  readonly spotCheck: SpotCheck | null;
  readonly counts: PackCounts;
}

/** A Phrase Card as the app uses it, with what its Topic decides. */
export interface TopicPhrase extends PhraseCard {
  readonly topicId: string;
  readonly access: PhraseAccess;
}

/**
 * Async, pack-scoped content contract consumed by routes and builds. Swapping bundled JSON packs
 * for lazy chunks, RxDB or R2 stays behind this interface.
 */
export interface ContentCatalog {
  /** Lists every admitted Studio Pack and its visible item counts. */
  listPacks(): Promise<readonly PackSummary[]>;
  /** Loads one admitted Studio Pack by id with its visible items, or `undefined` if not admitted. */
  loadPack(packId: string): Promise<StudioPack | undefined>;
  /** Lists admitted Phrase Cards of all admitted packs, or of one `packId`, in the order of the list. */
  listPhrases(packId?: string): Promise<readonly TopicPhrase[]>;
  /** Finds one admitted Phrase Card by id. */
  getPhrase(id: string): Promise<TopicPhrase | undefined>;
  /** Lists admitted price items across all admitted packs, or within one `packId`. */
  listPrices(packId?: string): Promise<readonly PriceItem[]>;
  /** Lists admitted dishes across all admitted packs, or within one `packId`. */
  listDishes(packId?: string): Promise<readonly Dish[]>;
  /** Finds one admitted dish by slug. */
  getDish(slug: string): Promise<Dish | undefined>;
}

/**
 * Builds an async, pack-scoped catalog governed by ADR-0009 build modes. Each Studio Pack is
 * loaded and validated lazily on first request, then cached for the life of the catalog. A pack that
 * did not load is asked for again by the next call.
 */
export function createContentCatalog(
  mode: BuildMode,
  entries: readonly PackEntry[] = committedPackEntries,
  waiting: readonly string[] = notYetLive,
): ContentCatalog {
  const cache = new Map<string, Promise<StudioPack>>();

  function loadEntry(entry: PackEntry): Promise<StudioPack> {
    const existing = cache.get(entry.id);
    if (existing !== undefined) return existing;
    const loading = entry.load().then(parseStudioPack);
    cache.set(entry.id, loading);
    loading.catch(() => cache.delete(entry.id));
    return loading;
  }

  async function admittedPack(entry: PackEntry): Promise<StudioPack | undefined> {
    const pack = await loadEntry(entry);
    if (!admitsPack(pack, mode, waiting)) return undefined;
    const visible = <T extends Reviewed>(item: T): boolean => admitsStatus(mode, item.status);
    const phrases = pack.phrases.filter(visible);
    const words = pack.words.filter(visible);
    const known = new Set([...phrases, ...words].map(({ id }) => id));
    const { topic: _topic, ...rest } = pack;
    const topic = pack.topic && visibleTopic(pack.topic, phrases);
    return {
      ...rest,
      ...(topic === undefined ? {} : { topic }),
      phrases,
      prices: pack.prices.filter(visible),
      dishes: pack.dishes.filter(visible),
      words,
      buildUps: pack.buildUps.filter(({ steps }) =>
        steps.every((step) => known.has("word" in step ? step.word : step.phrase)),
      ),
    };
  }

  async function admittedPacks(packId?: string): Promise<readonly StudioPack[]> {
    const targets = packId === undefined ? entries : entries.filter((entry) => entry.id === packId);
    const loaded = await Promise.all(targets.map(admittedPack));
    return loaded.filter((pack): pack is StudioPack => pack !== undefined);
  }

  return {
    async listPacks() {
      const packs = await admittedPacks();
      return packs.map((pack) => ({
        id: pack.id,
        automatedChecksPassed: pack.automatedChecksPassed,
        spotCheck: pack.spotCheck,
        counts: {
          phrases: pack.phrases.length,
          prices: pack.prices.length,
          dishes: pack.dishes.length,
        },
      }));
    },
    async loadPack(packId) {
      const [pack] = await admittedPacks(packId);
      return pack;
    },
    async listPhrases(packId) {
      const packs = await admittedPacks(packId);
      return inListOrder(packs.flatMap(stampedPhrases));
    },
    async getPhrase(id) {
      for (const entry of entries) {
        const pack = await admittedPack(entry);
        const found = pack && stampedPhrases(pack).find((card) => card.id === id);
        if (found !== undefined) return found;
      }
      return undefined;
    },
    async listPrices(packId) {
      const packs = await admittedPacks(packId);
      return packs.flatMap((pack) => pack.prices);
    },
    async listDishes(packId) {
      const packs = await admittedPacks(packId);
      return packs.flatMap((pack) => pack.dishes);
    },
    async getDish(slug) {
      for (const entry of entries) {
        const pack = await admittedPack(entry);
        const found = pack?.dishes.find((dish) => dish.slug === slug);
        if (found !== undefined) return found;
      }
      return undefined;
    },
  };
}

/** Wraps already-parsed packs as lazy `PackEntry` loaders (useful for tests and tools). */
export function packEntriesFrom(packs: readonly StudioPack[]): readonly PackEntry[] {
  return packs.map((pack) => ({
    id: pack.id,
    async load() {
      return pack;
    },
  }));
}

/** The phrases of a pack in Scene order, each with the access and the id of its Topic. */
function stampedPhrases({ id, topic, phrases }: StudioPack): readonly TopicPhrase[] {
  if (topic === undefined) return [];
  const cards = new Map(phrases.map((card) => [card.id, card]));
  return topic.scenes
    .flatMap((scene) => scene.phrases)
    .flatMap((phraseId) => {
      const card = cards.get(phraseId);
      return card === undefined ? [] : [{ ...card, topicId: id, access: topic.access }];
    });
}

/** A Topic without the phrases a build hides, or `undefined` when none is left. */
function visibleTopic(
  topic: PackTopic,
  phrases: readonly Pick<PhraseCard, "id">[],
): PackTopic | undefined {
  const visible = new Set(phrases.map(({ id }) => id));
  const scenes = topic.scenes
    .map((scene) => ({ ...scene, phrases: scene.phrases.filter((id) => visible.has(id)) }))
    .filter((scene) => scene.phrases.length > 0);
  const [first] = scenes.flatMap((scene) => scene.phrases);
  if (first === undefined) return undefined;
  return { ...topic, scenes, bestKnown: visible.has(topic.bestKnown) ? topic.bestKnown : first };
}

/** Phrases the list does not know stand last, in the order of their Topics. */
function inListOrder(phrases: readonly TopicPhrase[]): readonly TopicPhrase[] {
  const place = new Map(listOrder.map((id, index) => [id, index]));
  const placeOf = ({ id }: TopicPhrase) => place.get(id) ?? listOrder.length;
  return phrases.toSorted((one, other) => placeOf(one) - placeOf(other));
}

interface Reviewed {
  readonly status: ReviewStatus;
}

function admitsPack(pack: StudioPack, mode: BuildMode, waiting: readonly string[]): boolean {
  switch (mode) {
    case "internal":
      return true;
    case "user-testing":
      return pack.automatedChecksPassed;
    case "live":
      return isLiveReady(pack, waiting);
  }
}

function admitsStatus(mode: BuildMode, status: ReviewStatus): boolean {
  return mode === "internal" || status !== "placeholder";
}
