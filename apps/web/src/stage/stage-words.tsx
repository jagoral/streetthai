import type { Syllable } from "@streetthai/content";
import { fitLine, lineJoinGap, lineWordGap, type LineLook, type PhraseSize } from "@streetthai/ui";
import { useLayoutEffect, useRef, useState } from "react";
import { useVoiced } from "../components/device-marks.tsx";
import { RidingBall, ToneSyllable, type OpeningPart } from "../components/tone-syllables.tsx";
import type { BallRide } from "../ride/use-ball-ride.ts";
import { useStageWindow } from "./stage-window.ts";

export interface StageWordsProps {
  syllables: readonly Syllable[];
  /** The same line in Thai script, which is what a screen reader reads. */
  thai: string;
  /** The largest word and the largest word in two rows, in frame px. */
  largest: number;
  largestInTwoRows: number;
  /** Below this word size, in frame px, the line takes two rows. */
  smallest?: number;
  /** How many syllables the first of two rows holds. */
  firstRow?: number | undefined;
  look?: LineLook;
  /** The ball that rides these strokes. Leave it out for a line that has no clip. */
  ride?: BallRide | undefined;
  /** Stands the line in the middle of its space instead of at the top. */
  centred?: boolean;
  /** Rests the ball at the end of the line instead of the ring at its start. */
  restsAtEnd?: boolean;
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
  look = "stage",
  ride,
  centred = false,
  restsAtEnd = false,
}: StageWordsProps) {
  const { scale } = useStageWindow();
  const voiced = useVoiced();
  const space = useRef<HTMLDivElement>(null);
  const [measured, setMeasured] = useState<MeasuredSpace | undefined>(undefined);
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
    fitLine({
      syllables,
      width,
      room,
      largest: largest * scale,
      largestInTwoRows: largestInTwoRows * scale,
      smallest: smallest * scale,
      firstRow,
      look,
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
}

/** One row of words on one baseline over their strokes. It never wraps. */
export function WordRow({
  syllables,
  size,
  ride,
  isFirst = true,
  restsAtEnd = false,
  openings,
}: WordRowProps) {
  return (
    <div
      data-slot="stage-row"
      className="flex items-start font-sound font-semibold whitespace-nowrap"
      style={{ fontSize: size.word, lineHeight: `${size.wordLineHeight}px` }}
    >
      {syllables.map((syllable, index) => (
        <span
          key={`${index} ${syllable.tone} ${syllable.soundSpelling}`}
          className="block shrink-0"
          style={{
            marginRight:
              syllable.joinsNext || index === syllables.length - 1 ? undefined : `${gaps.word}em`,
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
        </span>
      ))}
    </div>
  );
}

const gaps = { word: lineWordGap, join: lineJoinGap } as const;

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
