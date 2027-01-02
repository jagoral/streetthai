import {
  lineWords,
  politeWords,
  type LineWord,
  type Voice,
  type WordLine,
} from "@streetthai/content";
import type { TalkLines } from "@streetthai/content";
import { withQuietPart } from "../../audio/quiet-part.ts";
import { lineOfWords } from "../daily-talk/line-part.ts";
import { otherSoup, taughtLines, type Soup, type TaughtLine } from "./visit-run.ts";

/** A line with the English that it has in the first visit. */
export interface VisitLine {
  readonly line: WordLine;
  readonly meaning: string;
}

/** Every line that somebody hears or says in the first visit. */
export interface VisitLines {
  /** What a soup is called, by a woman or a man and without a polite word. */
  readonly soup: (soup: Soup, voice: Voice) => VisitLine;
  /** What the Learner says, in the voice of their polite word. */
  readonly own: (line: TaughtLine, voice: Voice) => VisitLine;
  /** "Hello!" without a polite word, for the question which one is theirs. */
  readonly helloAlone: VisitLine;
  readonly isItSpicy: VisitLine;
  /** The first line is Ploy's hello, and the second one her question. */
  readonly ploySays: readonly [VisitLine, VisitLine];
  readonly ployHasEaten: VisitLine;
  readonly ployGives: readonly [VisitLine, VisitLine];
  readonly womanKnows: readonly [VisitLine, VisitLine];
  /** The one word of a line, such as *mâak*. */
  readonly word: (from: VisitLine, place: number) => LineWord | undefined;
}

/** What `loadTalkLines` has to bring for the first visit. */
export const idsOfVisit: readonly string[] = [
  ...taughtLines,
  "word-spicy",
  "eaten-already",
  "word-banana",
  "yes-please#2",
  "so-full#2",
];

export function visitLines(lines: TalkLines): VisitLines {
  const find = (id: string, voice: Voice, means?: string): VisitLine => {
    const found = lines.find(id, voice);
    if (found === undefined) throw new LineMissingError(id);
    return { line: found.spoken, meaning: means ?? found.meaning };
  };
  const hers = (id: string, means?: string) => find(id, "female", means);
  const soup = (which: Soup, voice: Voice): VisitLine =>
    which === "spicy"
      ? find("word-spicy", voice, soupWords.spicy)
      : { ...withoutPoliteWord(find("not-spicy", voice), voice), meaning: soupWords.mild };
  return {
    soup,
    own: (line, voice) => find(line, voice, ownMeanings[line]),
    helloAlone: withoutPoliteWord(hers("hello"), "female"),
    isItSpicy: hers("is-this-one-spicy"),
    ploySays: [hers("hello"), hers("im-good#2")],
    ployHasEaten: hers("eaten-already"),
    ployGives: [hers("word-banana", "A banana."), hers("yes-please#2")],
    womanKnows: [hers("word-banana", "A banana!"), hers("so-full#2")],
    word: ({ line }, place) => lineWords(line)[place],
  };
}

/** The addresses of every recording of the evening after the tap on this soup, and the next ones needed first. */
export function clipsOfVisit(lines: VisitLines, soup: Soup | null, voice: Voice | undefined) {
  const soups: readonly Soup[] = soup === null ? ["spicy", "mild"] : [soup, otherSoup(soup)];
  const voices: readonly Voice[] = voice === undefined ? ["female", "male"] : [voice];
  const all = [
    ...soups.map((one) => lines.soup(one, "female")),
    ...soups.map((one) => lines.soup(one, "male")),
    lines.isItSpicy,
    lines.helloAlone,
    ...lines.ploySays,
    ...voices.flatMap((one) => taughtLines.map((line) => lines.own(line, one))),
    lines.ployHasEaten,
    ...lines.ployGives,
    ...lines.womanKnows,
  ];
  return [...new Set(all.flatMap(({ line }) => line.clip?.url ?? []))];
}

/** Two lines in one breath, for the button that measures how long the Learner speaks. */
export function inOneBreath(said: readonly VisitLine[]): WordLine | undefined {
  const [first, ...more] = said.map(({ line }) => line);
  if (first === undefined) return undefined;
  const all = [first, ...more];
  const length = all.reduce((sum, { clip }) => sum + (clip?.timing?.length ?? 0), 0);
  const { clip } = first;
  return {
    ...first,
    syllables: all.flatMap(({ syllables }) => [...syllables]),
    ...(clip?.timing && { clip: { ...clip, timing: { ...clip.timing, length } } }),
  };
}

/** One word of a line as a line of its own. */
export function wordAlone({ line }: VisitLine, word: LineWord): WordLine {
  return lineOfWords(line, [word]);
}

export const soupWords = { spicy: "Spicy", mild: "Not spicy" } as const satisfies Record<
  Soup,
  string
>;

const ownMeanings: Partial<Record<TaughtLine, string>> = {
  "not-spicy": "No, not spicy.",
  delicious: "Yes, very good!",
};

/** The voice stops before the polite word, and the clip stays as long as it is. */
function withoutPoliteWord({ line, meaning }: VisitLine, voice: Voice): VisitLine {
  const { clip, particle: _, ...rest } = line;
  const last = line.syllables.length - 1;
  const { thai } = politeWords[voice];
  const starts = clip?.timing?.starts[last];
  return {
    meaning,
    line: {
      ...rest,
      thai: line.thai.endsWith(thai) ? line.thai.slice(0, -thai.length) : line.thai,
      syllables: line.syllables.slice(0, last),
      ...(clip?.timing !== undefined &&
        starts !== undefined && {
          clip: {
            ...clip,
            url: withQuietPart(clip.url, { from: starts, to: clip.timing.length }),
            timing: {
              ...clip.timing,
              starts: clip.timing.starts.slice(0, last),
              ends: clip.timing.ends.slice(0, last),
            },
          },
        }),
    },
  };
}

class LineMissingError extends Error {
  constructor(id: string) {
    super(`The first visit needs the line ${id}, and the library does not have it`);
    this.name = "LineMissingError";
  }
}
