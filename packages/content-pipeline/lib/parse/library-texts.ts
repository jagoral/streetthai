import { z } from "zod";

/** The checked answer of each item, by id, as the writer gave it. */
export type LibraryTexts = ReadonlyMap<string, string>;

export function parseLibraryTexts(text: string): LibraryTexts {
  const answers = libraryTextsSchema.parse(JSON.parse(text));
  return new Map(Object.entries(answers).map(([id, answer]) => [id, JSON.stringify(answer)]));
}

export function formatLibraryTexts(texts: LibraryTexts): string {
  const answers = Object.fromEntries(
    [...texts]
      .toSorted(([id], [other]) => (id < other ? -1 : 1))
      .map(([id, answer]) => [id, libraryAnswerSchema.parse(JSON.parse(answer))]),
  );
  return `${JSON.stringify(answers, null, 2)}\n`;
}

const libraryAnswerSchema = z.record(z.string(), z.json());
const libraryTextsSchema = z.record(z.string(), libraryAnswerSchema);
