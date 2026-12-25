import { z } from "zod";

const text = z.string().min(1);
const count = z.number().int().min(0);

const evidenceSchema = z.strictObject({
  /** How the dictionary says each word, in its own Paiboon spelling. Empty when it lacks the word. */
  words: z.record(text, z.array(text).readonly()),
  /** How often film subtitles hold a line, by its Thai without the particle and spaces. */
  lines: z.record(
    text,
    z.strictObject({
      /** As a whole line, and somewhere inside one. */
      whole: count,
      within: count,
      /** The same words in another order that is said much more often, or null. */
      commonerOrder: text.nullable(),
    }),
  ),
});

/** What sources that are not language models say about the words and lines of the library. */
export type Evidence = z.infer<typeof evidenceSchema>;

export type LineUse = Evidence["lines"][string];

export function parseEvidence(file: string): Evidence {
  return evidenceSchema.parse(JSON.parse(file));
}

const dictionaryEntry = z.object({
  word: z.string(),
  sounds: z
    .array(z.object({ raw_tags: z.array(z.string()).optional(), roman: z.string().optional() }))
    .optional(),
});

/** One line of the Wiktionary file: a word and every Paiboon reading it has. */
export function parseDictionaryLine(line: string): readonly [string, readonly string[]] {
  const { word, sounds = [] } = dictionaryEntry.parse(JSON.parse(line));
  const readings = sounds.flatMap(({ raw_tags: tags = [], roman }) =>
    tags.includes("Paiboon") && roman !== undefined ? [roman.replaceAll(" ", "-")] : [],
  );
  return [word, readings];
}
