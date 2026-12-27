import { parseWish, type Wish } from "./saved-note.parse.ts";

/** What the Learner last wanted for one phrase, by the id under which it is saved. */
export interface SavedNote extends Wish {
  readonly id: string;
}

/** The part of the browser's storage that holds the notes. */
export type NoteStorage = Pick<Storage, "getItem" | "setItem" | "removeItem" | "key" | "length">;

/**
 * Notes of the taps on Save that the database does not hold yet. A note is on the device before the tap ends,
 * so it outlives a close or a crash while the database still loads. Each phrase has one note, with the last
 * wish, so a note that is carried out twice changes nothing. One that the browser refuses to keep lasts until
 * the tab closes. `specs/tla/SavedNotes.tla` is the model.
 */
export interface SavedNotes {
  /** Notes a tap. A phrase that is about to be saved already keeps the time of its first save. */
  keep(note: SavedNote): void;
  /** The notes of these phrases as they are now. A phrase without one has nothing left to do. */
  of(ids: readonly string[]): readonly SavedNote[];
  /** Every note, the oldest save first. One that is not readable is left out. */
  left(): readonly SavedNote[];
  /** Deletes these notes, which are carried out, and leaves those of later taps. */
  drop(notes: readonly SavedNote[]): void;
  /**
   * Leaves the notes of these phrases for the next start. `false`, and nothing changes, when the browser refused
   * to keep one, because that one goes with this tab.
   */
  leave(ids: readonly string[]): boolean;
  /**
   * Takes back the notes of a tap that the database refused, unless a later tap has replaced them. The note of
   * an earlier visit or of another tab that they replaced comes back, because nobody was told that it failed.
   */
  takeBack(ids: readonly string[], tappedAt: string): void;
}

export function createSavedNotes(openStorage: () => NoteStorage): SavedNotes {
  const refused = new Map<string, SavedNote>();
  const ownTaps = new Set<string>();
  const replaced = new Map<string, SavedNote>();

  function stored(id: string): SavedNote | undefined {
    try {
      const wish = parseWish(openStorage().getItem(prefix + id));
      return wish && { id, ...wish };
    } catch {
      return undefined;
    }
  }

  function remove(id: string): void {
    try {
      openStorage().removeItem(prefix + id);
    } catch {
      return;
    }
  }

  function read(id: string): SavedNote | undefined {
    const [here, there] = [refused.get(id), stored(id)];
    if (here === undefined || there === undefined) return here ?? there;
    return here.tappedAt > there.tappedAt ? here : there;
  }

  function after(note: SavedNote): SavedNote {
    const before = read(note.id);
    if (before === undefined || note.savedAt === null) return note;
    const { savedAt, isAfterRemoval } = before;
    return savedAt === null
      ? { ...note, isAfterRemoval: true }
      : { ...note, savedAt, isAfterRemoval };
  }

  function put(note: SavedNote): void {
    const { id, ...wish } = note;
    try {
      openStorage().setItem(prefix + id, JSON.stringify(wish));
      refused.delete(id);
    } catch {
      refused.set(id, note);
      remove(id);
    }
  }

  function forget(id: string, tappedAt: string): void {
    if ((refused.get(id)?.tappedAt ?? later) <= tappedAt) refused.delete(id);
    if ((stored(id)?.tappedAt ?? later) <= tappedAt) remove(id);
  }

  function of(ids: readonly string[]): readonly SavedNote[] {
    return ids.flatMap((id) => read(id) ?? []);
  }

  return {
    keep(note) {
      const before = read(note.id);
      if (before !== undefined && !ownTaps.has(before.tappedAt)) replaced.set(note.id, before);
      ownTaps.add(note.tappedAt);
      put(after(note));
    },
    of,
    left: () =>
      of([...new Set([...refused.keys(), ...storedIds(openStorage)])]).toSorted((one, other) =>
        (one.savedAt ?? "").localeCompare(other.savedAt ?? ""),
      ),
    drop(notes) {
      for (const { id, tappedAt } of notes) {
        forget(id, tappedAt);
        replaced.delete(id);
      }
    },
    leave(ids) {
      if (ids.some((id) => refused.has(id))) return false;
      for (const { tappedAt } of of(ids)) ownTaps.delete(tappedAt);
      return true;
    },
    takeBack(ids, tappedAt) {
      for (const id of ids) {
        if (read(id)?.tappedAt !== tappedAt) continue;
        forget(id, tappedAt);
        const before = replaced.get(id);
        if (before !== undefined) put(before);
        replaced.delete(id);
      }
    },
  };
}

/** Stands in front of the key of each note. */
export const noteKeyPrefix = "streetthai.saved-note.v1:";
const prefix = noteKeyPrefix;

/** Stands after every time. */
const later = "~";

function storedIds(openStorage: () => NoteStorage): readonly string[] {
  try {
    const storage = openStorage();
    const keys = Array.from({ length: storage.length }, (_, index) => storage.key(index) ?? "");
    return keys.filter((key) => key.startsWith(prefix)).map((key) => key.slice(prefix.length));
  } catch {
    return [];
  }
}
