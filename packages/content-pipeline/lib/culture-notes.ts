import type { CultureNote } from "@streetthai/content";
import type { MapCultureNote } from "./data/library-map/types.ts";
import { hashOf } from "./text-hash.ts";

/** Thrown when a note was changed after a native speaker confirmed it, or its hash was copied wrong. */
export class StaleConfirmationError extends Error {
  constructor(note: CultureNote) {
    super(
      `The culture note "${note.title}" is confirmed in other words. Ask a native speaker again and set its textHash to ${cultureNoteHash(note)}, or remove "confirmed".`,
    );
    this.name = "StaleConfirmationError";
  }
}

/** The notes a native speaker confirmed word for word. Nothing else about manners leaves the map. */
export function confirmedNotes(notes: readonly MapCultureNote[]): CultureNote[] {
  return notes.flatMap((note) => {
    if (note.confirmed === undefined) return [];
    if (note.confirmed.textHash !== cultureNoteHash(note)) throw new StaleConfirmationError(note);
    return [{ title: note.title, text: note.text }];
  });
}

/** What a confirmation is tied to. */
export function cultureNoteHash({ title, text }: CultureNote): string {
  return hashOf({ title, text });
}
