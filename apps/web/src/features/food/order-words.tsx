import type { DishSentence } from "@streetthai/content";
import { useLayoutEffect, useRef, useState } from "react";
import { ToneSyllables } from "../../components/tone-syllables.tsx";
import type { BallRide } from "../../ride/use-ball-ride.ts";
import { StageWords } from "../../stage/stage-words.tsx";
import { orderParts } from "./order-parts.ts";

export interface OrderWordsProps {
  readonly sentence: DishSentence;
  /** The size of the words in frame px. A long dish takes a smaller one, so that its name stays in one row. */
  readonly largest: number;
  /** The size on a low window, where the order must not go under the buttons. */
  readonly largestWhenLow?: number;
  readonly ride: BallRide | undefined;
}

/**
 * An order in two rows: the dish, and under it how many with the polite word, which stay almost the same from dish
 * to dish. Where a row would be too small to read, as with very large text on a phone, the words wrap instead.
 */
export function OrderWords({
  sentence,
  largest: usual,
  largestWhenLow = usual,
  ride,
}: OrderWordsProps) {
  const place = useRef<HTMLDivElement>(null);
  const [isNarrow, setIsNarrow] = useState(false);
  const [isLow, setIsLow] = useState(false);
  const largest = isLow ? largestWhenLow : usual;
  const { syllables, thai } = sentence;

  useLayoutEffect(() => {
    const element = place.current;
    if (element === null) return;
    const look = () => {
      setIsNarrow(element.clientWidth < leastWidth);
      setIsLow(window.innerHeight < lowWindow);
    };
    look();
    const size = new ResizeObserver(look);
    size.observe(element);
    return () => size.disconnect();
  }, []);

  return (
    <div
      ref={place}
      className="flex flex-col"
      style={{ minHeight: isNarrow ? undefined : `${(largest * rowsHeight) / 16}rem` }}
    >
      {isNarrow ? (
        <ToneSyllables syllables={syllables} ride={ride} />
      ) : (
        <StageWords
          syllables={syllables}
          thai={thai}
          largest={largest}
          largestInTwoRows={largest}
          smallest={largest + 1}
          firstRow={orderParts(sentence).firstRow}
          ride={ride}
        />
      )}
    </div>
  );
}

/** The height of two rows of words with their strokes, for each px of the word. */
const rowsHeight = 4.9;
/** The height in px under which a window is low. */
const lowWindow = 700;
/** The narrowest place for a dish of six syllables in one row, in px. */
const leastWidth = 260;
