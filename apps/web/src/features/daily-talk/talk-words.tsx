import { lineWords, type LineWord, type WordLine } from "@streetthai/content";
import { lineWidth, phraseSizeAt, type PhraseSize } from "@streetthai/ui";
import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { TextRuler } from "../../components/text-ruler.tsx";
import {
  phraseGaps,
  RidingBall,
  ToneSyllable,
  toneLineStyle,
  type ToneGaps,
} from "../../components/tone-syllables.tsx";
import { cn } from "../../lib/utils.ts";
import type { BallRide } from "../../ride/use-ball-ride.ts";
import { meaningOf } from "../phrases/word-meanings.ts";
import { BendingDots } from "./bending-dots.tsx";
import { fitWords, talkWordGap, type WordRow } from "./fit-words.ts";

export interface TalkWordsProps {
  line: WordLine;
  /** The ball that rides the line while its clip plays. Leave it out for words without a clip of their own. */
  ride?: BallRide;
  /** The largest word, in px. */
  largest: number;
  /** The smallest word before the line breaks into rows, in px. */
  least?: number;
  /** Where the sense breaks a long line: the places of the words of each row. */
  rows?: readonly WordRow[] | undefined;
  hasMeanings?: boolean;
  /** How many syllables stand there already, all of them by default. */
  arrived?: number;
  /** Puts dots where syllables are missing. They come from the row that counted the time, this far down, in px. */
  dotsFrom?: number | undefined;
  /** The first syllable of the word that sounds alone. The others step back. */
  sounding?: number | undefined;
  /** Makes each word a button. It gets the place of the word. */
  onWord?: ((word: LineWord, place: number) => void) | undefined;
}

/**
 * One Thai line of a talk, as large as its page allows: its words by sound over their tone lines, each in the look of
 * `ToneSyllables`. Words that have not arrived keep their place, so nothing moves when they come.
 */
export function TalkWords({
  line,
  ride,
  largest,
  least = 24,
  rows: bySense,
  hasMeanings = false,
  arrived = line.syllables.length,
  dotsFrom,
  sounding,
  onWord,
}: TalkWordsProps) {
  const ownPhrase = useRef<HTMLDivElement>(null);
  const phrase = ride?.phrase ?? ownPhrase;
  const words = useMemo(() => lineWords(line), [line]);
  const meanings = useMemo(
    () => (hasMeanings && line.wordMeanings !== undefined ? words.map(meaningOf) : []),
    [hasMeanings, line, words],
  );
  const [{ width, largestInRows }, setPage] = useState(typicalPage);
  const [meaningWidths, setMeaningWidths] = useState<readonly number[]>([]);

  useLayoutEffect(() => {
    const element = phrase.current;
    if (element === null) return;
    const measure = () => {
      const inRows = getComputedStyle(element).getPropertyValue("--talk-largest-in-rows");
      setPage({
        width: element.clientWidth,
        largestInRows: Number.parseFloat(inRows) || typicalPage.largestInRows,
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [phrase]);

  const fitted = useMemo(
    () =>
      fitWords({
        words: words.map(({ syllables }) => lineWidth(syllables)),
        meanings: meaningWidths,
        width,
        largest,
        largestInRows,
        least,
        rows: bySense,
      }),
    [bySense, largest, largestInRows, least, meaningWidths, width, words],
  );
  const size = useMemo(() => phraseSizeAt(fitted.word), [fitted.word]);
  const isComing = arrived < line.syllables.length;

  return (
    <div
      ref={phrase}
      data-slot="talk-words"
      data-ride={ride?.phase}
      data-alone={sounding === undefined ? undefined : ""}
      className="relative isolate font-sound font-semibold"
      style={toneLineStyle(size, gaps)}
    >
      <TextRuler texts={meanings} className={meaningType} onWidths={setMeaningWidths} />
      {onWord === undefined && (
        <p lang="th" className="sr-only">
          {line.thai}
        </p>
      )}
      {fitted.rows.map((row, place) => (
        <ul key={row[0]} role="list" data-row={place} className="flex items-start not-first:mt-2">
          {row.map((index, inRow) => {
            const word = words[index];
            if (word === undefined) return null;
            return (
              <li
                key={index}
                data-slot="talk-word"
                data-sounds={sounding === word.from ? "" : undefined}
                className="shrink-0"
                style={inRow < row.length - 1 ? { minWidth: fitted.advances[index] } : undefined}
              >
                <WordFace
                  word={word}
                  meaning={meanings[index]}
                  isThere={word.from < arrived}
                  {...(onWord && { onPress: () => onWord(word, index) })}
                >
                  <WordStrokes
                    word={word}
                    arrived={arrived}
                    isComing={isComing}
                    ride={ride}
                    size={size}
                  />
                </WordFace>
              </li>
            );
          })}
        </ul>
      ))}
      {ride !== undefined && dotsFrom !== undefined && isComing && (
        <BendingDots line={line} ride={ride} size={size} from={dotsFrom} layout={fitted} />
      )}
      {ride !== undefined && <RidingBall ride={ride} size={size} />}
    </div>
  );
}

interface WordFaceProps {
  word: LineWord;
  meaning: string | undefined;
  isThere: boolean;
  onPress?: () => void;
  children: ReactNode;
}

function WordFace({ word, meaning, isThere, onPress, children }: WordFaceProps) {
  const face = (
    <>
      {children}
      {meaning !== undefined && (
        <span
          data-slot="word-meaning"
          data-there={isThere}
          className={cn("talk-fade block whitespace-nowrap text-muted-foreground", meaningType)}
        >
          {meaning}
        </span>
      )}
    </>
  );
  if (onPress === undefined) return face;
  return (
    <button
      type="button"
      aria-label={nameOf(word, meaning)}
      disabled={!isThere}
      onClick={onPress}
      className="block min-h-11 min-w-11 touch-control text-left transition-[scale] duration-120 ease-settle active:scale-96 motion-reduce:active:scale-100"
    >
      {face}
    </button>
  );
}

interface WordStrokesProps {
  word: LineWord;
  arrived: number;
  isComing: boolean;
  ride: BallRide | undefined;
  size: PhraseSize;
}

function WordStrokes({ word, arrived, isComing, ride, size }: WordStrokesProps) {
  return (
    <span className="flex">
      {word.syllables.map((syllable, place) => (
        <span
          key={place}
          data-slot="talk-syllable"
          data-voice={voiceAt(word.from + place, arrived, isComing)}
          className="talk-fade"
        >
          <ToneSyllable
            syllable={syllable}
            joinsPrevious={place > 0}
            size={size}
            gaps={gaps}
            ride={ride}
            isFirst={false}
          />
        </span>
      ))}
    </span>
  );
}

function voiceAt(syllable: number, arrived: number, isComing: boolean): "ahead" | "now" | "past" {
  if (syllable >= arrived) return "ahead";
  return isComing && syllable === arrived - 1 ? "now" : "past";
}

/** A word as a screen reader says it, such as "mâak, very much, falling tone". */
export function nameOf({ syllables }: LineWord, meaning: string | undefined): string {
  const sounds = syllables.map(({ soundSpelling }) => soundSpelling).join("-");
  const tones = syllables.map(({ tone }) => `${tone} tone`).join(", ");
  return [sounds, meaning, tones].filter((part) => part !== undefined).join(", ");
}

export const gaps: ToneGaps = { word: talkWordGap, join: phraseGaps.join };
const meaningType = "font-interface text-ui-note";
/** What a phone leaves a line, until the page has measured it, in px. */
const typicalPage = { width: 342, largestInRows: 34 };
