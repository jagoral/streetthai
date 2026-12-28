import { lineWords, type DishSentence, type Syllable } from "@streetthai/content";
import { fitLine, spokenWords, type FitLineOptions, type FittedLine } from "@streetthai/ui";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ClipPart } from "../../audio/part-player.ts";
import { useVoiced } from "../../components/device-marks.tsx";
import { ToneSyllables } from "../../components/tone-syllables.tsx";
import type { BallRide } from "../../ride/use-ball-ride.ts";
import { useStageWindow } from "../../stage/stage-window.ts";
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
 * An order with its tone strokes, and under each word what it means, when the content says it. Where a row would
 * be too small to read, as with very large text on a phone, the words wrap instead.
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
    const look = () => setIsNarrow(element.clientWidth < leastWidth);
    look();
    const size = new ResizeObserver(look);
    size.observe(element);
    return () => size.disconnect();
  }, []);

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

/** Keeps a line in one row whenever its words and meanings, where they really stand, fit at the `smallest` size. */
function fitLargeText(options: FitLineOptions): FittedLine {
  const { largest, smallest = largest, width } = options;
  const line = fitLine({ ...options, breaksForMeanings: false });
  const fits = line.rows.every(
    ({ size, places }) => size.word >= smallest && (places?.width ?? 0) <= width,
  );
  return fits ? line : fitLine({ ...options, smallest: largest + 1 });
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
/** Below this size of the words, in frame px, a line breaks into two rows. */
const smallestInOneRow = 20;
/** The narrowest place for a dish of six syllables in one row, in px. */
const leastWidth = 260;
