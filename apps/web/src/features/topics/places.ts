import { currentPhraseId, type PhraseSummary } from "@streetthai/content";
import { useSyncExternalStore } from "react";
import type { SettingStorage } from "../../audio/click-sounds-setting.ts";
import type { MetDaysStore } from "../old-lines/met-days.ts";
import { parsePlaces } from "./places.parse.ts";

/** Where the Learner is in the Topics: the phrases that stood large. */
export interface Places {
  /**
   * The ids of these phrases, each once, in the order they were opened for the first time, or, while
   * they are unheard, for the last time. All of them are
   * done, except those in `unheard`.
   */
  readonly opened: readonly string[];
  /** The same ids, in the order they were opened for the last time. */
  readonly recent: readonly string[];
  /**
   * The ids of the opened phrases that the Learner has neither heard nor left with Next. They are still new.
   * Missing on a device from before it, where every opened phrase stays done.
   */
  readonly unheard?: readonly string[] | undefined;
  /**
   * The ids of the phrases that a Build-up ended in. They count as done, and they alone never begin a
   * Topic.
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
   * Remembers a phrase that stands large, on top of what another tab has kept since. A new one is not done
   * before `meet`.
   */
  open(phrase: OpenedPhrase): void;
  /**
   * Remembers that the Learner has met a phrase that stands large: they heard it, or went on from it with
   * Next or Done. A row that plays in a list does not count.
   */
  meet(phrase: OpenedPhrase): void;
  /** Remembers a phrase that stood whole at the end of its Build-up. */
  build(phrase: OpenedPhrase): void;
  /** Remembers that the Learner began a Topic with this phrase, so that Learn goes on there once it is open. */
  start(phrase: OpenedPhrase): void;
  /** Shows what another part of the app has written into the storage, such as progress from another device. */
  refresh(): void;
  /** Calls `listener` after each change, until the returned function is called. */
  subscribe(listener: () => void): () => void;
}

/** Where the places are kept. The page reads it before the app runs, to hide a Scene that will change. */
export const placesKey = "streetthai.places.v2";

/** A Learner who has not opened a phrase yet. */
export const noPlaces: Places = { opened: [], recent: [] };

/**
 * Keeps the places in the storage that `openStorage` returns, read when they are first asked for. When
 * the browser blocks storage, they last until the app reloads. `metDays` counts the day of each phrase that is met.
 */
export function createPlaceStore(
  openStorage: () => SettingStorage,
  metDays?: Pick<MetDaysStore, "meet">,
): PlaceStore {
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
    open: (phrase) => change((kept) => placesOpened(kept, phrase)),
    meet(phrase) {
      metDays?.meet(phrase.id, isMet(read(), phrase));
      change((kept) => placesAfter(kept, phrase));
    },
    build: ({ id }) =>
      change((kept) => {
        const { built = [] } = kept;
        return built.includes(id) ? kept : { ...kept, built: [...built, id] };
      }),
    start: (phrase) => change((kept) => placesStarted(kept, phrase)),
    refresh: () => change((kept) => kept),
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

/** Makes Learn go on with the Topic of this phrase, from this phrase on. It is not done by that. */
export function learnNext(places: Pick<PlaceStore, "start" | "open">, phrase: OpenedPhrase): void {
  places.start(phrase);
  places.open(phrase);
}

/** Follows the places. The server and the first render in the browser know none. */
export function usePlaces({ read, subscribe }: PlaceStore): Places {
  return useSyncExternalStore(subscribe, read, () => noPlaces);
}

/** The places once the Learner has met `phrase`, or the same object when that changes nothing. */
export function placesAfter(places: Places, phrase: OpenedPhrase): Places {
  const after = placesOpened(places, phrase);
  const isThis = (kept: string) => currentPhraseId(kept) === phrase.id;
  if (after.unheard?.some(isThis) !== true) return after;
  const unheard = after.unheard.filter((kept) => !isThis(kept));
  return { ...after, unheard: unheard.length === 0 ? undefined : unheard };
}

function isMet({ opened, unheard = [] }: Places, { id }: OpenedPhrase): boolean {
  const isThis = (kept: string) => currentPhraseId(kept) === id;
  return opened.some(isThis) && !unheard.some(isThis);
}

/**
 * The places once `phrase` stood large, or the same object when that changes nothing. A new one is unheard, and
 * takes its turn again each time it is opened, so that Start leads Home to its Topic also the second time.
 */
function placesOpened(places: Places, { id }: OpenedPhrase): Places {
  const { opened, recent, unheard = [] } = places;
  const isThis = (kept: string) => currentPhraseId(kept) === id;
  if (recent.at(-1) === id) return places;
  const others = (ids: readonly string[]) => ids.filter((kept) => !isThis(kept));
  const isNew = !opened.some(isThis) || unheard.some(isThis);
  return {
    ...places,
    ...(isNew && { opened: [...others(opened), id], unheard: [...others(unheard), id] }),
    recent: [...others(recent), id],
  };
}

/** The places once Start of a Topic led to `phrase`, or the same object when it did before. */
export function placesStarted(places: Places, { id }: OpenedPhrase): Places {
  const { started = [] } = places;
  if (started.some((kept) => currentPhraseId(kept) === id)) return places;
  return { ...places, started: [...started, id] };
}
