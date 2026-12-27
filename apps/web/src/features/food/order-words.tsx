import { lineWords, type DishSentence } from "@streetthai/content";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ClipPart } from "../../audio/part-player.ts";
import { ToneSyllables } from "../../components/tone-syllables.tsx";
import type { BallRide } from "../../ride/use-ball-ride.ts";
import { StageWords, type WordsOver } from "../../stage/stage-words.tsx";
import { useLitWord } from "../phrases/use-lit-word.ts";
import { useWordMeanings } from "../phrases/word-meanings.ts";
import { wordPart } from "../phrases/word-part.ts";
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
      className="flex flex-col pr-1.5"
      style={{ minHeight: isNarrow ? undefined : `${(row * (isOneRow ? 1 : 2)) / 16}rem` }}
    >
      {isNarrow ? (
        <>
          <ToneSyllables syllables={syllables} ride={ride} />
          {over !== undefined && <div className="relative">{over.render(undefined)}</div>}
        </>
      ) : (
        <StageWords
          syllables={syllables}
          thai={thai}
          largest={largest}
          largestInTwoRows={isOneRow ? Math.min(largest, largestBroken) : largest}
          breaksForMeanings={isOneRow}
          smallest={isOneRow ? smallestInOneRow : largest + 1}
          firstRow={isOneRow ? undefined : orderParts(sentence).firstRow}
          meanings={meanings}
          ride={ride}
          litWord={lit}
          isClose={over === undefined}
          over={over}
          onWord={
            canPlayWords
              ? (word) => {
                  const part = parts[word];
                  if (part === undefined) return;
                  light(word, part);
                  onPart(part);
                }
              : undefined
          }
        />
      )}
    </div>
  );
}

/** The height of a row of words with their strokes, for each px of the word. */
const rowHeight = 2.45;
/** The height of a row of meanings, in px. */
const meaningHeight = 32;
/** The largest word, in frame px, of a line that needs a second row after all. */
const largestBroken = 22;
/** Below this size of the words, in frame px, a line breaks into two rows. */
const smallestInOneRow = 20;
/** The narrowest place for a dish of six syllables in one row, in px. */
const leastWidth = 260;
