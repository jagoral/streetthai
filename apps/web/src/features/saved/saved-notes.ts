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
 * wish, so a note that is carried out twice changes nothing. `specs/tla/SavedNotes.tla` is the model.
 */
export interface SavedNotes {
  /**
   * Keeps one note per wish. When the browser refuses, it keeps none of them, and older notes of the same
   * phrases go, so that they cannot undo what the Learner wants now.
   */
  keep(wishes: readonly SavedNote[]): KeptNotes;
  /** Every note on the device, the oldest save first. One that is not readable is left out. */
  left(): readonly SavedNote[];
  /** Deletes the notes that still say the same. One that a later tap changed stays. */
  drop(notes: readonly SavedNote[]): void;
}

/** The notes of one tap. */
export interface KeptNotes {
  /**
   * What is still to be done for this tap: its notes as they read now, without those that are done already.
   * Without notes it is what the tap asked for.
   */
  due(): readonly SavedNote[];
  /** Deletes the notes of this tap, for a device that refused to save. */
  drop(): void;
}

export function createSavedNotes(openStorage: () => NoteStorage): SavedNotes {
  function read(id: string): SavedNote | undefined {
    const wish = parseWish(openStorage().getItem(prefix + id));
    return wish && { id, ...wish };
  }

  function drop(notes: readonly SavedNote[]): void {
    try {
      for (const note of notes) {
        const now = read(note.id);
        if (now !== undefined && isSame(now, note)) openStorage().removeItem(prefix + note.id);
      }
    } catch {
      return;
    }
  }

  /** A phrase that is about to be saved keeps its place. One that is about to go loses it. */
  function after(wish: SavedNote): SavedNote {
    const before = read(wish.id);
    if (before === undefined || wish.savedAt === null) return wish;
    if (before.savedAt !== null) return before;
    return { ...wish, isAgain: true };
  }

  return {
    keep(wishes) {
      try {
        const notes = wishes.map(after);
        for (const { id, savedAt, isAgain } of notes) {
          openStorage().setItem(prefix + id, JSON.stringify({ savedAt, isAgain }));
        }
        return {
          due: () => notes.flatMap(({ id }) => read(id) ?? []),
          drop: () => drop(notes),
        };
      } catch {
        forget(openStorage, wishes);
        return { due: () => wishes, drop: () => {} };
      }
    },
    left() {
      try {
        const storage = openStorage();
        const keys = Array.from({ length: storage.length }, (_, index) => storage.key(index) ?? "");
        return keys
          .filter((key) => key.startsWith(prefix))
          .flatMap((key) => read(key.slice(prefix.length)) ?? [])
          .toSorted((one, other) => (one.savedAt ?? "").localeCompare(other.savedAt ?? ""));
      } catch {
        return [];
      }
    },
    drop,
  };
}

const prefix = "streetthai.saved-note.v1:";

function isSame(one: SavedNote, other: SavedNote): boolean {
  return one.savedAt === other.savedAt && one.isAgain === other.isAgain;
}

function forget(openStorage: () => NoteStorage, notes: readonly SavedNote[]): void {
  try {
    for (const { id } of notes) openStorage().removeItem(prefix + id);
  } catch {
    return;
  }
}
