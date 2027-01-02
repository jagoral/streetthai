import type { Syllable } from "@streetthai/content";
import { useVoiced } from "../../components/device-marks.tsx";
import { toneText, wordsOfLine } from "../../components/tone-syllables.tsx";
import { cn } from "../../lib/utils.ts";

export interface SoundsInRowProps {
  id?: string;
  syllables: readonly Syllable[];
  /** The place of the syllable that the voice says now. A dot stands under it. */
  saidAt?: number | undefined;
  /** Sets the sounds in grey, for what somebody else says. */
  isQuiet?: boolean;
}

/**
 * The Sound Spelling of a line in a list, in the colours of its tones and without their strokes. The dot under the
 * syllable that sounds takes no room, so that the row keeps its height.
 */
export function SoundsInRow({ id, syllables, saidAt, isQuiet = false }: SoundsInRowProps) {
  let place = -1;
  return (
    <span
      id={id}
      data-slot="sounds-in-row"
      {...useVoiced()}
      className={cn(
        "flex flex-wrap gap-x-[0.28em] font-sound text-ui-lead font-semibold",
        isQuiet && "text-ui-note leading-5.5 text-muted-foreground",
      )}
    >
      {wordsOfLine(syllables).map((word, index) => (
        <span key={index} className="min-w-0">
          {word.map(({ soundSpelling, tone, ownScale }, part) => {
            place += 1;
            return (
              <span key={part}>
                {part > 0 && <span className="text-muted-foreground">-</span>}
                <span
                  data-said={place === saidAt ? "" : undefined}
                  className={cn(
                    "relative",
                    ownScale !== undefined && "font-interface",
                    !isQuiet && ownScale === undefined && toneText[tone],
                    place === saidAt &&
                      "after:absolute after:-bottom-[0.28em] after:left-1/2 after:size-1.75 after:-translate-x-1/2 after:rounded-full after:bg-foreground",
                  )}
                >
                  {soundSpelling}
                </span>
              </span>
            );
          })}
        </span>
      ))}
    </span>
  );
}
