import type { GoodToKnow } from "@streetthai/content";
import { isConfirmed } from "./culture-notes.ts";
import type { MapTopic } from "./data/library-map/types.ts";

/** The field of a Topic that holds its confirmed notes "Good to know", or no field when it has none. */
export function goodToKnowOf({ scenes }: Pick<MapTopic, "scenes">): NotesOfTopic {
  const notes = scenes.flatMap(({ phrases }) =>
    phrases.flatMap(({ id, goodToKnow: note }): (readonly [string, GoodToKnow])[] => {
      if (note?.confirmed === undefined || !isConfirmed(note)) return [];
      const confirmedBy = "aiReaders" in note.confirmed ? "ai" : "native";
      return [[id, { title: note.title, text: note.text, confirmedBy }]];
    }),
  );
  return notes.length === 0 ? {} : { goodToKnow: Object.fromEntries(notes) };
}

interface NotesOfTopic {
  readonly goodToKnow?: Record<string, GoodToKnow>;
}
