import {
  lineWords,
  matchWords,
  type DayPicture,
  type TalkLine,
  type TalkLines,
  type Voice,
} from "@streetthai/content";
import { startingSmall } from "./letters.ts";
import type { AnswerToChoose, KindOfAnswer, LineId } from "./lines.ts";
import type { ClipLength, TalkLibrary } from "./world.ts";

export interface LibraryOptions {
  /** From `loadTalkLines` of the catalog, for all of `linesToLoad`. */
  readonly lines: TalkLines;
  /** The voice of the Learner. */
  readonly voice: Voice;
  /** The dishes of Food, by their slugs. */
  readonly dishes: readonly Dish[];
  readonly days: readonly Picture<DayPicture>[];
  /** What may play now, by what the Learner can open and by what the phone has without a signal. */
  readonly plays: (line: TalkLine) => boolean;
}

export interface Picture<Id extends string = string> {
  readonly id: Id;
  /** English that fits into a sentence: "You had fried rice." */
  readonly words: string;
}

export interface Dish extends Picture {
  /** Its short orders: `{ line: "order-khao-pad-chicken", name: "Chicken" }`. */
  readonly kinds?: readonly KindOfDish[];
}

export interface KindOfDish {
  readonly line: LineId;
  readonly name: string;
}

export function talkLibrary(options: LibraryOptions): TalkLibrary {
  const { lines, voice, dishes, days, plays } = options;
  return {
    lengthOf(clip) {
      const line = lines.find(clip.line, clip.voice);
      return line === undefined || !plays(line) ? undefined : lengthOf(line);
    },
    isQuestion: (line) => lines.find(line, voice)?.meaning.endsWith("?") === true,
    near(clip) {
      const own = lines.find(clip.line, clip.voice);
      if (own === undefined) return [];
      return lines
        .nearLines(clip.line, clip.voice)
        .filter(plays)
        .map((line) => {
          return { line: line.id, word: wordOnlyIn(line, own) };
        });
    },
    answersIn: (list) =>
      list === "dishes"
        ? dishes.map(dishToChoose)
        : days.map(({ id, words }) => {
            const line = lines.dayAnswers(id, voice).find(plays);
            if (line === undefined) return { id, words };
            const isUsual = line.meaning === lines.find(line.id, voice)?.meaning;
            return { id, words, line: line.id, ...(!isUsual && { means: line.meaning }) };
          }),
  };

  function dishToChoose({ id, words, kinds = [] }: Dish): AnswerToChoose {
    const said = lines.dishAnswers(id, voice).filter(plays);
    const orders = kinds.filter(({ line }) => said.some((one) => one.id === line));
    const bare = said.find((one) => !kinds.some(({ line }) => line === one.id));
    const line = bare ?? said[0];
    const all: readonly KindOfAnswer[] = [
      ...orders.map((kind) => ({
        id: kind.line,
        name: kind.name,
        words: `${words} with ${kind.name.toLowerCase()}`,
        line: kind.line,
      })),
      ...(bare === undefined ? [] : [{ id, name: `Just ${words}`, words, line: bare.id }]),
    ];
    return {
      id,
      words,
      ...(line !== undefined && { line: line.id }),
      ...(all.length > 1 && { kinds: all }),
    };
  }
}

function wordOnlyIn(line: TalkLine, other: TalkLine): string {
  const words = lineWords(line.spoken);
  const same = matchWords(lineWords(other.spoken), words);
  const differing = words.filter((_, index) => same[index] === undefined);
  const [only, ...more] = differing.flatMap(({ meaning }) => meaning ?? []);
  const whole = startingSmall(line.meaning);
  const isInIt = only !== undefined && whole.toLowerCase().includes(only.toLowerCase());
  return isInIt && more.length === 0 ? only : whole;
}

function lengthOf({ spoken }: TalkLine): ClipLength {
  const syllables = spoken.syllables.length;
  const seconds = spoken.clip.timing?.length ?? syllables * 0.45;
  return { ms: Math.round(seconds * 1000), syllables };
}
