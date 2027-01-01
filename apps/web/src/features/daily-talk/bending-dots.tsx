import type { WordLine } from "@streetthai/content";
import type { PhraseSize } from "@streetthai/ui";
import { useLayoutEffect, useState, type CSSProperties } from "react";
import { viewOf } from "../../ride/ride-view.ts";
import type { BallRide } from "../../ride/use-ball-ride.ts";
import { dotCount } from "./dots-filled.ts";

export interface BendingDotsProps {
  line: WordLine;
  ride: BallRide;
  size: PhraseSize;
  /** How far down the row stands that the dots come from, in px. */
  from: number;
  /** Changes when the words get other places. */
  layout: object;
}

/**
 * The dots that counted the time while the Learner spoke, on their way to the tone lines: they leave their row and lie
 * down along the line of each syllable, and the voice then draws it over them.
 */
export function BendingDots({ line, ride, size, from, layout }: BendingDotsProps) {
  const [places, setPlaces] = useState<readonly DotPlace[]>([]);
  const { phrase, ball } = ride;

  useLayoutEffect(() => {
    const view = viewOf({
      phrase: () => phrase.current,
      ball: () => ball.current,
      home: () => null,
    });
    if (view === undefined) return;
    const strokes = line.syllables.map((_, index) => {
      const [start, end] = [view.on(index, 0), view.on(index, 1)];
      return { index, width: Math.max(0, end.x - start.x) };
    });
    const all = strokes.reduce((sum, { width }) => sum + width, 0);
    setPlaces(
      Array.from({ length: dotCount }, (_, dot) => {
        let along = ((dot + 0.5) / dotCount) * all;
        const stroke = strokes.find(({ width }) => {
          if (along <= width) return true;
          along -= width;
          return false;
        });
        const { index, width } = stroke ?? { index: 0, width: 1 };
        const { x, y } = view.on(index, width === 0 ? 0 : along / width);
        return { x, y };
      }),
    );
  }, [ball, layout, line, phrase]);

  const dot = Math.min(largestDot, size.stroke - 1);
  return places.map(({ x, y }, index) => (
    <span
      key={index}
      aria-hidden="true"
      data-slot="bending-dot"
      className="talk-bend absolute top-0 left-0 -z-10 rounded-full bg-foreground"
      style={dotStyle({ x: x - dot / 2, y: y - dot / 2 }, index, from, dot)}
    />
  ));
}

/** The dots of the row in which they count, and their distance from middle to middle, in px. */
export const largestDot = 10;
export const dotStep = 19;

interface DotPlace {
  readonly x: number;
  readonly y: number;
}

type DotStyle = CSSProperties & Readonly<Record<"--bend-from", string>>;

function dotStyle({ x, y }: DotPlace, index: number, from: number, dot: number): DotStyle {
  const start = { x: index * dotStep + (largestDot - dot) / 2, y: from - dot / 2 };
  return {
    width: dot,
    height: dot,
    translate: `${x}px ${y}px`,
    "--bend-from": `${start.x}px ${start.y}px`,
  };
}
