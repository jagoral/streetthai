import { toneStrokePoint, type Tone } from "@streetthai/ui";

export interface TrailStep {
  /** What a screen reader calls it, such as “Step 2, Can I?”. */
  readonly name: string;
  readonly tone: Tone;
}

/** The strokes of the steps as one line at the top of a page. All lengths are in px. */
export interface Trail {
  readonly width: number;
  readonly height: number;
  /** Where the stroke of each step starts, and how wide it is. */
  readonly starts: readonly number[];
  readonly stroke: number;
  /** The thin curves between two strokes. */
  readonly links: readonly string[];
  /** Strokes and links as one path, for the ball to roll along. */
  readonly path: string;
  /** How far along `path` each stroke starts and ends, as shares of its length. */
  readonly stops: readonly TrailStops[];
}

export interface TrailStops {
  readonly start: number;
  readonly end: number;
}

/** The lengths of the strokes, in px. */
export interface TrailSize {
  readonly stroke: number;
  readonly gap: number;
  readonly high: number;
}

export const usualTrail: TrailSize = { stroke: 26, gap: 8, high: 12 };

/** Joins the strokes of the steps into one line. */
export function trailOf(
  tones: readonly Tone[],
  { stroke: strokeWide, gap, high }: TrailSize = usualTrail,
): Trail {
  const drawn = tones.map((tone, index) => {
    const from = index * (strokeWide + gap);
    const at = (progress: number): Spot => {
      const { x, y } = toneStrokePoint(tone, progress);
      return { x: from + x * strokeWide, y: y * high };
    };
    return { from, at };
  });
  let path = "";
  const links: string[] = [];
  const lengths: TrailStops[] = [];
  let along = 0;
  for (const [index, { at }] of drawn.entries()) {
    const start = at(0);
    const before = drawn[index - 1]?.at(1);
    if (before === undefined) path += `M${start.x} ${start.y}`;
    else {
      const bend = gap * 0.625;
      const curve = `C${before.x + bend} ${before.y} ${start.x - bend} ${start.y} ${start.x} ${start.y}`;
      links.push(`M${before.x} ${before.y}${curve}`);
      path += curve;
      along += lengthOf((share) => ({
        x: before.x + (start.x - before.x) * share,
        y: before.y + (start.y - before.y) * share * share * (3 - 2 * share),
      }));
    }
    path += curveOf(at);
    const end = along + lengthOf(at);
    lengths.push({ start: along, end });
    along = end;
  }
  return {
    width: tones.length * strokeWide + (tones.length - 1) * gap,
    height: high,
    starts: drawn.map(({ from }) => from),
    stroke: strokeWide,
    links,
    path,
    stops: lengths.map(({ start, end }) => ({ start: start / along, end: end / along })),
  };
}

const parts = 16;

interface Spot {
  readonly x: number;
  readonly y: number;
}

function lengthOf(at: (share: number) => Spot): number {
  let length = 0;
  for (let part = 1; part <= parts; part += 1) {
    const [one, other] = [at((part - 1) / parts), at(part / parts)];
    length += Math.hypot(other.x - one.x, other.y - one.y);
  }
  return length;
}

/** A stroke from where the path stands. Its control point follows from the point half way. */
function curveOf(at: (progress: number) => Spot): string {
  const [start, half, end] = [at(0), at(0.5), at(1)];
  const control = { x: 2 * half.x - (start.x + end.x) / 2, y: 2 * half.y - (start.y + end.y) / 2 };
  return `Q${control.x} ${control.y} ${end.x} ${end.y}`;
}
