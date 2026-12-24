import type { SavedPhrase } from "@streetthai/db";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { Clock } from "../../billing/clock.ts";
import type { PhraseListItem } from "../phrases/phrase-rows.ts";
import type { FirstSave } from "./first-save.ts";
import type { PhraseListName } from "./list-search.ts";
import { savedRows, type SavedRow } from "./saved-rows.ts";
import { withPhrases, type SavedStore, type SavedView } from "./saved-store.ts";

/** How long a line about a save stands, unless a tap or another phrase ends it. */
export const SAVE_MESSAGE_MS = 4_000;

/** What the Save button of one phrase shows and does. */
export interface PhraseSave {
  readonly isSaved: boolean;
  /** Whether the Learner has tapped it here. Until then its state shows without motion. */
  readonly moves: boolean;
  /** One line about the last tap, or `undefined`. */
  readonly message: string | undefined;
  toggle(): void;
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
  const [visit, setVisit] = useState<Visit>({ phraseId });
  const tap = useRef(0);
  if (visit.phraseId !== phraseId) setVisit({ phraseId });
  const here: Visit = visit.phraseId === phraseId ? visit : { phraseId };
  const { removed = noPhrases, moves = false, message } = here;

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
      if (isShown) setVisit((now) => ({ ...now, message: undefined }));
    });
    return () => {
      isShown = false;
    };
  }, [clock, message]);

  useEffect(
    () => () => {
      tap.current += 1;
    },
    [phraseId],
  );

  function say(words: string, id: string, at: number) {
    if (tap.current !== at) return;
    setVisit((now) => (now.phraseId === id ? { ...now, message: words } : now));
  }

  async function keep(id: string) {
    tap.current += 1;
    const at = tap.current;
    setVisit({ phraseId: id, removed, moves: true });
    if (!firstSave.isTold()) onFirstSave?.();
    try {
      if (removed.length > 0) {
        await store.restore(removed);
        return;
      }
      await store.save(id);
      if (tap.current !== at || !firstSave.take()) return;
      say("Saved on this device", id, at);
    } catch {
      say("Couldn't save. Try again.", id, at);
    }
  }

  async function drop({ id, stored }: SavedRow) {
    tap.current += 1;
    const at = tap.current;
    setVisit({ phraseId: id, removed: stored, moves: true });
    try {
      await store.remove(stored);
    } catch {
      say("Couldn't remove. Try again.", id, at);
    }
  }

  return {
    list,
    rows: isLoaded ? rows : undefined,
    walk,
    isInWalk: walk.some(({ id }) => id === phraseId),
    save: {
      isSaved: row !== undefined,
      moves,
      message,
      toggle() {
        if (row !== undefined) void drop(row);
        else if (phraseId !== undefined) void keep(phraseId);
      },
    },
  };
}

/** What the app remembers while one phrase is open. */
interface Visit {
  readonly phraseId: string | undefined;
  /** What was stored for the phrase before the Learner removed it here. */
  readonly removed?: readonly SavedPhrase[];
  readonly moves?: boolean;
  readonly message?: string | undefined;
}

function useSavedView(store: SavedStore): SavedView {
  const subscribe = useCallback((onChange: () => void) => store.subscribe(onChange), [store]);
  const read = useCallback(() => store.read(), [store]);
  useEffect(() => void store.load(), [store]);
  return useSyncExternalStore(subscribe, read, nothingSaved);
}

const noPhrases: readonly SavedPhrase[] = [];
const serverView: SavedView = { isLoaded: false, phrases: noPhrases };

function nothingSaved(): SavedView {
  return serverView;
}

const SavedContext = createContext<SavedHere | undefined>(undefined);

class MissingSavedProviderError extends Error {
  constructor() {
    super("useSavedHere needs a SavedProvider above it.");
    this.name = "MissingSavedProviderError";
  }
}
