import type { PhraseSummary } from "@streetthai/content";
import { useSyncExternalStore } from "react";
import type { SettingStorage } from "../../audio/click-sounds-setting.ts";
import { parsePlaces } from "./places.parse.ts";

/** Where the Learner is in the Topics: the phrases that stood large. */
export interface Places {
  /** The ids of these phrases, each once, in the order they were opened for the first time. */
  readonly opened: readonly string[];
  /** The id of the phrase that was opened last, also when that was not the first time. */
  readonly last?: string | undefined;
}

export type OpenedPhrase = Pick<PhraseSummary, "id">;

/**
 * Keeps the Learner's places on this device. Injected from the composition root (`router.tsx`) through
 * the router context key `places`.
 */
export interface PlaceStore {
  read(): Places;
  /** Remembers a phrase that stands large. A row that plays in a list does not count. */
  open(phrase: OpenedPhrase): void;
  /** Calls `listener` after each change, until the returned function is called. */
  subscribe(listener: () => void): () => void;
}

/** Where the places are kept. The page reads it before the app runs, to hide a Scene that will change. */
export const placesKey = "streetthai.places.v2";

/** A Learner who has not opened a phrase yet. */
export const noPlaces: Places = { opened: [] };

/**
 * Keeps the places in the storage that `openStorage` returns, read when they are first asked for. When
 * the browser blocks storage, they last until the app reloads.
 */
export function createPlaceStore(openStorage: () => SettingStorage): PlaceStore {
  const listeners = new Set<() => void>();
  let places: Places | undefined;

  function readKept(): Places {
    try {
      return parsePlaces(openStorage().getItem(placesKey)) ?? noPlaces;
    } catch {
      return noPlaces;
    }
  }

  const read = () => (places ??= readKept());

  return {
    read,
    open(phrase) {
      const before = read();
      const next = placesAfter(before, phrase);
      if (next === before) return;
      places = next;
      try {
        openStorage().setItem(placesKey, JSON.stringify(next));
      } catch {
        places = next;
      }
      for (const listener of listeners) listener();
    },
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
  const { opened, last } = places;
  const isKnown = opened.includes(id);
  if (isKnown && last === id) return places;
  return { opened: isKnown ? opened : [...opened, id], last: id };
}
