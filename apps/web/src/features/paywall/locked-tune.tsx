import { toneStrokePath } from "@streetthai/ui";
import { useVoiced } from "../../components/device-marks.tsx";
import type { OfferLead } from "./offer-lead.ts";

export interface LockedTuneProps {
  strokes: OfferLead["strokes"];
}

/**
 * The tone strokes of a locked phrase in grey, without words or sound: one mark per syllable, all
 * equally wide, up to 44px each and narrower when they would not fit one row.
 */
export function LockedTune({ strokes }: LockedTuneProps) {
  const voiced = useVoiced();
  return (
    <div
      {...voiced}
      aria-hidden="true"
      data-slot="locked-tune"
      className="flex h-[34px] pt-[9.5px] text-stroke-locked"
    >
      {strokes.map(({ tone }, index) => (
        <span key={index} className="min-w-0 max-w-11 flex-1">
          <svg
            viewBox="0 0 1 1"
            preserveAspectRatio="none"
            className="ml-[min(3px,30%)] h-[16.5px] w-[max(100%-11px,40%)] overflow-visible"
            fill="none"
            stroke="currentColor"
            strokeWidth={6}
            strokeLinecap="round"
          >
            <path d={toneStrokePath(tone)} vectorEffect="non-scaling-stroke" />
          </svg>
        </span>
      ))}
    </div>
  );
}
