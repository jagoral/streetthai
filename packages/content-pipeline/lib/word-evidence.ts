import { particleScript } from "@streetthai/content";
import { cardLines, type LibraryCard } from "./map-lines.ts";
import { repeatMark } from "./data/thai-rules.ts";
import { settledReadings } from "./data/settled-readings.ts";
import type { Evidence } from "./parse/evidence.ts";
import { saidWords, type SaidWord } from "./said-words.ts";
import { oneSpelling } from "./subtitle-counts.ts";
import type { ToneLine } from "./tone-check.ts";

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
      if (word.thai === repeatMark || agrees(word, words)) continue;
      const spelling = spellingOf(word.syllables);
      const said = whatItSays(word, words);
      if (words[word.thai] === undefined) {
        serious.add(`Nobody looked "${word.thai}" up yet. Run content:evidence.`);
      } else if (said === undefined) {
        small.add(`No dictionary we have knows "${word.thai}", which we spell ${spelling}.`);
      } else {
        const settled = settledReadings.find(
          (each) => each.word === word.thai && each.soundSpelling === spelling,
        );
        const conflict = `The dictionary says ${said}, and we spell "${word.thai}" ${spelling}`;
        if (settled === undefined) serious.add(`${conflict}.`);
        else small.add(`${conflict}: ${settled.reason}.`);
      }
    }
    const key = countedLine(line);
    const use = lines[key];
    if (key !== "" && use === undefined) {
      serious.add(`Nobody counted "${line.thai}" in the subtitles yet. Run content:evidence.`);
    }
    if (typeof use?.commonerOrder === "string") {
      small.add(
        `Film subtitles have these words far more often in the order "${use.commonerOrder}".`,
      );
    }
  }
  return { serious: [...serious], small: [...small] };
}

/** The words of a line that are counted in the subtitles: all but its particles. */
export function countedWords(line: ToneLine): readonly string[] {
  return saidWords(line)
    .map(({ thai }) => thai)
    .filter((thai) => !particles.has(thai));
}

/** The name of a line in the counts. */
export function countedLine(line: ToneLine): string {
  return oneSpelling(countedWords(line).join(""));
}

const particles: ReadonlySet<string> = new Set(Object.values(particleScript));

/** Every Thai text to look up for a word: itself, and each run of its syllables that may be a word. */
export function lookups({ thai, syllables }: SaidWord): readonly string[] {
  const runs = syllables.flatMap(({ from }, start) =>
    syllables.slice(start).map(({ to }) => thai.slice(from, to)),
  );
  return [...new Set([thai, ...runs])];
}

/**
 * Whether the dictionary spells a word as we do. The parts of a compound count only when it lacks the
 * whole, because a word can be shorter in a compound than alone.
 */
function agrees(word: SaidWord, words: Evidence["words"]): boolean {
  const { thai, syllables } = word;
  const known = words[thai] ?? [];
  if (known.length > 0) return known.some((reading) => isSame(reading, spellingOf(syllables)));
  return (
    partsOf(word, (part, run) =>
      (words[part] ?? []).some((reading) => isSame(reading, spellingOf(run))),
    ) !== undefined
  );
}

/** The readings of a word, or of the parts that make it up, or `undefined` when it knows neither. */
function whatItSays(word: SaidWord, words: Evidence["words"]): string | undefined {
  const isKnown = (part: string): boolean => (words[part] ?? []).length > 0;
  const parts = isKnown(word.thai) ? [word.thai] : partsOf(word, isKnown);
  return parts?.map((part) => `"${part}" as ${(words[part] ?? []).join(" or ")}`).join(" and ");
}

type Syllables = SaidWord["syllables"];

/** The fewest parts that together make up a word and are all accepted. */
function partsOf(
  { thai, syllables }: SaidWord,
  accepts: (part: string, run: Syllables) => boolean,
): readonly string[] | undefined {
  const ways: (readonly string[] | undefined)[] = [[]];
  for (const [index, { to }] of syllables.entries()) {
    for (const [start, { from }] of syllables.slice(0, index + 1).entries()) {
      const before = ways[start];
      const part = thai.slice(from, to);
      if (before === undefined || !accepts(part, syllables.slice(start, index + 1))) continue;
      const best = ways[index + 1];
      if (best === undefined || before.length + 1 < best.length)
        ways[index + 1] = [...before, part];
    }
  }
  return ways[syllables.length];
}

function spellingOf(syllables: Syllables): string {
  return syllables.map(({ soundSpelling }) => soundSpelling).join("-");
}

function isSame(reading: string, spelling: string): boolean {
  return comparable(reading) === comparable(spelling);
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
