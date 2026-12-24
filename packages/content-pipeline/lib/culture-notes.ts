import type { CultureNote } from "@streetthai/content";
import type { MapCultureNote } from "./data/library-map/types.ts";
import { hashOf } from "./text-hash.ts";

/** The notes a native speaker confirmed word for word. Nothing else about manners leaves the map. */
export function confirmedNotes(notes: readonly MapCultureNote[]): CultureNote[] {
  return notes
    .filter((note) => note.confirmed?.textHash === cultureNoteHash(note))
    .map(({ title, text }) => ({ title, text }));
}

/** What a confirmation is tied to. */
export function cultureNoteHash({ title, text }: CultureNote): string {
  return hashOf({ title, text });
}
