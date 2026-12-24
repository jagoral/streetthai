import type { Syllable } from "@streetthai/content";
import { toneStrokePath, type Tone } from "@streetthai/ui";
import { useVoiced } from "../components/device-marks.tsx";

export interface TuneStrokesProps {
  syllables: readonly Syllable[];
  /** The width of one syllable, the height of the mark and its line, in frame px. */
  step: number;
  height: number;
  line: number;
}

/** The bare tone strokes of a line as one small mark, every syllable equally wide. */
export function TuneStrokes({ syllables, step, height, line }: TuneStrokesProps) {
  const voiced = useVoiced();
  const width = step * syllables.length;
  const each = (width + gap) / syllables.length;
  const high = height - line;
  return (
    <svg
      {...voiced}
      aria-hidden="true"
      data-slot="tune"
      viewBox={`0 0 ${width} ${height}`}
      className="shrink-0 overflow-visible"
      style={{ width: `${width / 16}rem`, height: `${height / 16}rem` }}
      fill="none"
      strokeWidth={line}
      strokeLinecap="round"
    >
      {syllables.map(({ tone }, index) => (
        <path
          key={index}
          d={toneStrokePath(tone)}
          transform={`translate(${index * each + line / 2} ${line / 2 - high * 0.04}) scale(${Math.max(6, each - gap - line)} ${high})`}
          vectorEffect="non-scaling-stroke"
          className={toneStroke[tone]}
        />
      ))}
    </svg>
  );
}

/** The colour of a tone's stroke. */
export const toneStroke = {
  mid: "stroke-tone-mid",
  low: "stroke-tone-low",
  falling: "stroke-tone-falling",
  high: "stroke-tone-high",
  rising: "stroke-tone-rising",
} as const satisfies Record<Tone, string>;

const gap = 3;
