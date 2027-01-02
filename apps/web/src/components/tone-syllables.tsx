import type { Syllable } from "@streetthai/content";
import {
  phraseSizes,
  toneStrokePath,
  toneStrokePoint,
  type PhraseSize,
  type PhraseSizeName,
  type Tone,
  lineJoinGap,
  soundWidth,
} from "@streetthai/ui";
import { Fragment, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { cn } from "../lib/utils.ts";
import type { BallRide } from "../ride/use-ball-ride.ts";
import { useVoiced } from "./device-marks.tsx";

/** The colour of a tone in words and strokes. */
export const toneText = {
  mid: "text-tone-mid",
  low: "text-tone-low",
  falling: "text-tone-falling",
  high: "text-tone-high",
  rising: "text-tone-rising",
} as const satisfies Record<Tone, string>;

/** How pale a stroke is while the ball rides and has not filled it yet. It keeps a contrast of 3 to 1. */
export const strokeAhead = "opacity-75 dark:opacity-56";

/**
 * The hyphen after a syllable of a large line whose syllables are placed one by one, `lineJoinGap` apart. It takes
 * no space of its own, and it stands as high as in every other line.
 */
export function LineHyphen() {
  return <span aria-hidden="true" className="tone-hyphen" style={lineHyphenStyle} />;
}

/** The syllables of a line, word by word. */
export function wordsOfLine(syllables: readonly Syllable[]): Syllable[][] {
  const grouped: Syllable[][] = [];
  let current: Syllable[] = [];
  for (const syllable of syllables) {
    current.push(syllable);
    if (!syllable.joinsNext) {
      grouped.push(current);
      current = [];
    }
  }
  if (current.length > 0) grouped.push(current);
  return grouped;
}

export interface ToneSyllablesProps {
  syllables: readonly Syllable[];
  /** The largest size the phrase may take. It steps down until every word fits a row. */
  size?: PhraseSizeName;
  /** How many rows the largest size may take, two by default. With more it steps down. */
  rows?: number;
  /** The size that the screen has worked out itself, and the width that breaks the rows. It replaces `size`. */
  fitted?: FittedPhrase | undefined;
  /** The ball that rides these strokes. Leave it out for a phrase that has no clip. */
  ride?: BallRide | undefined;
  /** Whether a ring waits on the first stroke, as on the one line of several that a screen offers. */
  ring?: boolean;
  /** What the line belongs to, by which it travels to the next screen (`tuneOf`). */
  tune?: string | undefined;
  /**
   * The meaning of each word, under the middle of its strokes, so that it belongs to all its syllables. It needs
   * `fitted`, which knows their widths.
   */
  meanings?: MeaningsUnder | undefined;
}

export interface MeantRow {
  /** Where the row starts and ends among the words, the end not included. */
  readonly from: number;
  readonly to: number;
  /** Where its meanings start, in px. */
  readonly meaningTop: number;
  readonly height: number;
}

export interface MeaningsUnder {
  readonly texts: readonly string[];
  /** Where each word and its meaning stand. */
  readonly places: readonly MeaningPlace[];
  /** The row of each word. */
  readonly rows: readonly MeantRow[];
  /** The type of the texts. */
  readonly className: string;
}

export interface MeaningPlace {
  /** The least width of the word in px, so that its meaning keeps its space to the next one. */
  readonly minWidth?: number;
  /** Where the meaning starts from the start of its word, in px. Without it, it stands under the middle. */
  readonly left?: number;
  /** The width of a meaning in two rows, in px. */
  readonly width?: number;
}

export interface FittedPhrase {
  /** Leave it out for a line that keeps the size of its list. */
  readonly size?: PhraseSize;
  readonly width: number | undefined;
  /** The words that start a row, where the width alone would break the rows somewhere else. */
  readonly starts?: readonly number[] | undefined;
}

/**
 * A phrase as ch.06 tone syllables: each Sound Spelling syllable in its tone colour (mid is ink)
 * stands above its tone stroke. The words share one baseline; the strokes are as high as the voice. Syllables that join the next one form one
 * hyphenated word. Rows break between words; a word breaks after a hyphen only when it is wider than
 * a row at every size, and its meaning then stands under the last of its rows. With a `ride`, a ring waits on
 * the first stroke until the clip sounds, then the ball rides: strokes ahead dim and fill as it passes, and the
 * words never move.
 */
export function ToneSyllables({
  syllables,
  size: largest = "phrase",
  rows = maxPhraseRows,
  fitted,
  ride,
  ring = true,
  tune,
  meanings,
}: ToneSyllablesProps) {
  const voiced = useVoiced();
  const ownContainer = useRef<HTMLDivElement>(null);
  const container = ride?.phrase ?? ownContainer;
  const phrase = wordsOfLine(syllables);
  const [measured, setMeasured] = useState<PhraseSizeName | undefined>(undefined);
  const sizeName = measured ?? fittingSize(estimatedWidths(phrase), typicalRowWidth, largest, rows);
  const size = fitted?.size ?? phraseSizes[sizeName];
  const isFitted = fitted?.size !== undefined;

  useLayoutEffect(() => {
    const element = container.current;
    if (element === null || isFitted) return;
    const fit = () => {
      const rowWidth = Number.parseFloat(getComputedStyle(element).width);
      if (!(rowWidth > 0)) return;
      const widths = measuredWidths(element);
      const steady = fittingSize(widths, rowWidth - measuringSlack, largest, rows);
      setMeasured((current) =>
        current === steady ? current : fittingSize(widths, rowWidth, largest, rows),
      );
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(element);
    for (const text of element.querySelectorAll(syllableText)) observer.observe(text);
    return () => observer.disconnect();
  }, [container, isFitted, largest, rows, syllables]);

  return (
    <div
      {...voiced}
      ref={container}
      data-slot="tone-syllables"
      data-tune={tune}
      data-size={isFitted ? size.word : sizeName}
      data-ride={ride?.phase}
      className="tone-line transition-none **:transition-none"
      style={{ ...toneLineStyle(size, phraseGaps), maxWidth: fitted?.width }}
    >
      {phrase.map((word, wordIndex) => {
        const row = meanings?.rows.find(({ to }) => wordIndex < to);
        const { minWidth, left, width } = meanings?.places[wordIndex] ?? {};
        return (
          <Fragment key={wordIndex}>
            {wordIndex > 0 &&
              (row?.from === wordIndex || fitted?.starts?.includes(wordIndex) === true) && (
                <span className="basis-full" />
              )}
            <span
              data-slot="tone-word"
              className={row && "relative"}
              style={
                row && {
                  minWidth,
                  marginBottom: row.height - size.rowHeight,
                }
              }
            >
              {word.map((syllable, syllableIndex) => (
                <ToneSyllable
                  key={syllableIndex}
                  syllable={syllable}
                  joinsPrevious={syllableIndex > 0}
                  size={size}
                  gaps={phraseGaps}
                  ride={ride}
                  isFirst={ring && wordIndex === 0 && syllableIndex === 0}
                />
              ))}
              {row !== undefined && (
                <span
                  data-slot="word-meaning"
                  className={cn(
                    "absolute text-center font-interface font-normal text-foreground",
                    left === undefined && "inset-x-0",
                    meanings?.className,
                    width === undefined ? "whitespace-nowrap" : "leading-4.5 short:leading-4.5",
                  )}
                  style={{ top: `calc(100% - ${size.rowHeight - row.meaningTop}px)`, left, width }}
                >
                  {meanings?.texts[wordIndex]}
                </span>
              )}
            </span>
          </Fragment>
        );
      })}
      {ride !== undefined && <RidingBall ride={ride} size={size} />}
    </div>
  );
}

export interface ToneGaps {
  /** The space after a word, and after a syllable that joins the next one, in em. */
  readonly word: number;
  readonly join: number;
}

/**
 * The style of the element around a line of `ToneSyllable`s: the type of the words, and the lengths that
 * the class `tone-syllable` lays each word and stroke out with. The lengths stand here once, so a syllable
 * adds little to a page that holds hundreds of them.
 */
export function toneLineStyle(size: PhraseSize, gaps: ToneGaps): ToneLineStyle {
  return {
    fontSize: size.word,
    lineHeight: `${size.wordLineHeight}px`,
    "--line-row": `${size.rowHeight}px`,
    "--line-words-top": `${size.wordsTop}px`,
    "--line-strokes-top": `${size.strokesTop}px`,
    "--line-high": `${size.high}px`,
    "--line-stroke": `${size.stroke}px`,
    "--line-word-gap": `${gaps.word}em`,
    "--line-join-gap": `${gaps.join}em`,
  };
}

export type ToneLineStyle = CSSProperties & Readonly<Record<`--line-${string}`, string>>;

export interface ToneSyllableProps {
  syllable: Syllable;
  joinsPrevious: boolean;
  size: PhraseSize;
  gaps: ToneGaps;
  ride: BallRide | undefined;
  isFirst: boolean;
  /** Whether the ball rests at the end of this stroke, as after a price that was heard right. */
  isRest?: boolean;
  /**
   * Which part of the line this syllable is, when its stroke draws itself as the line opens. Only its
   * first value counts, so a syllable opens once.
   */
  opening?: OpeningPart | undefined;
}

export interface OpeningPart {
  readonly index: number;
  readonly of: number;
}

/**
 * One Sound Spelling syllable above its tone stroke. An element around it needs the `toneLineStyle` of the
 * same size and gaps.
 */
export function ToneSyllable({
  syllable,
  joinsPrevious,
  size,
  gaps,
  ride,
  isFirst,
  isRest = false,
  opening: firstOpening,
}: ToneSyllableProps) {
  const [opening] = useState(firstOpening);
  const { tone, soundSpelling, joinsNext, ownScale } = syllable;
  const startInset = strokeInset(joinsPrevious ? gaps.join : gaps.word, size);
  const endInset = strokeInset(joinsNext ? gaps.join : gaps.word, size);
  const hyphenWidth = joinsNext ? gaps.join * size.word : 0;
  const filling = ride?.phase === "leaving" || ride?.phase === "riding";

  return (
    <span
      data-tone={tone}
      data-own={ownScale === undefined ? undefined : ""}
      data-joined={joinsPrevious ? "" : undefined}
      data-joins={joinsNext ? "" : undefined}
      className="tone-syllable"
    >
      <span data-slot="tone-syllable-text" className={opening && "motion-safe:animate-words-rise"}>
        {ownScale === undefined ? (
          soundSpelling
        ) : (
          <span
            dir="auto"
            className="inline-block text-center font-interface font-medium"
            style={{
              fontSize: `${ownScale}em`,
              width: `${soundWidth(soundSpelling) / ownScale}em`,
            }}
          >
            {soundSpelling}
          </span>
        )}
        {joinsNext && <span aria-hidden="true" className="tone-hyphen" />}
      </span>
      <svg
        aria-hidden="true"
        data-slot="tone-stroke"
        viewBox="0 0 1 1"
        preserveAspectRatio="none"
        className={opening && "motion-safe:animate-line-draw"}
        style={opening && drawingTime(opening)}
      >
        <path d={toneStrokePath(tone)} className={filling ? strokeAhead : undefined} />
        {ride !== undefined && (
          <path data-slot="tone-fill" className={filling ? undefined : "hidden"} />
        )}
      </svg>
      {ride !== undefined && isFirst && (
        <WaitingRing
          ride={ride}
          size={size}
          left={startInset}
          top={size.strokesTop + toneStrokePoint(tone, 0).y * size.high}
        />
      )}
      {isRest && (
        <span
          aria-hidden="true"
          data-slot="resting-ball"
          className="pointer-events-none absolute z-10 rounded-full bg-foreground"
          style={{
            marginLeft: -size.ball / 2,
            marginTop: -size.ball / 2,
            left: `calc(100% - ${endInset + hyphenWidth}px)`,
            top: size.strokesTop + toneStrokePoint(tone, 1).y * size.high,
            width: size.ball,
            height: size.ball,
            boxShadow: `0 0 0 ${size.ballEdge}px var(--background)`,
          }}
        />
      )}
      {ownScale === undefined && <span className="sr-only">{` ${tone} tone`}</span>}
    </span>
  );
}

export interface RidingBallProps {
  ride: BallRide;
  size: Pick<PhraseSize, "ball" | "ballEdge">;
}

/** The ball that rides the strokes. It belongs in the element that `ride.phrase` points at. */
export function RidingBall({ ride, size }: RidingBallProps) {
  return (
    <span
      ref={ride.ball}
      aria-hidden="true"
      data-slot="ball"
      className={cn(
        "pointer-events-none absolute top-0 left-0 rounded-full bg-foreground forced-colors:bg-[CanvasText]",
        !ride.ballIsOut && "hidden",
        ride.phase !== "riding" && "z-10",
      )}
      style={{
        width: size.ball,
        height: size.ball,
        boxShadow:
          ride.phase === "riding" ? `0 0 0 ${size.ballEdge}px var(--background)` : undefined,
      }}
    />
  );
}

const wordGap = 0.36;
const joinGap = 0.215;
export const phraseGaps: ToneGaps = { word: wordGap, join: joinGap };
const strokeClearance = 2;
const lineDrawTime = 300;
const syllableText = '[data-slot="tone-syllable-text"]';
const measuringSlack = 1;
const typicalRowWidth = 312;
const typicalLetterWidth = 0.6;
const maxPhraseRows = 2;

interface WaitingRingProps {
  ride: BallRide;
  size: PhraseSize;
  left: number;
  top: number;
}

function WaitingRing({ ride, size, left, top }: WaitingRingProps) {
  const place = { left, top, width: size.ring, height: size.ring };
  return (
    <>
      {ride.phase === "waiting" && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -translate-1/2 rounded-full border-2 border-muted-foreground opacity-0 motion-safe:animate-ring-pulse"
          style={place}
        />
      )}
      <span
        aria-hidden="true"
        data-slot="ring"
        className={cn(
          "pointer-events-none absolute -translate-1/2 rounded-full border-foreground bg-background",
          ride.ballIsOut && "hidden",
        )}
        style={{ ...place, borderWidth: size.ringLine }}
      />
      {ride.handle !== undefined && (
        <span
          {...ride.handle}
          aria-hidden="true"
          data-slot="ball-handle"
          className="absolute z-20 size-13 -translate-1/2 touch-none rounded-full select-none"
          style={{ left, top }}
          onClick={(event) => event.stopPropagation()}
        />
      )}
    </>
  );
}

function drawingTime({ index, of }: OpeningPart): CSSProperties {
  const share = lineDrawTime / of;
  return { animationDelay: `${index * share}ms`, animationDuration: `${share}ms` };
}

function strokeInset(gap: number, size: PhraseSize): number {
  return Math.max(0, (size.stroke + strokeClearance - gap * size.word) / 2);
}

function fittingSize(
  phrase: readonly (readonly number[])[],
  rowWidth: number,
  largest: PhraseSizeName,
  rows: number,
): PhraseSizeName {
  const wordWidths = phrase.map((word) => word.reduce((total, width) => total + width, 0));
  const fits = (widths: readonly number[], name: PhraseSizeName) =>
    widths.every((width) => width * phraseSizes[name].word <= rowWidth);
  const candidates = sizesUpTo(largest).filter(
    (name) => name !== "phrase" || rowCount(wordWidths, rowWidth / phraseSizes[name].word) <= rows,
  );
  return (
    candidates.find((name) => fits(wordWidths, name)) ??
    candidates.find((name) => name !== "phrase" && fits(phrase.flat(), name)) ??
    "list"
  );
}

function sizesUpTo(largest: PhraseSizeName): readonly PhraseSizeName[] {
  const names = ["phrase", "long", "list"] as const satisfies readonly PhraseSizeName[];
  return names.slice(names.indexOf(largest));
}

function rowCount(wordWidths: readonly number[], rowWidth: number): number {
  let rows = 1;
  let used = 0;
  for (const width of wordWidths) {
    const next = used === 0 ? width : used + wordGap + width;
    if (used > 0 && next > rowWidth) rows += 1;
    used = used > 0 && next > rowWidth ? width : next;
  }
  return rows;
}

function measuredWidths(container: HTMLElement): readonly (readonly number[])[] {
  return [...container.querySelectorAll('[data-slot="tone-word"]')].map((word) =>
    [...word.querySelectorAll(syllableText)].map((text) => {
      const { width, fontSize } = getComputedStyle(text);
      return Number.parseFloat(width) / Number.parseFloat(fontSize);
    }),
  );
}

function estimatedWidths(phrase: readonly (readonly Syllable[])[]): readonly (readonly number[])[] {
  return phrase.map((word) =>
    word.map(
      ({ soundSpelling, joinsNext }) =>
        soundSpelling.normalize("NFD").replace(/\p{M}/gu, "").length * typicalLetterWidth +
        (joinsNext ? joinGap : 0),
    ),
  );
}

const lineHyphenStyle: CSSProperties & Record<"--line-join-gap", string> = {
  "--line-join-gap": `${lineJoinGap}em`,
  marginRight: `-${lineJoinGap}em`,
};
