import { savedWords, type SavedPlace } from "./saved-words.ts";
import type { SavedPhrase } from "@streetthai/db";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { Clock } from "../../billing/clock.ts";
import { whenShown } from "../../lib/when-shown.ts";
import type { PhraseListItem } from "../phrases/phrase-rows.ts";
import type { FirstSave } from "./first-save.ts";
import type { PhraseListName } from "./list-search.ts";
import { savedRows, type SavedRow } from "./saved-rows.ts";
import { newVisit } from "./saved-visit.ts";
import {
  nothingLoaded,
  withPhrases,
  type SavedStore,
  type SavedView,
  type TellRefusal,
} from "./saved-store.ts";

/** How long a line about a save stands, unless a tap or another phrase ends it. */
export const SAVE_MESSAGE_MS = 4_000;

const notSaved = "Couldn't save. Try again.";
const notRemoved = "Couldn't remove. Try again.";

/** What the Save button of one phrase shows and does. */
export interface PhraseSave {
  readonly isSaved: boolean;
  /** Whether the Learner has tapped it here. Until then its state shows without motion. */
  readonly moves: boolean;
  /** One line about the last tap, or `undefined`. */
  readonly message: string | undefined;
  toggle(): void;
  /**
   * Saves the phrase. One that is saved already stays as it is. A tap from before the app ran asks for this, because the
   * button looked then as if nothing were saved.
   */
  keep(): void;
}

/** Saved around one open phrase. */
export interface SavedHere {
  /** The list that the phrase was opened from, or `undefined` for Phrases. */
  readonly list: PhraseListName | undefined;
  /** The rows of Saved, or `undefined` while the device's saves are not loaded. */
  readonly rows: readonly SavedRow[] | undefined;
  /**
   * The rows that Back, swipes and arrow keys walk. A phrase that was removed while it is open keeps its
   * place in them until another one opens.
   */
  readonly walk: readonly SavedRow[];
  readonly save: PhraseSave;
  /** Where the saves live. */
  readonly place?: SavedPlace | undefined;
  /** Whether the open phrase is in Saved, or was until the Learner removed it here. */
  readonly isInWalk: boolean;
}

export interface SavedProviderProps {
  store: SavedStore;
  firstSave: FirstSave;
  clock: Clock;
  items: readonly PhraseListItem[];
  /** The list that the phrase was opened from, or `undefined` for Phrases. */
  list: PhraseListName | undefined;
  /** The phrase that is open. */
  phraseId: string | undefined;
  /** Hears a tap on Save while nothing has been saved on this device yet. */
  onFirstSave?: () => void;
  children: ReactNode;
}

/** What a screen needs to save the phrase that stands on it. */
export type Saving = Pick<SavedProviderProps, "store" | "firstSave" | "onFirstSave">;

/** Owns what a visit to one phrase remembers: a removal that can be undone, and the line about it. */
export function SavedProvider({ children, ...options }: SavedProviderProps) {
  return <SavedContext value={useSaved(options)}>{children}</SavedContext>;
}

export function useSavedHere(): SavedHere {
  const saved = useContext(SavedContext);
  if (saved === undefined) throw new MissingSavedProviderError();
  return saved;
}

/** The rows of Saved, or `undefined` while the device's saves are not loaded. */
export function useSavedRows(
  store: SavedStore,
  items: readonly PhraseListItem[],
): readonly SavedRow[] | undefined {
  const { isLoaded, phrases } = useSavedView(store);
  return useMemo(
    () => (isLoaded ? savedRows(phrases, items) : undefined),
    [isLoaded, phrases, items],
  );
}

function useSaved({
  store,
  firstSave,
  clock,
  items,
  list,
  phraseId,
  onFirstSave,
}: Omit<SavedProviderProps, "children">): SavedHere {
  const { phrases, isLoaded } = useSavedView(store);
  const { visit } = store;
  const { read, subscribe } = visit;
  const last = useSyncExternalStore(subscribe, read, read);
  const { removed, tap, message } = last.phraseId === phraseId ? last : newVisit(phraseId);

  useLayoutEffect(() => visit.enter(), [visit]);
  useLayoutEffect(() => {
    if (visit.read().phraseId !== phraseId) visit.set(newVisit(phraseId));
  }, [visit, phraseId]);

  const rows = useMemo(() => savedRows(phrases, items), [phrases, items]);
  const walk = useMemo(
    () => savedRows(withPhrases(phrases, removed), items),
    [phrases, removed, items],
  );
  const row = rows.find(({ id }) => id === phraseId);

  useEffect(() => {
    if (message === undefined) return;
    let isShown = true;
    void clock.sleep(SAVE_MESSAGE_MS).then(() => {
      if (isShown) visit.set({ ...visit.read(), message: undefined });
    });
    return () => {
      isShown = false;
    };
  }, [clock, visit, message]);

  function begin(id: string, before: readonly SavedPhrase[]): symbol {
    const next = Symbol(id);
    visit.set({ phraseId: id, removed: before, tap: next, message: undefined });
    return next;
  }

  function say(words: string) {
    visit.set({ ...visit.read(), message: words });
  }

  /** Tells only while the tap is the last one here, and is done once the words were on the screen. */
  function tellIn(own: symbol, words: string): TellRefusal {
    const isLast = () => visit.read().tap === own;
    return async () => {
      await whenShown();
      if (!isLast()) return false;
      say(words);
      await whenShown();
      return isLast();
    };
  }

  async function keep(id: string) {
    const own = begin(id, removed);
    if (!firstSave.isTold()) onFirstSave?.();
    void firstSave.askToKeep();
    try {
      const isThere = await (removed.length > 0
        ? store.restore(removed, tellIn(own, notSaved))
        : store.save(id, tellIn(own, notSaved)));
      if (isThere && visit.read().tap === own && firstSave.take()) say(savedWords[store.place()]);
    } catch {
      if (visit.read().tap === own) say(notSaved);
    }
  }

  async function drop({ id, stored }: SavedRow) {
    const own = begin(id, stored);
    try {
      const isGone = await store.remove(stored, tellIn(own, notRemoved));
      if (isGone && visit.read().tap === own) say("Removed from Saved");
    } catch {
      if (visit.read().tap === own) say(notRemoved);
    }
  }

  return {
    list,
    rows: isLoaded ? rows : undefined,
    walk,
    isInWalk: walk.some(({ id }) => id === phraseId),
    place: store.place(),
    save: {
      isSaved: row !== undefined,
      moves: tap !== undefined,
      message,
      toggle() {
        if (row !== undefined) void drop(row);
        else if (phraseId !== undefined) void keep(phraseId);
      },
      keep() {
        if (row === undefined && phraseId !== undefined) void keep(phraseId);
      },
    },
  };
}

/** Follows the store, and asks the device for its saves. */
export function useSavedView(store: SavedStore): SavedView {
  const subscribe = useCallback((onChange: () => void) => store.subscribe(onChange), [store]);
  const read = useCallback(() => store.read(), [store]);
  useEffect(() => void store.load(), [store]);
  return useSyncExternalStore(subscribe, read, readOnServer);
}

function readOnServer(): SavedView {
  return nothingLoaded;
}

const SavedContext = createContext<SavedHere | undefined>(undefined);

class MissingSavedProviderError extends Error {
  constructor() {
    super("useSavedHere needs a SavedProvider above it.");
    this.name = "MissingSavedProviderError";
  }
}
