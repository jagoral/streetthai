import { lineWords, type DishSentence } from "@streetthai/content";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ClipPart } from "../../audio/part-player.ts";
import { ToneSyllables } from "../../components/tone-syllables.tsx";
import { cn } from "../../lib/utils.ts";
import type { BallRide } from "../../ride/use-ball-ride.ts";
import { StageWords } from "../../stage/stage-words.tsx";
import { useLitWord } from "../phrases/use-lit-word.ts";
import { useWordMeanings } from "../phrases/word-meanings.ts";
import { wordPart } from "../phrases/word-part.ts";
import { orderParts } from "./order-parts.ts";

export interface OrderWordsProps {
  readonly sentence: DishSentence;
  /** Whether the sentence is short and stands in one row, as a change after the order does. */
  readonly isOneRow?: boolean;
  /** The size of the words in frame px. A long dish takes a smaller one, so that its name stays in one row. */
  readonly largest: number;
  /** The size it never goes under when the words fill the room that a page has left. Without it they take their own. */
  readonly least?: number;
  readonly ride: BallRide | undefined;
  /** Plays the part of the clip that says a clicked word. */
  readonly onPart?: ((part: ClipPart) => void) | undefined;
}

/**
 * An order in two rows: the dish, and under it how many with the polite word, which stay almost the same from dish
 * to dish. Under each word stands what it means, when the content says it. Where a row would be too small to read, as with very large text on a phone, the words wrap instead.
 */
export function OrderWords({
  isOneRow = false,
  sentence,
  largest,
  least,
  ride,
  onPart,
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
  const twoRows = (least ?? largest) * rowsHeight + (meanings === undefined ? 0 : meaningsHeight);
  const height = twoRows * (isOneRow ? oneRowShare : 1);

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
      className={cn("flex flex-col", least !== undefined && "flex-1")}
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
          litWord={lit}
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

/** Whether each word of a sentence can sound alone, which needs a clip that says where each word starts. */
export function canSayWords(sentence: DishSentence): boolean {
  return lineWords(sentence).every((word) => wordPart(sentence.clip, word) !== undefined);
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
