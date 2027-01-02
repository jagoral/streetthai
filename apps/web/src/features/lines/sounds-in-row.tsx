import type { Syllable } from "@streetthai/content";
import { Fragment } from "react";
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
      className={cn("sounds-row", isQuiet && "text-ui-note leading-5.5")}
    >
      {wordsOfLine(syllables).map((word, index) => (
        <span key={index}>
          {word.map(({ soundSpelling, tone, ownScale }, part) => {
            place += 1;
            return (
              <Fragment key={part}>
                {part > 0 && "-"}
                <span
                  data-said={place === saidAt ? "" : undefined}
                  className={cn(
                    ownScale !== undefined && "font-interface",
                    !isQuiet && (ownScale === undefined ? toneText[tone] : "text-foreground"),
                    place === saidAt &&
                      "relative after:absolute after:-bottom-[0.28em] after:left-1/2 after:size-1.75 after:-translate-x-1/2 after:rounded-full after:bg-foreground",
                  )}
                >
                  {soundSpelling}
                </span>
              </Fragment>
            );
          })}
        </span>
      ))}
    </span>
  );
}
