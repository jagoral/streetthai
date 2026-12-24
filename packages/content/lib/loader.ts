import { committedPackEntries, type PackEntry } from "./packs.ts";
import { parseStudioPack } from "./parse/studio-pack.ts";
import type { Dish, PhraseCard, PriceItem, ReviewStatus, SpotCheck, StudioPack } from "./schema.ts";

export const buildModes = ["internal", "user-testing", "live"] as const;

export type BuildMode = (typeof buildModes)[number];

/** Thrown when a configured content build mode is not one of the ADR-0009 build modes. */
export class InvalidBuildModeError extends Error {
  readonly value: string;

  constructor(value: string) {
    super(`Invalid content build mode "${value}". Expected one of: ${buildModes.join(", ")}.`);
    this.name = "InvalidBuildModeError";
    this.value = value;
  }
}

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

/**
 * Async, pack-scoped content contract consumed by routes and builds. Swapping bundled JSON packs
 * for lazy chunks, RxDB or R2 stays behind this interface.
 */
export interface ContentCatalog {
  /** Lists every admitted Studio Pack and its visible item counts. */
  listPacks(): Promise<readonly PackSummary[]>;
  /** Loads one admitted Studio Pack by id with its visible items, or `undefined` if not admitted. */
  loadPack(packId: string): Promise<StudioPack | undefined>;
  /** Lists admitted Phrase Cards across all admitted packs, or within one `packId`. */
  listPhrases(packId?: string): Promise<readonly PhraseCard[]>;
  /** Finds one admitted Phrase Card by id. */
  getPhrase(id: string): Promise<PhraseCard | undefined>;
  /** Lists admitted price items across all admitted packs, or within one `packId`. */
  listPrices(packId?: string): Promise<readonly PriceItem[]>;
  /** Lists admitted dishes across all admitted packs, or within one `packId`. */
  listDishes(packId?: string): Promise<readonly Dish[]>;
  /** Finds one admitted dish by slug. */
  getDish(slug: string): Promise<Dish | undefined>;
}

/**
 * Parses an optional build-mode string (e.g. from `VITE_CONTENT_BUILD_MODE`), defaulting to
 * `fallback` when unset or blank and throwing `InvalidBuildModeError` on an unknown mode.
 */
export function parseBuildMode(
  raw: string | undefined,
  fallback: BuildMode = "internal",
): BuildMode {
  const trimmed = raw?.trim();
  if (trimmed === undefined || trimmed === "") return fallback;
  const matched = buildModes.find((candidate) => candidate === trimmed);
  if (matched === undefined) throw new InvalidBuildModeError(trimmed);
  return matched;
}

/**
 * Builds an async, pack-scoped catalog governed by ADR-0009 build modes. Each Studio Pack is
 * loaded and validated lazily on first request, then cached for the life of the catalog.
 */
export function createContentCatalog(
  mode: BuildMode,
  entries: readonly PackEntry[] = committedPackEntries,
): ContentCatalog {
  const cache = new Map<string, Promise<StudioPack>>();

  function loadEntry(entry: PackEntry): Promise<StudioPack> {
    const existing = cache.get(entry.id);
    if (existing !== undefined) return existing;
    const loading = entry.load().then(parseStudioPack);
    cache.set(entry.id, loading);
    return loading;
  }

  async function admittedPack(entry: PackEntry): Promise<StudioPack | undefined> {
    const pack = await loadEntry(entry);
    if (!admitsPack(mode, pack)) return undefined;
    const visible = <T extends Reviewed>(item: T): boolean => admitsStatus(mode, item.status);
    const phrases = pack.phrases.filter(visible);
    const words = pack.words.filter(visible);
    const known = new Set([...phrases, ...words].map(({ id }) => id));
    return {
      ...pack,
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
      return packs.flatMap((pack) => pack.phrases);
    },
    async getPhrase(id) {
      for (const entry of entries) {
        const pack = await admittedPack(entry);
        const found = pack?.phrases.find((card) => card.id === id);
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

interface Reviewed {
  readonly status: ReviewStatus;
}

function admitsPack(mode: BuildMode, pack: StudioPack): boolean {
  switch (mode) {
    case "internal":
      return true;
    case "user-testing":
      return pack.automatedChecksPassed;
    case "live":
      return pack.automatedChecksPassed && pack.spotCheck?.passed === true;
  }
}

function admitsStatus(mode: BuildMode, status: ReviewStatus): boolean {
  return mode === "internal" || status !== "placeholder";
}
