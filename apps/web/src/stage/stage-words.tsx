import type { Syllable } from "@streetthai/content";
import { fitLine, lineJoinGap, lineWordGap, type LineLook } from "@streetthai/ui";
import { useLayoutEffect, useRef, useState } from "react";
import { RidingBall, ToneSyllable } from "../components/tone-syllables.tsx";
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
  smallest,
  firstRow,
  look = "stage",
  ride,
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
      ...(smallest === undefined ? {} : { smallest: smallest * scale }),
      firstRow,
      look,
    });
  const line = measured && fitted(measured.room, measured.width);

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
          className="absolute inset-x-0 top-0 flex flex-col font-sound font-semibold transition-none **:transition-none"
          style={{ rowGap: line.gap }}
        >
          {line.rows.map(({ from, to, size }) => (
            <div
              key={from}
              data-slot="stage-row"
              className="flex items-start whitespace-nowrap"
              style={{ fontSize: size.word, lineHeight: `${size.wordLineHeight}px` }}
            >
              {syllables.slice(from, to).map((syllable, index) => (
                <span
                  key={from + index}
                  className="block shrink-0"
                  style={{
                    marginRight:
                      syllable.joinsNext || from + index === to - 1 ? undefined : `${gaps.word}em`,
                  }}
                >
                  <ToneSyllable
                    syllable={syllable}
                    joinsPrevious={index > 0 && syllables[from + index - 1]?.joinsNext === true}
                    size={size}
                    gaps={gaps}
                    ride={ride}
                    isFirst={from + index === 0}
                    opening={{ index: from + index, of: syllables.length }}
                  />
                </span>
              ))}
            </div>
          ))}
          {ride !== undefined && line.rows[0] !== undefined && (
            <RidingBall ride={ride} size={line.rows[0].size} />
          )}
        </div>
      )}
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
