import type { Syllable } from "@streetthai/content";
import {
  fitLine,
  lineJoinGap,
  lineWidth,
  lineWordGap,
  spokenWords,
  wordAdvances,
  type FitLineOptions,
  type FittedLine,
  type LineLook,
  type PhraseSize,
} from "@streetthai/ui";
import { useLayoutEffect, useRef, useState } from "react";
import { useVoiced } from "../components/device-marks.tsx";
import { TextRuler } from "../components/text-ruler.tsx";
import {
  RidingBall,
  ToneSyllable,
  toneLineStyle,
  type OpeningPart,
} from "../components/tone-syllables.tsx";
import { spokenTones } from "../lib/spoken-tones.ts";
import { cn } from "../lib/utils.ts";
import type { BallRide } from "../ride/use-ball-ride.ts";
import { keepFocus } from "./stage-keys.ts";
import { useStageWindow } from "./stage-window.ts";

export type LineFit = (options: FitLineOptions) => FittedLine;

export interface StageWordsProps {
  syllables: readonly Syllable[];
  /** The same line in Thai script. A screen reader reads it, and then each syllable with its tone. */
  thai: string;
  /** The largest word and the largest word in two rows, in frame px. */
  largest: number;
  largestInTwoRows: number;
  /** Below this word size, in frame px, the line takes two rows. */
  smallest?: number;
  /** How many syllables the first of two rows holds. */
  firstRow?: number | undefined;
  /**
   * Sets the line, `fitLine` unless a page has lines of two sentences (`useSentenceFit`). That one needs more
   * code, which a page without such lines, or Home, does not load.
   */
  fit?: LineFit;
  look?: LineLook;
  /** The meaning of each word, on one line under the strokes of its row. */
  meanings?: readonly string[] | undefined;
  /** Whether a line takes two rows when its meanings are too wide for one. */
  breaksForMeanings?: boolean;
  /** The words whose meaning stands out, by their place in the line, such as the number in a price. */
  marked?: ReadonlySet<number> | undefined;
  /** The ball that rides these strokes. Leave it out for a line that has no clip. */
  ride?: BallRide | undefined;
  /** Stands the line in the middle of its space instead of at the top. */
  centred?: boolean;
  /** Rests the ball at the end of the line instead of the ring at its start. */
  restsAtEnd?: boolean;
  /** Makes each word a button of its own, and hears which word was clicked, from 0. */
  onWord?: ((word: number) => void) | undefined;
  /** The word that sounds alone. */
  litWord?: number | undefined;
}

/**
 * The large line of a desktop stage. Its words stand on one baseline, as large as the space it is
 * given allows (`fitLine`). It fills what is left of its flex column, and never less than the line needs
 * at its smallest. Key it by the phrase, so that another phrase opens: words rise, strokes draw
 * themselves. When a part of the line changes, only the syllables that differ open, and the rest stand.
 */
export function StageWords({
  syllables,
  thai,
  largest,
  largestInTwoRows,
  smallest = 40,
  firstRow,
  fit = fitLine,
  look = "stage",
  meanings,
  breaksForMeanings = false,
  marked,
  ride,
  centred = false,
  restsAtEnd = false,
  onWord,
  litWord,
}: StageWordsProps) {
  const { scale } = useStageWindow();
  const voiced = useVoiced();
  const space = useRef<HTMLDivElement>(null);
  const [measured, setMeasured] = useState<MeasuredSpace | undefined>(undefined);
  const [meaningWidths, setMeaningWidths] = useState<readonly number[]>([]);
  const [shown, setShown] = useState<readonly Syllable[]>([]);

  useLayoutEffect(() => {
    const element = space.current;
    if (element === null) return;
    const measure = () => {
      const { clientWidth: width, clientHeight: room } = element;
      if (width > 0)
        setMeasured((last) => (sameSpace(last, { width, room }) ? last : { width, room }));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const fitted = (room: number, width: number) =>
    fit({
      syllables,
      width,
      room,
      largest: largest * scale,
      largestInTwoRows: largestInTwoRows * scale,
      smallest: smallest * scale,
      firstRow,
      look,
      breaksForMeanings,
      meanings: meanings && {
        widths: meaningWidths,
        gap: meaningGap,
        height: meaningHeight * scale,
      },
    });
  const line = measured && fitted(measured.room, measured.width);
  const isShown = line !== undefined;
  const openings = openingParts(shown, syllables);

  useLayoutEffect(() => {
    if (isShown) setShown(syllables);
  }, [isShown, syllables]);

  const spare =
    centred && measured !== undefined && line !== undefined
      ? Math.max(0, measured.room - line.height)
      : 0;
  const ballRests = restsAtEnd && ride?.phase === "home";

  return (
    <div
      {...voiced}
      ref={space}
      data-slot="stage-words"
      className="relative min-w-0 flex-1"
      style={{ minHeight: measured && fitted(0, measured.width).height }}
    >
      <p lang="th" className="sr-only">
        {thai}
      </p>
      <p className="sr-only">{spokenTones(syllables)}</p>
      {meanings !== undefined && (
        <>
          <ul aria-label="Word meanings" className="sr-only">
            {spokenWords(syllables).map((word, index) => (
              <li key={index}>
                {`${word.map(({ soundSpelling }) => soundSpelling).join("-")}: ${meanings[index] ?? ""}`}
              </li>
            ))}
          </ul>
          <TextRuler
            texts={meanings}
            className={marked === undefined ? meaningType : markedType}
            onWidths={setMeaningWidths}
          />
        </>
      )}
      {line !== undefined && (
        <div
          ref={ride?.phrase}
          aria-hidden="true"
          data-slot="tone-syllables"
          data-ride={ride?.phase}
          className="absolute inset-x-0 flex flex-col font-sound font-semibold transition-none **:transition-none"
          style={{ top: spare / 2, rowGap: line.gap }}
        >
          {line.rows.map(({ from, to, size }) => (
            <WordRow
              key={from}
              syllables={syllables.slice(from, to)}
              size={size}
              ride={ride}
              isFirst={from === 0 && !ballRests}
              restsAtEnd={ballRests && to === syllables.length}
              openings={openings.slice(from, to)}
              firstWord={spokenWords(syllables.slice(0, from)).length}
              onWord={onWord}
              litWord={litWord}
              meanings={
                meanings && {
                  ...meaningsOf(syllables, { from, to }, meanings, meaningWidths, marked),
                  scale,
                }
              }
            />
          ))}
          {ride !== undefined && line.rows[0] !== undefined && (
            <RidingBall ride={ride} size={line.rows[0].size} />
          )}
        </div>
      )}
    </div>
  );
}

export interface WordRowProps {
  syllables: readonly Syllable[];
  size: PhraseSize;
  ride?: BallRide | undefined;
  /** Whether the line starts here, which is where the ring waits. */
  isFirst?: boolean;
  /** Whether the ball rests at the end of this row. */
  restsAtEnd?: boolean;
  /** For each syllable, its part in the opening. A syllable without one stands there at once. */
  openings?: readonly (OpeningPart | undefined)[];
  meanings?: RowMeanings | undefined;
  /** Which word of the line stands first in this row. */
  firstWord?: number;
  onWord?: ((word: number) => void) | undefined;
  litWord?: number | undefined;
}

export interface RowMeanings {
  readonly texts: readonly string[];
  /** The width of each text in px. A wide one moves the next word on. */
  readonly widths: readonly number[];
  /** Whether each text stands out. */
  readonly marks?: readonly boolean[];
  /** How much larger than usual the learner reads text. */
  readonly scale: number;
}

/** One row of words on one baseline over their strokes. It never wraps. */
export function WordRow({
  syllables,
  size,
  ride,
  isFirst = true,
  restsAtEnd = false,
  openings,
  meanings,
  firstWord = 0,
  onWord,
  litWord,
}: WordRowProps) {
  const starts = wordStarts(syllables);
  const words = spokenWords(syllables);
  const extra = meanings === undefined ? [] : extraSpace(syllables, size.word, meanings.widths);
  return (
    <div
      data-slot="stage-row"
      className="isolate flex items-start font-sound font-semibold whitespace-nowrap"
      style={{
        ...toneLineStyle(size, gaps),
        paddingBottom: meanings && meaningHeight * meanings.scale,
      }}
    >
      {syllables.map((syllable, index) => (
        <span
          key={`${index} ${syllable.tone} ${syllable.soundSpelling}`}
          data-slot="stage-syllable"
          className="relative block shrink-0"
          style={{
            marginRight:
              syllable.joinsNext || index === syllables.length - 1
                ? undefined
                : `calc(${gaps.word}em + ${extra[starts.filter((start) => start <= index).length - 1] ?? 0}px)`,
          }}
        >
          <ToneSyllable
            syllable={syllable}
            joinsPrevious={syllables[index - 1]?.joinsNext === true}
            size={size}
            gaps={gaps}
            ride={ride}
            isFirst={isFirst && index === 0}
            isRest={restsAtEnd && index === syllables.length - 1}
            opening={openings?.[index]}
          />
          {onWord !== undefined && starts.includes(index) && (
            <WordButton
              isLit={litWord === firstWord + starts.indexOf(index)}
              onClick={() => onWord(firstWord + starts.indexOf(index))}
              width={lineWidth(words[starts.indexOf(index)] ?? []) * size.word}
              height={
                size.rowHeight + (meanings === undefined ? 0 : meaningHeight * meanings.scale)
              }
            />
          )}
          {meanings !== undefined && starts.includes(index) && (
            <span
              data-slot="word-meaning"
              className={cn(
                "absolute left-0 text-center font-interface text-muted-foreground motion-safe:animate-meaning-in",
                meanings.marks?.[starts.indexOf(index)] === true
                  ? cn(markedType, "text-foreground")
                  : meaningType,
              )}
              style={{
                top: size.rowHeight + meaningTop * meanings.scale,
                width: lineWidth(words[starts.indexOf(index)] ?? []) * size.word,
              }}
            >
              {meanings.texts[starts.indexOf(index)]}
            </span>
          )}
        </span>
      ))}
    </div>
  );
}

interface WordButtonProps {
  readonly isLit: boolean;
  readonly onClick: () => void;
  /** The size of the word with its meaning, in px. */
  readonly width: number;
  readonly height: number;
}

/** Lies over a word and says it. Its tint stands behind the letters, which keep their colours. */
function WordButton({ isLit, onClick, width, height }: WordButtonProps) {
  const style = { width: width + 12, height: height + 8 };
  return (
    <>
      <button
        type="button"
        tabIndex={-1}
        data-slot="word-button"
        data-lit={isLit}
        onMouseDown={keepFocus}
        onClick={onClick}
        className="peer/word absolute -top-1 -left-1.5 z-10 cursor-pointer"
        style={style}
      />
      <span
        className="absolute -top-1 -left-1.5 -z-10 rounded-xl transition-colors duration-120 peer-hover/word:bg-foreground/6 peer-data-[lit=true]/word:bg-secondary"
        style={style}
      />
    </>
  );
}

const gaps = { word: lineWordGap, join: lineJoinGap } as const;
const meaningType = "text-ui-md font-normal";
/** The type of a meaning that stands out. */
export const markedType = "text-ui-md font-medium";
const meaningGap = 14;
const meaningTop = 10;
const meaningHeight = 32;

/** Where each word starts among the syllables. */
function wordStarts(syllables: readonly Syllable[]): readonly number[] {
  return syllables.flatMap((_syllable, index) =>
    syllables[index - 1]?.joinsNext === true ? [] : [index],
  );
}

/** How much farther than usual the next word stands from each word, because its meaning is wide. */
function extraSpace(
  syllables: readonly Syllable[],
  word: number,
  widths: readonly number[],
): readonly number[] {
  const usual = wordAdvances(syllables, word, { widths: [], gap: 0 });
  return wordAdvances(syllables, word, { widths, gap: meaningGap }).map(
    (advance, index) => advance - (usual[index] ?? advance),
  );
}

/** The meanings of the words in one row. */
function meaningsOf(
  syllables: readonly Syllable[],
  { from, to }: RowPart,
  texts: readonly string[],
  widths: readonly number[],
  marked: ReadonlySet<number> | undefined,
): Omit<RowMeanings, "scale"> {
  const first = spokenWords(syllables.slice(0, from)).length;
  const last = first + spokenWords(syllables.slice(from, to)).length;
  return {
    texts: texts.slice(first, last),
    widths: widths.slice(first, last),
    marks: texts.slice(first, last).map((_text, place) => marked?.has(first + place) === true),
  };
}

interface RowPart {
  readonly from: number;
  readonly to: number;
}

interface MeasuredSpace {
  readonly width: number;
  readonly room: number;
}

/** The syllables that are not in `shown` at the same place, as a line of their own that opens. */
function openingParts(
  shown: readonly Syllable[],
  syllables: readonly Syllable[],
): readonly (OpeningPart | undefined)[] {
  const isNew = syllables.map(
    ({ soundSpelling, tone }, index) =>
      shown[index]?.soundSpelling !== soundSpelling || shown[index].tone !== tone,
  );
  const of = isNew.filter(Boolean).length;
  return isNew.map((opens, index) =>
    opens ? { index: isNew.slice(0, index).filter(Boolean).length, of } : undefined,
  );
}

function sameSpace(last: MeasuredSpace | undefined, next: MeasuredSpace): boolean {
  return last?.width === next.width && last.room === next.room;
}
