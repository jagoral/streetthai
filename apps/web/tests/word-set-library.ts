import {
  createContentCatalog,
  libraryFrom,
  parseStudioPack,
  type ContentCatalog,
  type SpokenLine,
  type StudioPack,
  type Voice,
} from "@streetthai/content";
import fixture from "../../../src/content/fixtures/word-sets.json";
import { buildUpPacks } from "./build-up-library.ts";

/**
 * Four Word Sets with the Topics and phrases they end on, as the checked library had them on 25 December
 * 2026: Numbers is free, and Fruit, Colours and Clock times need the Thailand Pass. Every clip has its own
 * address, so a test can tell which word played. The words of the Sound Spelling intro are there too.
 */
export const wordSetPacks: readonly StudioPack[] = [
  ...fixture.map(parseStudioPack).map((pack) => ({
    ...pack,
    words: pack.words.map((word) => ({
      ...word,
      lines: {
        male: withClip(word.lines.male, word.id, "male"),
        female: withClip(word.lines.female, word.id, "female"),
      },
    })),
  })),
  ...buildUpPacks.filter(({ id }) => id === "sound-spelling-intro"),
];

export const wordSetCatalog = catalogOf(wordSetPacks);

export function catalogOf(packs: readonly StudioPack[]): ContentCatalog {
  return createContentCatalog("internal", libraryFrom(packs));
}

export function clipOf(wordId: string, voice: Voice = "male"): string {
  return `/${wordId}-${voice}.mp3`;
}

function withClip<Line extends SpokenLine>(line: Line, id: string, voice: Voice): Line {
  return line.clip === undefined
    ? line
    : { ...line, clip: { ...line.clip, url: clipOf(id, voice) } };
}

/**
 * The four Word Sets and sixteen more with one word each, which is enough for the names of the Topics and the
 * field "Find a word". The sixteen stand before the free one, and their words have no Thai.
 */
export const manySetsCatalog: ContentCatalog = {
  ...wordSetCatalog,
  wordSets: [
    ...wordSetCatalog.wordSets
      .filter(({ access }) => access === "pass")
      .slice(0, 1)
      .flatMap((set) =>
        Array.from({ length: 16 }, (_, index) => ({
          ...set,
          id: `more-${index}`,
          title: `More ${index}`,
          words: [{ id: `more-word-${index}`, meaning: `filler ${index}` }],
        })),
      ),
    ...wordSetCatalog.wordSets,
  ],
};
