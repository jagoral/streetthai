import type { Syllable } from "@streetthai/content";
import {
  phraseSizes,
  toneStrokePath,
  toneStrokePoint,
  type PhraseSize,
  type PhraseSizeName,
  type Tone,
} from "@streetthai/ui";
import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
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
  /** The ball that rides these strokes. Leave it out for a phrase that has no clip. */
  ride?: BallRide | undefined;
  /** What the line belongs to, by which it travels to the next screen (`tuneOf`). */
  tune?: string | undefined;
}

/**
 * A phrase as ch.06 tone syllables: each Sound Spelling syllable in its tone colour (mid is ink)
 * stands above its tone stroke. The words share one baseline; the strokes are as high as the voice. Syllables that join the next one form one
 * hyphenated word. Rows break between words; a word breaks after a hyphen only when it is wider than
 * a row at every size. With a `ride`, a ring waits on the first stroke until the clip sounds, then the
 * ball rides: strokes ahead dim and fill as it passes, and the words never move.
 */
export function ToneSyllables({
  syllables,
  size: largest = "phrase",
  ride,
  tune,
}: ToneSyllablesProps) {
  const voiced = useVoiced();
  const ownContainer = useRef<HTMLDivElement>(null);
  const container = ride?.phrase ?? ownContainer;
  const phrase = wordsOfLine(syllables);
  const [measured, setMeasured] = useState<PhraseSizeName | undefined>(undefined);
  const sizeName = measured ?? fittingSize(estimatedWidths(phrase), typicalRowWidth, largest);
  const size = phraseSizes[sizeName];

  useLayoutEffect(() => {
    const element = container.current;
    if (element === null) return;
    const fit = () => {
      const rowWidth = Number.parseFloat(getComputedStyle(element).width);
      if (!(rowWidth > 0)) return;
      const widths = measuredWidths(element);
      const steady = fittingSize(widths, rowWidth - measuringSlack, largest);
      setMeasured((current) =>
        current === steady ? current : fittingSize(widths, rowWidth, largest),
      );
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(element);
    for (const text of element.querySelectorAll(syllableText)) observer.observe(text);
    return () => observer.disconnect();
  }, [container, largest, syllables]);

  return (
    <div
      {...voiced}
      ref={container}
      data-slot="tone-syllables"
      data-tune={tune}
      data-size={sizeName}
      data-ride={ride?.phase}
      className="relative flex min-w-0 flex-wrap items-start font-sound font-semibold transition-none **:transition-none"
      style={{
        columnGap: `${wordGap}em`,
        fontSize: size.word,
        lineHeight: `${size.wordLineHeight}px`,
      }}
    >
      {phrase.map((word, wordIndex) => (
        <span key={wordIndex} data-slot="tone-word" className="flex min-w-0 flex-wrap items-start">
          {word.map((syllable, syllableIndex) => (
            <ToneSyllable
              key={syllableIndex}
              syllable={syllable}
              joinsPrevious={syllableIndex > 0}
              size={size}
              gaps={phraseGaps}
              ride={ride}
              isFirst={wordIndex === 0 && syllableIndex === 0}
            />
          ))}
        </span>
      ))}
      {ride !== undefined && <RidingBall ride={ride} size={size} />}
    </div>
  );
}

export interface ToneGaps {
  /** The space after a word, and after a syllable that joins the next one, in em. */
  readonly word: number;
  readonly join: number;
}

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

/** One Sound Spelling syllable above its tone stroke. */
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
  const { tone, soundSpelling, joinsNext } = syllable;
  const startInset = strokeInset(joinsPrevious ? gaps.join : gaps.word, size);
  const endInset = strokeInset(joinsNext ? gaps.join : gaps.word, size);
  const hyphenWidth = joinsNext ? gaps.join * size.word : 0;
  const filling = ride?.phase === "leaving" || ride?.phase === "riding";

  return (
    <span
      data-tone={tone}
      className={cn("relative block shrink-0 whitespace-nowrap", toneText[tone])}
      style={{ height: size.rowHeight }}
    >
      <span
        data-slot="tone-syllable-text"
        className={cn("relative block", opening !== undefined && "motion-safe:animate-words-rise")}
        style={{ top: size.wordsTop }}
      >
        {soundSpelling}
        {joinsNext && (
          <span aria-hidden="true" className="relative inline-block" style={{ width: hyphenWidth }}>
            <span className="absolute bottom-[0.23em] left-1/2 -ml-[0.097em] h-[0.085em] w-[0.194em] rounded-full bg-muted-foreground" />
          </span>
        )}
      </span>
      <svg
        aria-hidden="true"
        data-slot="tone-stroke"
        viewBox="0 0 1 1"
        preserveAspectRatio="none"
        className={cn(
          "absolute overflow-visible",
          opening !== undefined && "motion-safe:animate-line-draw",
        )}
        style={{
          ...(opening && drawingTime(opening)),
          top: size.strokesTop,
          left: startInset,
          width: `calc(100% - ${startInset + endInset + hyphenWidth}px)`,
          height: size.high,
        }}
        fill="none"
        stroke="currentColor"
        strokeWidth={size.stroke}
        strokeLinecap="round"
      >
        <path
          d={toneStrokePath(tone)}
          vectorEffect="non-scaling-stroke"
          className={cn(filling && "opacity-75 dark:opacity-56")}
        />
        {ride !== undefined && (
          <path
            data-slot="tone-fill"
            vectorEffect="non-scaling-stroke"
            className={cn(!filling && "hidden")}
          />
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
      <span className="sr-only">{` ${tone} tone`}</span>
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
const phraseGaps: ToneGaps = { word: wordGap, join: joinGap };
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
): PhraseSizeName {
  const wordWidths = phrase.map((word) => word.reduce((total, width) => total + width, 0));
  const fits = (widths: readonly number[], name: PhraseSizeName) =>
    widths.every((width) => width * phraseSizes[name].word <= rowWidth);
  const candidates = sizesUpTo(largest).filter(
    (name) =>
      name !== "phrase" || rowCount(wordWidths, rowWidth / phraseSizes[name].word) <= maxPhraseRows,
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
