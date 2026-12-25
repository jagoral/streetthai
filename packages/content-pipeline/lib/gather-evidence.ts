import { particleScript } from "@streetthai/content";
import { libraryItems } from "./library-item.ts";
import type { Library } from "./library.ts";
import { cardLines } from "./map-lines.ts";
import { parseDictionaryLine, type Evidence } from "./parse/evidence.ts";
import { saidWords } from "./said-words.ts";
import { subtitleUse } from "./subtitle-counts.ts";
import { lookups } from "./word-evidence.ts";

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
  const spoken = libraryItems(library).flatMap(({ card }) =>
    card === undefined ? [] : cardLines(card).map(({ line }) => saidWords(line)),
  );
  const words = new Set(spoken.flat().map(({ thai }) => thai));
  const wanted = new Set(spoken.flat().flatMap(lookups));
  const readings = new Map<string, Set<string>>();
  for await (const entry of dictionary) {
    const [word, found] = parseDictionaryLine(entry);
    if (!wanted.has(word) || found.length === 0) continue;
    readings.set(word, new Set([...(readings.get(word) ?? []), ...found]));
  }
  const particles = new Set<string>(Object.values(particleScript));
  const lines = await subtitleUse(
    spoken.map((line) => line.map(({ thai }) => thai).filter((thai) => !particles.has(thai))),
    subtitles,
  );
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
