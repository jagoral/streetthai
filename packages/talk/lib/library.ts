import {
  lineWords,
  matchWords,
  type DayPicture,
  type TalkLine,
  type TalkLines,
  type Voice,
} from "@streetthai/content";
import { startingSmall } from "./letters.ts";
import type { AnswerList, AnswerToChoose, Clip, KindOfAnswer, LineId, NearLine } from "./lines.ts";
import { clipKey } from "./visit.ts";
import type { ClipLength, TalkLibrary } from "./world.ts";

export interface LibraryOptions {
  /** From `loadTalkLines` of the catalog, for all of `linesToLoad`. */
  readonly lines: TalkLines;
  /** The voice of the Learner. */
  readonly voice: Voice;
  /** The dishes of Food, by their slugs. */
  readonly dishes: readonly Dish[];
  readonly days: readonly Picture<DayPicture>[];
  /**
   * What can play now: everything that is recorded, and without a signal only what the phone has. The library asks once
   * for each line, so what the phone fetches later needs a new one.
   */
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
  /** English that fits into a sentence, where "pad thai with" and the name don't: "plain pad thai". */
  readonly words?: string;
}

export function talkLibrary(options: LibraryOptions): TalkLibrary {
  const { lines, voice, dishes, days, plays } = options;
  const near = new Map<string, readonly NearLine[]>();
  const lengths = new Map<string, ClipLength | null>();
  const questions = new Map<LineId, boolean>();
  const answers = new Map<AnswerList, readonly AnswerToChoose[]>();
  return {
    lengthOf(clip) {
      const key = clipKey(clip);
      const known = lengths.get(key);
      if (known !== undefined) return known ?? undefined;
      const line = lines.find(clip.line, clip.voice);
      const length = line === undefined || !plays(line) ? undefined : lengthOf(line);
      lengths.set(key, length ?? null);
      return length;
    },
    isQuestion(line) {
      const known = questions.get(line) ?? lines.find(line, voice)?.meaning.endsWith("?") === true;
      questions.set(line, known);
      return known;
    },
    near(clip) {
      const key = clipKey(clip);
      const known = near.get(key) ?? linesLike(clip);
      near.set(key, known);
      return known;
    },
    answersIn(list) {
      const known =
        answers.get(list) ?? (list === "dishes" ? dishes.map(dishToChoose) : days.map(dayToChoose));
      answers.set(list, known);
      return known;
    },
  };

  function dayToChoose({ id, words }: Picture<DayPicture>): AnswerToChoose {
    const line = lines.dayAnswers(id, voice).find(plays);
    if (line === undefined) return { id, words };
    const isUsual = line.meaning === lines.find(line.id, voice)?.meaning;
    return { id, words, line: line.id, ...(!isUsual && { means: line.meaning }) };
  }

  function linesLike(clip: Clip): readonly NearLine[] {
    const own = lines.find(clip.line, clip.voice);
    if (own === undefined) return [];
    const otherKinds = (dishOf(clip.line)?.kinds ?? []).filter(
      ({ line }) => line !== clip.line && isPlayed(lines.find(line, clip.voice)),
    );
    if (otherKinds.length > 0) {
      return otherKinds.map(({ line, name, words = name.toLowerCase() }) => ({
        line,
        word: words,
      }));
    }
    return lines
      .nearLines(clip.line, clip.voice)
      .filter(plays)
      .map((line) => ({
        line: line.id,
        word: wordsOfOrder(line.id) ?? wordOnlyIn(line, own),
      }));
  }

  function isPlayed(line: TalkLine | undefined): boolean {
    return line !== undefined && plays(line);
  }

  function dishOf(line: LineId): Dish | undefined {
    return dishes.find(
      ({ id, kinds = [] }) =>
        kinds.some((one) => one.line === line) ||
        lines.dishAnswers(id, voice).some((one) => one.id === line),
    );
  }

  function wordsOfOrder(line: LineId): string | undefined {
    const dish = dishOf(line);
    const kind = dish?.kinds?.find((one) => one.line === line);
    return dish && kind ? wordsOfKind(dish, kind) : dish?.words;
  }

  function dishToChoose({ id, words, kinds = [] }: Dish): AnswerToChoose {
    const said = lines.dishAnswers(id, voice).filter(plays);
    const orders = kinds.filter(({ line }) => said.some((one) => one.id === line));
    const bare = said.find((one) => !kinds.some(({ line }) => line === one.id));
    const line = bare ?? said[0];
    const all: readonly KindOfAnswer[] = [
      ...orders.map((kind) => ({
        id: kind.line,
        name: kind.name,
        words: wordsOfKind({ words }, kind),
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

function wordsOfKind(dish: Pick<Dish, "words">, { name, words }: KindOfDish): string {
  return words ?? `${dish.words} with ${name.toLowerCase()}`;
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
