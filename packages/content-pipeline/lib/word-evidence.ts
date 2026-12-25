import { cardLines, type LibraryCard } from "./map-lines.ts";
import { settledReadings } from "./data/settled-readings.ts";
import type { Evidence } from "./parse/evidence.ts";
import { saidWords, type SaidWord } from "./said-words.ts";
import { lineKey } from "./subtitle-counts.ts";

/** What sources that are not language models hold against a card. */
export interface EvidenceDoubts {
  /** Doubts that can be wrong Thai or Sound Spelling. */
  readonly serious: readonly string[];
  readonly small: readonly string[];
}

/** Compares every word of a card with the dictionary, and the order of its words with the subtitles. */
export function evidenceDoubts(card: LibraryCard, { words, lines }: Evidence): EvidenceDoubts {
  const serious = new Set<string>();
  const small = new Set<string>();
  for (const { line } of cardLines(card)) {
    for (const word of saidWords(line)) {
      if (word.thai === repeatMark) continue;
      const spelling = word.syllables.map(({ soundSpelling }) => soundSpelling).join("-");
      const readings = words[word.thai];
      if (readings === undefined) {
        serious.add(`Nobody looked "${word.thai}" up yet. Run content:evidence.`);
      } else if (!isConfirmed(word, words)) {
        if (readings.length === 0) {
          small.add(`No dictionary we have knows "${word.thai}", which we spell ${spelling}.`);
          continue;
        }
        const said = `The dictionary says "${word.thai}" as ${readings.join(" or ")}, and we spell it ${spelling}`;
        const settled = settledReadings.find(
          (each) => each.word === word.thai && each.soundSpelling === spelling,
        );
        if (settled === undefined) serious.add(`${said}.`);
        else small.add(`${said}: ${settled.reason}.`);
      }
    }
    const commoner = lines[lineKey(line.thai)]?.commonerOrder;
    if (typeof commoner === "string") {
      small.add(`Film subtitles have these words far more often in the order "${commoner}".`);
    }
  }
  return { serious: [...serious], small: [...small] };
}

/** Every Thai text to look up for a word: itself, and each run of its syllables that may be a word. */
export function lookups({ thai, syllables }: SaidWord): readonly string[] {
  const runs = syllables.flatMap(({ from }, start) =>
    syllables.slice(start).map(({ to }) => thai.slice(from, to)),
  );
  return [...new Set([thai, ...runs])];
}

/** Whether the dictionary spells a word as we do, as one word or as the words it is made of. */
function isConfirmed({ thai, syllables }: SaidWord, words: Evidence["words"]): boolean {
  const reaches = new Set([0]);
  for (const [start, { from }] of syllables.entries()) {
    if (!reaches.has(start)) continue;
    for (const [length, { to }] of syllables.slice(start).entries()) {
      const run = syllables.slice(start, start + length + 1);
      const spelling = comparable(run.map(({ soundSpelling }) => soundSpelling).join("-"));
      const readings = words[thai.slice(from, to)] ?? [];
      if (readings.some((reading) => comparable(reading) === spelling)) {
        reaches.add(start + length + 1);
      }
    }
  }
  return reaches.has(syllables.length);
}

/**
 * The two spellings differ in how they write a diphthong, and we end a syllable in t where the
 * dictionary keeps the s of a loanword, which Thais say as t.
 */
function comparable(spelling: string): string {
  return spelling
    .normalize("NFD")
    .replaceAll(/([iuʉ])(\p{M}?)\1a/gu, "$1$2a")
    .replaceAll(/s(?=-|$)/gu, "t");
}

const repeatMark = "ๆ";
