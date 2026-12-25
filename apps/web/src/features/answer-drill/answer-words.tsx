import type { VendorLine } from "@streetthai/content";
import { lineWordGap, phraseSizeAt } from "@streetthai/ui";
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
import { meantWords } from "../phrases/word-meanings.ts";
import { answerWordSize, meaningGap, spaceBeforeLastTwo } from "./answer-word-size.ts";

export interface AnswerWordsProps {
  line: VendorLine;
  /** The largest word, in px. */
  largest: number;
  ride: BallRide;
  /** Whether the ring waits on the first stroke, as on the one line of several that plays next. */
  ring?: boolean;
}

/**
 * An answer on a phone once it was picked: its words over their tone strokes, and under each word what it
 * means, so that the Learner sees which one they missed.
 */
export function AnswerWords({ line, largest, ride, ring = true }: AnswerWordsProps) {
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

  return (
    <div ref={phrase} data-slot="answer-words" data-ride={ride.phase} className="relative">
      <TextRuler texts={meanings} className={meaningType} onWidths={setWidths} />
      <p lang="th" className="sr-only">
        {line.thai}
      </p>
      <ul
        aria-label="Word by word"
        className="flex flex-wrap items-start gap-y-4 font-sound font-semibold"
        style={toneLineStyle(size, gaps)}
      >
        {words.map(({ from, syllables, meaning }, index) => (
          <li key={from} style={{ marginRight: index === words.length - 3 ? space : undefined }}>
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
                "block font-interface whitespace-nowrap text-muted-foreground motion-safe:animate-meaning-in",
                meaningType,
              )}
              style={{ paddingRight: index < words.length - 1 ? meaningGap : undefined }}
            >
              {meaning}
            </span>
          </li>
        ))}
      </ul>
      <RidingBall ride={ride} size={size} />
    </div>
  );
}

const gaps: ToneGaps = { word: lineWordGap, join: 0.215 };
const meaningType = "text-ui-sm font-normal";
