import type { VendorLine } from "@streetthai/content";
import { lineWidth, lineWordGap, phraseSizeAt } from "@streetthai/ui";
import { useLayoutEffect, useMemo, useState } from "react";
import { TextRuler } from "../../components/text-ruler.tsx";
import {
  RidingBall,
  ToneSyllable,
  toneLineStyle,
  type ToneGaps,
} from "../../components/tone-syllables.tsx";
import { cn } from "../../lib/utils.ts";
import type { BallRide } from "../../ride/use-ball-ride.ts";
import { meantWords, type MeantWord } from "../phrases/word-meanings.ts";
import { answerWordSize, meaningGap, spaceBeforeLastTwo } from "./answer-word-size.ts";

export interface AnswerWordsProps {
  line: VendorLine;
  /** The largest word, in px. */
  largest: number;
  ride: BallRide;
  /** Whether the ring waits on the first stroke, as on the one line of several that plays next. */
  ring?: boolean;
  /** The words whose meaning stands out, by where they start, such as the number in a price. When they do not
   * fit the first row, they move down together with the rest of the line. */
  marked?: ReadonlySet<number>;
}

/**
 * An answer on a phone once it was picked: its words over their tone strokes, and under each word what it
 * means, so that the Learner sees which one they missed.
 */
export function AnswerWords({ line, largest, ride, ring = true, marked }: AnswerWordsProps) {
  const [width, setWidth] = useState(0);
  const [widths, setWidths] = useState<readonly number[]>([]);
  const words = useMemo(() => meantWords(line), [line]);
  const meanings = useMemo(() => words.map(({ meaning }) => meaning), [words]);
  const { phrase } = ride;

  useLayoutEffect(() => {
    const element = phrase.current;
    if (element === null) return;
    const measure = () => setWidth(element.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [phrase]);

  const row = { syllables: line.syllables, meanings: widths, width };
  const size = phraseSizeAt(answerWordSize({ ...row, largest }));
  const space = spaceBeforeLastTwo(row, size.word);

  const firstMarked = words.findIndex(({ from }) => marked?.has(from) === true);
  const together = firstMarked < 0 ? words.length : firstMarked;

  const wordAt = ({ from, syllables, meaning }: MeantWord, index: number) => (
    <li
      key={from}
      style={{
        marginRight: marked === undefined && index === words.length - 3 ? space : undefined,
      }}
    >
      <span
        className="flex flex-wrap"
        style={{ paddingRight: index < words.length - 1 ? `${gaps.word}em` : undefined }}
      >
        {syllables.map((syllable, place) => (
          <ToneSyllable
            key={place}
            syllable={syllable}
            joinsPrevious={place > 0}
            size={size}
            gaps={gaps}
            ride={ride}
            isFirst={ring && index === 0 && place === 0}
          />
        ))}
      </span>
      <span
        data-slot="word-meaning"
        className={cn(
          "block min-w-max text-center font-interface whitespace-nowrap text-muted-foreground motion-safe:animate-meaning-in",
          marked?.has(from) === true ? cn(markedType, "text-foreground") : meaningType,
        )}
        style={{
          width: lineWidth(syllables) * size.word,
          marginRight:
            index < words.length - 1
              ? spaceAfterMeaning(widths[index] ?? 0, lineWidth(syllables) * size.word)
              : undefined,
        }}
      >
        {meaning}
      </span>
    </li>
  );

  return (
    <div ref={phrase} data-slot="answer-words" data-ride={ride.phase} className="relative">
      <TextRuler
        texts={meanings}
        className={marked === undefined ? meaningType : markedType}
        onWidths={setWidths}
      />
      <p lang="th" className="sr-only">
        {line.thai}
      </p>
      <ul
        aria-label="Word meanings"
        className="flex flex-wrap items-start gap-y-4 font-sound font-semibold"
        style={toneLineStyle(size, gaps)}
      >
        {words.slice(0, together).map(wordAt)}
        {together < words.length && (
          <li role="none">
            <ul role="none" className="flex flex-wrap items-start gap-y-4">
              {words.slice(together).map((word, place) => wordAt(word, together + place))}
            </ul>
          </li>
        )}
      </ul>
      <RidingBall ride={ride} size={size} />
    </div>
  );
}

/** A meaning that is narrower than its word already has free space beside it. */
function spaceAfterMeaning(meaning: number, word: number): number {
  return Math.min(meaningGap, Math.max(0, meaning + meaningGap - word));
}

const gaps: ToneGaps = { word: lineWordGap, join: 0.215 };
const meaningType = "text-ui-sm font-normal";
const markedType = "text-ui-sm font-medium";
