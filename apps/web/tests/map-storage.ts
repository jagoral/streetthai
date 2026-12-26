import type { NoteStorage } from "../src/features/saved/saved-notes.ts";

/** The browser's storage, kept in `local`. */
export function mapStorage(local = new Map<string, string>()): NoteStorage {
  return {
    getItem: (key) => local.get(key) ?? null,
    setItem: (key, value) => void local.set(key, value),
    removeItem: (key) => void local.delete(key),
    key: (index) => [...local.keys()][index] ?? null,
    get length() {
      return local.size;
    },
  };
}
