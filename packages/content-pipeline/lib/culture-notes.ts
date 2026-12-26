import type { CultureNote } from "@streetthai/content";
import type { AiConfirmedNote, ConfirmedNote, MapCultureNote } from "./data/library-map/types.ts";
import { hashOf } from "./text-hash.ts";

/** Thrown when a note was changed after somebody confirmed it, or its hash was copied wrong. */
export class StaleConfirmationError extends Error {
  constructor(note: CultureNote) {
    super(
      `The culture note "${note.title}" is confirmed in other words. Have it confirmed again and set its textHash to ${cultureNoteHash(note)}, or remove "confirmed".`,
    );
    this.name = "StaleConfirmationError";
  }
}

/** The notes a native speaker confirmed word for word. Nothing else about manners leaves the map. */
export function confirmedNotes(notes: readonly MapCultureNote[]): CultureNote[] {
  return notes.flatMap((note) => {
    if (!isConfirmed(note)) return [];
    return [{ title: note.title, text: note.text }];
  });
}

/** Whether somebody confirmed the note in exactly these words. */
export function isConfirmed(note: Confirmable): boolean {
  if (note.confirmed === undefined) return false;
  if (note.confirmed.textHash !== cultureNoteHash(note)) throw new StaleConfirmationError(note);
  return true;
}

/** What a confirmation is tied to. */
export function cultureNoteHash({ title, text }: CultureNote): string {
  return hashOf({ title, text });
}

interface Confirmable extends CultureNote {
  readonly confirmed?: ConfirmedNote | AiConfirmedNote;
}
