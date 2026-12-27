import { politeWords, voices, type Voice } from "@streetthai/content";
import { useVoiced } from "../../components/device-marks.tsx";

export interface WhoSaysWhatProps {
  readonly voice: Voice;
  readonly onChoose: (voice: Voice) => void;
  readonly className?: string;
}

/** The polite word of the Learner as one switch that also says who says which. */
export function WhoSaysWhat({ voice, onChoose, className }: WhoSaysWhatProps) {
  const voiced = useVoiced();
  return (
    <div className={className}>
      <div
        {...voiced}
        role="group"
        aria-label="Who says which polite word"
        className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] rounded-[1.75rem] border border-border bg-card p-1"
      >
        {voices.map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={value === voice}
            onClick={() => onChoose(value)}
            className="flex min-h-11 items-center justify-center gap-1.5 rounded-full px-2 text-ui-md text-card-foreground transition-[scale,background-color] duration-120 ease-settle active:scale-97 aria-pressed:bg-secondary motion-reduce:active:scale-100 forced-colors:aria-pressed:bg-[Highlight] forced-colors:aria-pressed:text-[HighlightText]"
          >
            {value === "male" ? "Men" : "Women"} say
            <span className="font-sound font-semibold">
              {politeWords[value].syllable.soundSpelling}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
