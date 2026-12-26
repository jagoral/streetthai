import type { DishSentence } from "@streetthai/content";
import type { BallRide } from "../../ride/use-ball-ride.ts";
import { StageWords } from "../../stage/stage-words.tsx";
import { orderParts } from "./order-parts.ts";

export interface OrderWordsProps {
  readonly sentence: DishSentence;
  /** The size of the words in frame px. A long dish takes a smaller one, so that its name stays in one row. */
  readonly largest: number;
  readonly ride: BallRide | undefined;
}

/**
 * An order in two rows: the dish, and under it how many with the polite word, which stay almost the same from dish
 * to dish.
 */
export function OrderWords({ sentence, largest, ride }: OrderWordsProps) {
  return (
    <div className="flex flex-col" style={{ minHeight: `${(largest * rowsHeight) / 16}rem` }}>
      <StageWords
        syllables={sentence.syllables}
        thai={sentence.thai}
        largest={largest}
        largestInTwoRows={largest}
        smallest={largest + 1}
        firstRow={orderParts(sentence).firstRow}
        ride={ride}
      />
    </div>
  );
}

/** The height of two rows of words with their strokes, for each px of the word. */
const rowsHeight = 4.9;
