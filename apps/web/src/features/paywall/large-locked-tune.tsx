import { toneStrokePath } from "@streetthai/ui";
import { useVoiced } from "../../components/device-marks.tsx";
import type { OfferLead } from "./offer-lead.ts";
import { rem } from "./stage-parts.tsx";

export interface LargeLockedTuneProps {
  strokes: OfferLead["strokes"];
  /** The box of the strokes, their line and the space between two of them, in frame px. */
  width: number;
  height: number;
  line: number;
  gap: number;
  /** The widest one syllable with its space may be. */
  widest?: number;
}

/** A locked phrase on a desktop without its words: one grey stroke per syllable, all equally wide. */
export function LargeLockedTune({
  strokes,
  width,
  height,
  line,
  gap,
  widest = Number.POSITIVE_INFINITY,
}: LargeLockedTuneProps) {
  const voiced = useVoiced();
  const step = Math.min((width + gap) / strokes.length, widest);
  return (
    <svg
      {...voiced}
      aria-hidden="true"
      data-slot="locked-tune"
      viewBox={`0 0 ${width} ${height}`}
      className="min-w-0 overflow-visible stroke-stroke-locked"
      style={{ width: rem(width), height: rem(height), strokeWidth: rem(line) }}
      fill="none"
      strokeLinecap="round"
    >
      {strokes.map(({ tone }, index) => (
        <path
          key={index}
          d={toneStrokePath(tone)}
          transform={`translate(${index * step + line / 2} ${line / 2 - toneTop * (height - line)}) scale(${step - gap - line} ${height - line})`}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  );
}

const toneTop = 0.04;
