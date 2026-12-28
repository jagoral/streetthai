import type { DishSentence } from "@streetthai/content";
import { SpelledLine } from "../../components/spelled-line.tsx";
import { useVoiced } from "../../components/device-marks.tsx";
import { spokenTones } from "../../lib/spoken-tones.ts";

export interface QuietWordsProps {
  readonly sentence: DishSentence;
}

/**
 * What a wish says, in the colours of its tones and without strokes and meanings, so that an order with several of them
 * stays calm. Learn to say it shows each of them in full.
 */
export function QuietWords({ sentence: { syllables, thai } }: QuietWordsProps) {
  const voiced = useVoiced();
  return (
    <div {...voiced} data-slot="quiet-words">
      <p lang="th" className="sr-only">
        {thai}
      </p>
      <p className="sr-only">{spokenTones(syllables)}</p>
      <p
        aria-hidden="true"
        className="flex flex-wrap gap-x-[0.42em] font-sound text-[1.375rem] leading-[1.35] font-semibold lg:text-[1.625rem] lg:roomy:text-[1.75rem] lg:grand:text-[2.5rem]"
      >
        <SpelledLine syllables={syllables} />
      </p>
    </div>
  );
}
