import { currentPhraseId, type PhraseSummary } from "@streetthai/content";
import { useSyncExternalStore } from "react";
import type { SettingStorage } from "../../audio/click-sounds-setting.ts";
import { parsePlaces } from "./places.parse.ts";

/** Where the Learner is in the Topics: the phrases that stood large. */
export interface Places {
  /** The ids of these phrases, each once, in the order they were opened for the first time. */
  readonly opened: readonly string[];
  /** The same ids, in the order they were opened for the last time. */
  readonly recent: readonly string[];
  /**
   * The ids of the phrases that a Build-up ended in. They count as opened where the app says what is done and
   * for Start of a Topic. They alone never move the place on Home.
   */
  readonly built?: readonly string[] | undefined;
  /** The ids of the phrases that Start of a Topic led to, each once. Missing on a device from before it. */
  readonly started?: readonly string[] | undefined;
}

export type OpenedPhrase = Pick<PhraseSummary, "id">;

/**
 * Keeps the Learner's places on this device. Injected from the composition root (`router.tsx`) through
 * the router context key `places`.
 */
export interface PlaceStore {
  read(): Places;
  /**
   * Remembers a phrase that stands large, on top of what another tab has kept since. A row that plays in a
   * list does not count.
   */
  open(phrase: OpenedPhrase): void;
  /** Remembers a phrase that stood whole at the end of its Build-up. */
  build(phrase: OpenedPhrase): void;
  /** Remembers that Start of a Topic leads to this phrase, so that Home goes on there once it is open. */
  start(phrase: OpenedPhrase): void;
  /** Calls `listener` after each change, until the returned function is called. */
  subscribe(listener: () => void): () => void;
}

/** Where the places are kept. The page reads it before the app runs, to hide a Scene that will change. */
export const placesKey = "streetthai.places.v2";

/** A Learner who has not opened a phrase yet. */
export const noPlaces: Places = { opened: [], recent: [] };

/**
 * Keeps the places in the storage that `openStorage` returns, read when they are first asked for. When
 * the browser blocks storage, they last until the app reloads.
 */
export function createPlaceStore(openStorage: () => SettingStorage): PlaceStore {
  const listeners = new Set<() => void>();
  let places: Places | undefined;
  let text: string | null | undefined;
  let isFull = false;

  /** What the storage holds: the same object while nothing else has written there. */
  function readKept(): Places | undefined {
    try {
      const now = openStorage().getItem(placesKey);
      if (now === text) return places;
      text = now;
      return parsePlaces(now);
    } catch {
      return undefined;
    }
  }

  const read = () => (places ??= readKept() ?? noPlaces);

  function change(after: (kept: Places) => Places) {
    const before = read();
    const kept = (isFull ? undefined : readKept()) ?? before;
    const next = after(kept);
    if (next === before) return;
    places = next;
    if (next !== kept) {
      try {
        const written = JSON.stringify(next);
        openStorage().setItem(placesKey, written);
        text = written;
      } catch {
        isFull = true;
      }
    }
    for (const listener of listeners) listener();
  }

  return {
    read,
    open: (phrase) => change((kept) => placesAfter(kept, phrase)),
    build: ({ id }) =>
      change((kept) => {
        const { built = [] } = kept;
        return built.includes(id) ? kept : { ...kept, built: [...built, id] };
      }),
    start: (phrase) => change((kept) => placesStarted(kept, phrase)),
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

/** Follows the places. The server and the first render in the browser know none. */
export function usePlaces({ read, subscribe }: PlaceStore): Places {
  return useSyncExternalStore(subscribe, read, () => noPlaces);
}

/** The places once `phrase` was opened, or the same object when that changes nothing. */
export function placesAfter(places: Places, { id }: OpenedPhrase): Places {
  const { opened, recent } = places;
  const isThis = (kept: string) => currentPhraseId(kept) === id;
  if (recent.at(-1) === id) return places;
  return {
    ...places,
    opened: opened.some(isThis) ? opened : [...opened, id],
    recent: [...recent.filter((kept) => !isThis(kept)), id],
  };
}

/** The places once Start of a Topic led to `phrase`, or the same object when it did before. */
export function placesStarted(places: Places, { id }: OpenedPhrase): Places {
  const { started = [] } = places;
  if (started.some((kept) => currentPhraseId(kept) === id)) return places;
  return { ...places, started: [...started, id] };
}
