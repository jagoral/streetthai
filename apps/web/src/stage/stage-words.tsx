import type { Syllable } from "@streetthai/content";
import { fitLine, lineJoinGap, lineWordGap, type LineLook, type PhraseSize } from "@streetthai/ui";
import { useLayoutEffect, useRef, useState } from "react";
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
 * at its smallest. Key it by the line, so that a new line opens: words rise, strokes draw themselves.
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
  const space = useRef<HTMLDivElement>(null);
  const [measured, setMeasured] = useState<MeasuredSpace | undefined>(undefined);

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
  const spare =
    centred && measured !== undefined && line !== undefined
      ? Math.max(0, measured.room - line.height)
      : 0;
  const ballRests = restsAtEnd && ride?.phase === "home";

  return (
    <div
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
              opening={{ index: from, of: syllables.length }}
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
  /** Where this row starts in the line, when the line draws itself as it opens. */
  opening?: OpeningPart;
}

/** One row of words on one baseline over their strokes. It never wraps. */
export function WordRow({
  syllables,
  size,
  ride,
  isFirst = true,
  restsAtEnd = false,
  opening,
}: WordRowProps) {
  return (
    <div
      data-slot="stage-row"
      className="flex items-start font-sound font-semibold whitespace-nowrap"
      style={{ fontSize: size.word, lineHeight: `${size.wordLineHeight}px` }}
    >
      {syllables.map((syllable, index) => (
        <span
          key={index}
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
            opening={opening && { index: opening.index + index, of: opening.of }}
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

function sameSpace(last: MeasuredSpace | undefined, next: MeasuredSpace): boolean {
  return last?.width === next.width && last.room === next.room;
}
