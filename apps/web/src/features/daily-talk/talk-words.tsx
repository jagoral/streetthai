import { lineWords, type LineWord, type WordLine } from "@streetthai/content";
import { lineWidth, phraseSizeAt, type PhraseSize } from "@streetthai/ui";
import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { TextRuler } from "../../components/text-ruler.tsx";
import {
  phraseGaps,
  RidingBall,
  ToneSyllable,
  toneLineStyle,
} from "../../components/tone-syllables.tsx";
import { cn } from "../../lib/utils.ts";
import type { BallRide } from "../../ride/use-ball-ride.ts";
import { meaningOf } from "../phrases/word-meanings.ts";
import { BendingDots } from "./bending-dots.tsx";
import { fitWords, type WordRow, type WordsFit } from "./fit-words.ts";
import { nameOf } from "./line-part.ts";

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
  /** Sets the size and the rows of the words, `fitWords` by default. */
  fit?: WordsFit;
  hasMeanings?: boolean;
  /** Takes the place that it needs at its largest size, for one word inside a row of other things. */
  isAsWideAsItself?: boolean;
  /** How many syllables stand there already, all of them by default. */
  arrived?: number;
  /** The words that stand there before the line comes, large and alone at first. */
  first?: FirstWords | undefined;
  /** Puts dots where syllables are missing. They come from the row that counted the time, this far down, in px. */
  dotsFrom?: number | undefined;
  /** The first syllable of the word that sounds alone. The others step back. */
  sounding?: number | undefined;
  /** Whether a ring waits on the first stroke for a finger to carry the ball. */
  hasRing?: boolean;
  /** Makes each word a button. It gets the place of the word. */
  onWord?: ((word: LineWord, place: number) => void) | undefined;
}

export interface FirstWords {
  /** Their first syllable in the line, and the one after their last. */
  readonly from: number;
  readonly to: number;
  readonly isAlone: boolean;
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
  fit = fitWords,
  hasMeanings = false,
  isAsWideAsItself = false,
  arrived = line.syllables.length,
  first,
  dotsFrom,
  sounding,
  hasRing = false,
  onWord,
}: TalkWordsProps) {
  const ownPhrase = useRef<HTMLDivElement>(null);
  const phrase = ride?.phrase ?? ownPhrase;
  const words = useMemo(() => lineWords(line), [line]);
  const meanings = useMemo(
    () => (hasMeanings && line.wordMeanings !== undefined ? words.map(meaningOf) : []),
    [hasMeanings, line, words],
  );
  const [{ width, largestInRows }, setPage] = useState(pageUntilMeasured);
  const [meaningWidths, setMeaningWidths] = useState<readonly number[]>([]);

  useLayoutEffect(() => {
    const element = phrase.current;
    if (element === null) return;
    const measure = () => {
      const inRows = getComputedStyle(element).getPropertyValue("--talk-largest-in-rows");
      setPage({
        width: element.clientWidth,
        largestInRows: Number.parseFloat(inRows) || pageUntilMeasured.largestInRows,
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [phrase]);

  const fitted = useMemo(
    () =>
      fit({
        words: words.map(({ syllables }) => lineWidth(syllables)),
        spare: words.map(({ syllables }) => spareOf(syllables)),
        meanings: meaningWidths,
        wordGap: phraseGaps.word,
        width: isAsWideAsItself ? Number.POSITIVE_INFINITY : width,
        largest,
        largestInRows,
        least,
        rows: bySense,
      }),
    [bySense, fit, isAsWideAsItself, largest, largestInRows, least, meaningWidths, width, words],
  );
  const size = useMemo(() => phraseSizeAt(fitted.word), [fitted.word]);
  const isComing = arrived < line.syllables.length;
  const isAlone = first?.isAlone === true;
  const [front, setFront] = useState<readonly CSSProperties[]>([]);
  const isFirst = ({ from }: LineWord) =>
    first !== undefined && from >= first.from && from < first.to;

  useLayoutEffect(() => {
    const element = phrase.current;
    if (isAlone && element !== null) setFront(placesAlone(element, fitted.word, width));
  }, [fitted, isAlone, phrase, width]);

  const places = words.flatMap((word, index) => (isFirst(word) ? [index] : []));

  return (
    <div
      ref={phrase}
      data-slot="talk-words"
      data-ride={ride?.phase}
      className="relative isolate font-sound font-semibold"
      style={toneLineStyle(size, phraseGaps)}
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
            const isEarly = isFirst(word);
            return (
              <li
                key={index}
                data-slot="talk-word"
                data-early={isEarly ? "" : undefined}
                data-sounds={sounding === word.from ? "" : undefined}
                className={cn(
                  "shrink-0 origin-top-left transition-opacity duration-120 ease-linear",
                  isEarly &&
                    (isAlone
                      ? "transition-none"
                      : "motion-safe:transition-[opacity,translate,scale] motion-safe:duration-320 motion-safe:ease-settle"),
                  sounding !== undefined && sounding !== word.from && "opacity-40",
                )}
                style={{
                  ...(inRow < row.length - 1 && { minWidth: fitted.advances[index] }),
                  ...(isAlone && isEarly && front[places.indexOf(index)]),
                }}
              >
                <WordFace
                  word={word}
                  meaning={meanings[index]}
                  isThere={word.from < arrived || isEarly}
                  {...(onWord && { onPress: () => onWord(word, index) })}
                >
                  <WordStrokes
                    word={word}
                    arrived={isEarly ? line.syllables.length : arrived}
                    isComing={isComing && !isEarly}
                    ride={ride}
                    size={size}
                    hasRing={hasRing}
                    isLastOfRow={inRow === row.length - 1}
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
      {ride !== undefined && !isAlone && <RidingBall ride={ride} size={size} />}
    </div>
  );
}

/** Puts the first words side by side at the start of the line, larger than they are in it. */
function placesAlone(phrase: HTMLElement, size: number, width: number): readonly CSSProperties[] {
  const words = [...phrase.querySelectorAll<HTMLElement>("[data-early]")];
  const all = words.reduce((sum, { offsetWidth }) => sum + offsetWidth, 0);
  const highest = Math.max(...words.map(({ offsetHeight }) => offsetHeight));
  const scale = Math.min(
    largestAlone / size,
    (width * shareOfFirstWords) / all,
    firstWordsHeight / highest,
  );
  let before = 0;
  return words.map(({ offsetLeft, offsetTop, offsetWidth }) => {
    const translate = `${before - offsetLeft}px ${-offsetTop}px`;
    before += offsetWidth * scale;
    return { translate, scale };
  });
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
          className={cn(
            "block whitespace-nowrap text-muted-foreground transition-opacity duration-120 ease-linear",
            !isThere && "opacity-0",
            meaningType,
          )}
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
  hasRing: boolean;
  isLastOfRow: boolean;
}

function WordStrokes({
  word,
  arrived,
  isComing,
  ride,
  size,
  hasRing,
  isLastOfRow,
}: WordStrokesProps) {
  return (
    <span
      className="flex"
      style={isLastOfRow ? undefined : { paddingRight: phraseGaps.word * size.word }}
    >
      {word.syllables.map((syllable, place) => {
        const voice = voiceAt(word.from + place, arrived, isComing);
        return (
          <span
            key={place}
            data-slot="talk-syllable"
            data-voice={voice}
            className={cn(
              "transition-opacity duration-120 ease-linear",
              voice === "ahead" && "opacity-0",
              voice === "now" && onlyVoiceDraws,
            )}
          >
            <ToneSyllable
              syllable={syllable}
              joinsPrevious={place > 0}
              size={size}
              gaps={phraseGaps}
              ride={ride}
              isFirst={hasRing && word.from + place === 0}
            />
          </span>
        );
      })}
    </span>
  );
}

function spareOf(syllables: LineWord["syllables"]): number {
  return syllables.reduce(
    (sum, { soundSpelling, joinsNext }) =>
      sum + (soundSpelling.normalize("NFC").length + Number(joinsNext)) * roundingOfALetter,
    0,
  );
}

function voiceAt(syllable: number, arrived: number, isComing: boolean): "ahead" | "now" | "past" {
  if (syllable >= arrived) return "ahead";
  return isComing && syllable === arrived - 1 ? "now" : "past";
}

const meaningType = "font-interface text-ui-note";
const onlyVoiceDraws = "[&_[data-slot=tone-stroke]>path:not([data-slot=tone-fill])]:opacity-0";
/** How high a place the first words need when they stand alone, in px. */
export const firstWordsHeight = 148;
const roundingOfALetter = 0.5;
const largestAlone = 56;
const shareOfFirstWords = 0.48;
const pageUntilMeasured = { width: 342, largestInRows: 34 };
