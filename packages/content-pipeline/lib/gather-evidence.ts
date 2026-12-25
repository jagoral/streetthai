import { libraryItems } from "./library-item.ts";
import type { Library } from "./library.ts";
import { cardLines } from "./map-lines.ts";
import { parseDictionaryLine, type Evidence } from "./parse/evidence.ts";
import { saidWords } from "./said-words.ts";
import { subtitleUse } from "./subtitle-counts.ts";
import { countedWords, lookups } from "./word-evidence.ts";

/** The two sources, each read line by line. */
export interface EvidenceSources {
  readonly dictionary: AsyncIterable<string>;
  readonly subtitles: AsyncIterable<string>;
}

/** Looks up every word of the library and counts every line. It keeps nothing else of the sources. */
export async function gatherEvidence(
  library: Library,
  { dictionary, subtitles }: EvidenceSources,
): Promise<Evidence> {
  const said = libraryItems(library).flatMap(({ card }) =>
    card === undefined ? [] : cardLines(card).map(({ line }) => line),
  );
  const spoken = said.flatMap(saidWords);
  const words = new Set(spoken.map(({ thai }) => thai));
  const wanted = new Set(spoken.flatMap(lookups));
  const readings = new Map<string, Set<string>>();
  for await (const entry of dictionary) {
    const [word, found] = parseDictionaryLine(entry);
    if (!wanted.has(word) || found.length === 0) continue;
    readings.set(word, new Set([...(readings.get(word) ?? []), ...found]));
  }
  const lines = await subtitleUse(said.map(countedWords), subtitles);
  return {
    words: Object.fromEntries(
      [...wanted]
        .filter((thai) => words.has(thai) || readings.has(thai))
        .toSorted()
        .map((thai) => [thai, [...(readings.get(thai) ?? [])]]),
    ),
    lines: Object.fromEntries(
      [...lines]
        .filter(([line]) => line !== "")
        .toSorted(([one], [other]) => (one < other ? -1 : 1)),
    ),
  };
}
