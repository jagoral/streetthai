import type { DishSentence } from "@streetthai/content";
import { useLayoutEffect, useRef, useState } from "react";
import { ToneSyllables } from "../../components/tone-syllables.tsx";
import type { BallRide } from "../../ride/use-ball-ride.ts";
import { StageWords } from "../../stage/stage-words.tsx";
import { useWordMeanings } from "../phrases/word-meanings.ts";
import { orderParts } from "./order-parts.ts";

export interface OrderWordsProps {
  readonly sentence: DishSentence;
  /** The size of the words in frame px. A long dish takes a smaller one, so that its name stays in one row. */
  readonly largest: number;
  readonly ride: BallRide | undefined;
}

/**
 * An order in two rows: the dish, and under it how many with the polite word, which stay almost the same from dish
 * to dish. Under each word stands what it means, when the content says it. Where a row would be too small to read, as with very large text on a phone, the words wrap instead.
 */
export function OrderWords({ sentence, largest, ride }: OrderWordsProps) {
  const place = useRef<HTMLDivElement>(null);
  const [isNarrow, setIsNarrow] = useState(false);
  const { syllables, thai } = sentence;
  const meanings = useWordMeanings(sentence);
  const height = largest * rowsHeight + (meanings === undefined ? 0 : meaningsHeight);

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
      className="flex flex-col"
      style={{ minHeight: isNarrow ? undefined : `${height / 16}rem` }}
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
/** The narrowest place for a dish of six syllables in one row, in px. */
const leastWidth = 260;
