import type { DishSentence } from "@streetthai/content";
import { useLayoutEffect, useRef, useState } from "react";
import { ToneSyllables } from "../../components/tone-syllables.tsx";
import { cn } from "../../lib/utils.ts";
import type { BallRide } from "../../ride/use-ball-ride.ts";
import { StageWords } from "../../stage/stage-words.tsx";
import { useWordMeanings } from "../phrases/word-meanings.ts";
import { orderParts } from "./order-parts.ts";

export interface OrderWordsProps {
  readonly sentence: DishSentence;
  /** Whether the sentence is short and stands in one row, as a change after the order does. */
  readonly isOneRow?: boolean;
  /** Px of the place of two rows that something else over one row takes, so that what stands below stays. */
  readonly takenHeight?: number | undefined;
  /** The size of the words in frame px. A long dish takes a smaller one, so that its name stays in one row. */
  readonly largest: number;
  readonly ride: BallRide | undefined;
}

/**
 * An order in two rows: the dish, and under it how many with the polite word, which stay almost the same from dish
 * to dish. Under each word stands what it means, when the content says it. Where a row would be too small to read, as with very large text on a phone, the words wrap instead.
 */
export function OrderWords({
  isOneRow = false,
  takenHeight,
  sentence,
  largest,
  ride,
}: OrderWordsProps) {
  const place = useRef<HTMLDivElement>(null);
  const [isNarrow, setIsNarrow] = useState(false);
  const { syllables, thai } = sentence;
  const meanings = useWordMeanings(sentence);
  const twoRows = largest * rowsHeight + (meanings === undefined ? 0 : meaningsHeight);
  const height =
    takenHeight === undefined ? twoRows * (isOneRow ? oneRowShare : 1) : twoRows - takenHeight;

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
      className={cn("flex flex-col", takenHeight !== undefined && "justify-center")}
      style={{ minHeight: isNarrow ? undefined : `${height / 16}rem` }}
    >
      {isNarrow ? (
        <ToneSyllables syllables={syllables} ride={ride} />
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
        />
      )}
    </div>
  );
}

/** The height of two rows of words with their strokes, for each px of the word. */
const rowsHeight = 4.9;
/** The height of two rows of meanings, in px. */
const meaningsHeight = 64;
/** How much of the height of two rows a single one takes. */
const oneRowShare = 0.62;
/** The largest word, in frame px, of a change whose meanings need two rows. */
const largestBroken = 22;
/** Below this size of the words, in frame px, a change breaks into two rows after all. */
const smallestInOneRow = 20;
/** The narrowest place for a dish of six syllables in one row, in px. */
const leastWidth = 260;
