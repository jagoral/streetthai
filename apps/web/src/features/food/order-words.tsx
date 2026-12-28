import { lineWords, type DishSentence, type Syllable } from "@streetthai/content";
import {
  fitLine,
  lineSize,
  lineWidth,
  placeMeanings,
  spokenWords,
  type FitLineOptions,
  type FittedLine,
  type FittedRow,
} from "@streetthai/ui";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ClipPart } from "../../audio/part-player.ts";
import { useVoiced } from "../../components/device-marks.tsx";
import { ToneSyllables } from "../../components/tone-syllables.tsx";
import type { BallRide } from "../../ride/use-ball-ride.ts";
import { textScale, useStageWindow } from "../../stage/stage-window.ts";
import { StageWords, type WordsOver } from "../../stage/stage-words.tsx";
import { useLitWord } from "../phrases/use-lit-word.ts";
import { useWordMeanings } from "../phrases/word-meanings.ts";
import { wordPart } from "../phrases/word-part.ts";
import { moveWithArrows } from "./arrow-focus.ts";
import { orderParts } from "./order-parts.ts";

export interface OrderWordsProps {
  readonly sentence: DishSentence;
  /** Whether it stands in one row. Without it the dish stands over how many. */
  readonly isOneRow?: boolean;
  /** The size of the words in frame px. A long line takes a smaller one. */
  readonly largest: number;
  readonly ride?: BallRide | undefined;
  /** Plays the part of the clip that says a pressed word. */
  readonly onPart?: ((part: ClipPart) => void) | undefined;
  /** What stands over some of the words. It stands under the line where the words wrap. */
  readonly over?: WordsOver | undefined;
}

/**
 * An order with its tone strokes, and under each word what it means, when the content says it. For somebody who
 * reads larger text the line takes as many rows as it needs, so that no word is small or cut. In a very narrow
 * place the words wrap without their meanings.
 */
export function OrderWords({
  isOneRow = false,
  sentence,
  largest,
  ride,
  onPart,
  over,
}: OrderWordsProps) {
  const place = useRef<HTMLDivElement>(null);
  const [isNarrow, setIsNarrow] = useState(false);
  const [, setSeenScale] = useState(1);
  const { syllables, thai } = sentence;
  const meanings = useWordMeanings(sentence);
  const { lit, light } = useLitWord();
  const parts = useMemo(
    () => lineWords(sentence).map((word) => wordPart(sentence.clip, word)),
    [sentence],
  );
  const canPlayWords = onPart !== undefined && parts.every((part) => part !== undefined);
  const { scale } = useStageWindow();
  const [broken, least] =
    scale > 1
      ? [usualOnPhone, Math.min(largest, usualOnPhone / scale)]
      : [largestBroken, smallestInOneRow];
  const [focused, setFocused] = useState<number>();
  const play = (word: number) => {
    const part = parts[word];
    if (part === undefined) return;
    light(word, part);
    onPart?.(part);
  };
  const row = largest * rowHeight + (meanings === undefined ? 0 : meaningHeight);

  useLayoutEffect(() => {
    const element = place.current;
    if (element === null) return;
    const look = () => {
      setIsNarrow(scale === 1 && element.clientWidth < leastWidth);
      setSeenScale(textScale());
    };
    look();
    const size = new ResizeObserver(look);
    size.observe(element);
    return () => size.disconnect();
  }, [scale]);

  return (
    <div
      ref={place}
      className="relative flex flex-col pr-1.5"
      style={{ minHeight: isNarrow ? undefined : `${(row * (isOneRow ? 1 : 2)) / 16}rem` }}
    >
      {isNarrow ? (
        <>
          <ToneSyllables syllables={syllables} ride={ride} />
          {over !== undefined && <div className="relative">{over.render(undefined)}</div>}
        </>
      ) : (
        <>
          {canPlayWords && (
            <WordKeys
              words={spokenWords(syllables)}
              meanings={meanings}
              onPlay={play}
              onFocus={setFocused}
            />
          )}
          <StageWords
            syllables={syllables}
            thai={thai}
            largest={largest}
            largestInTwoRows={isOneRow ? Math.min(largest, broken) : largest}
            breaksForMeanings={isOneRow}
            smallest={isOneRow ? least : largest + 1}
            firstRow={isOneRow ? undefined : orderParts(sentence).firstRow}
            meanings={meanings}
            ride={ride}
            litWord={lit}
            isClose={over === undefined}
            over={over}
            onWord={canPlayWords ? play : undefined}
            focusedWord={focused}
            fit={scale > 1 ? fitLargeText : fitLine}
            growsWithText
          />
        </>
      )}
    </div>
  );
}

interface WordKeysProps {
  readonly words: readonly (readonly Pick<Syllable, "soundSpelling">[])[];
  readonly meanings: readonly string[] | undefined;
  readonly onPlay: (word: number) => void;
  /** Hears which word has the focus of the keyboard, so that the line can show it. */
  readonly onFocus: (word: number | undefined) => void;
}

/**
 * The words of a line for the keyboard and a screen reader, which cannot press them on the line. They are one stop for
 * Tab, and the arrow keys go from word to word.
 */
function WordKeys({ words, meanings, onPlay, onFocus }: WordKeysProps) {
  const voiced = useVoiced();
  const [stop, setStop] = useState(0);
  return (
    <div
      role="group"
      aria-label="Hear one word"
      data-slot="word-keys"
      onKeyDown={moveWithArrows}
      {...voiced}
    >
      {words.map((word, index) => (
        <button
          key={index}
          type="button"
          className="sr-only"
          tabIndex={index === Math.min(stop, words.length - 1) ? 0 : -1}
          onClick={() => onPlay(index)}
          onFocus={({ currentTarget }) => {
            setStop(index);
            if (currentTarget.matches(":focus-visible")) onFocus(index);
          }}
          onBlur={() => onFocus(undefined)}
        >
          {["Hear", word.map(({ soundSpelling }) => soundSpelling).join("-")].join(" ")}
          {meanings?.[index] !== undefined && `: ${meanings[index]}`}
        </button>
      ))}
    </div>
  );
}

/**
 * Keeps a line in one row whenever its words and meanings, where they really stand, fit at the `smallest` size, then in
 * two, and then in as many as it needs.
 */
function fitLargeText(options: FitLineOptions): FittedLine {
  const { largest, smallest = largest, largestInTwoRows, width } = options;
  const least = Math.max(Math.min(smallest, largestInTwoRows), largestInTwoRows * leastOfUsual);
  const fits = ({ rows }: FittedLine) =>
    rows.every(({ size, places }) => size.word >= least && (places?.width ?? 0) <= width);
  const inOneRow = fitLine({ ...options, breaksForMeanings: false });
  if (fits(inOneRow)) return inOneRow;
  const inTwoRows = fitLine({ ...options, smallest: largest + 1 });
  return fits(inTwoRows) ? inTwoRows : inManyRows(options);
}

/** Breaks a line between its words, at the largest size that takes the fewest rows. */
function inManyRows(options: FitLineOptions): FittedLine {
  const { largestInTwoRows, meanings } = options;
  let best = rowsAt(options, largestInTwoRows);
  for (let word = largestInTwoRows - 1; word >= largestInTwoRows * leastOfUsual; word -= 1) {
    const rows = rowsAt(options, word);
    if (rows.length < best.length) best = rows;
  }
  const gap = Math.round((best[0]?.size.word ?? 0) * gapOfRows);
  const height = best.reduce(
    (total, { size }) => total + size.rowHeight + (meanings?.height ?? 0),
    gap * (best.length - 1),
  );
  return { rows: best, gap, height };
}

/** Fills each row with the words that fit. A word that is wider than a row makes all of them smaller. */
function rowsAt(
  { syllables, width, meanings }: FitLineOptions,
  largest: number,
): readonly FittedRow[] {
  const words = spokenWords(syllables);
  const word = Math.floor(Math.min(largest, width / Math.max(...words.map(lineWidth))));
  const size = lineSize(word);
  const rowOf = (start: number, end: number): FittedRow => {
    const from = words.slice(0, start).flat().length;
    const to = words.slice(0, end).flat().length;
    const below = { widths: meanings?.widths.slice(start, end) ?? [], gap: meanings?.gap ?? 0 };
    return { from, to, size, places: placeMeanings(syllables.slice(from, to), word, below) };
  };
  const rows: FittedRow[] = [];
  let start = 0;
  for (let end = 2; end <= words.length; end += 1) {
    if (end - start === 1 || (rowOf(start, end).places?.width ?? 0) <= width) continue;
    rows.push(rowOf(start, end - 1));
    start = end - 1;
  }
  return [...rows, rowOf(start, words.length)];
}

/** The height of a row of words with their strokes, for each px of the word. */
const rowHeight = 2.45;
/** The height of a row of meanings, in px. */
const meaningHeight = 32;
/** The largest word, in frame px, of a line that needs a second row after all. */
const largestBroken = 22;
/**
 * The usual size of the words of an order on a phone, in px. For somebody who reads larger text a line breaks only
 * where its words would become smaller than this, and in two rows they grow with the text.
 */
const usualOnPhone = 29;
/** The least share of their size that the words of a line keep so that it takes fewer rows. */
const leastOfUsual = 0.75;
/** The space between two of many rows, for each px of the word. */
const gapOfRows = 0.35;
/** Below this size of the words, in frame px, a line breaks into two rows. */
const smallestInOneRow = 20;
/** The narrowest place for a dish of six syllables in one row, in px. */
const leastWidth = 260;
