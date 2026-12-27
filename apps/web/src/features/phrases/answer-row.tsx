import { useState } from "react";
import { cn } from "../../lib/utils.ts";
import { PlayGlyph } from "../steps/step-player.tsx";
import { ColouredWords, useAnswerLine, type AnswerRowProps } from "./answer-line.tsx";
import { LineRowParts, lineRowClassName } from "./line-row.tsx";

/**
 * What the Learner can say to the question that is large, under its strokes: how it sounds and
 * what it means. A tap plays it in its place. A very low screen has room for one of the two: what it means,
 * and after the tap how it sounds.
 */
export function AnswerRow({ answer, voice }: AnswerRowProps) {
  const shown = useAnswerLine({ answer, voice });
  const isPlaying = shown?.playback.status === "playing";
  const [wasPlayed, setPlayed] = useState(false);
  if (isPlaying && !wasPlayed) setPlayed(true);
  if (shown === undefined) return null;
  const { line, sentence, label, playback } = shown;
  const isSoundAlone = wasPlayed && line !== undefined;
  return (
    <button
      type="button"
      data-slot="answer-row"
      data-practice=""
      aria-label={label}
      onClick={playback.toggle}
      className={cn(
        "mb-5 scroll-mb-56 compact:-mt-0.5 compact:mb-3 [@media(max-height:659px)]:-mt-1.5 [@media(max-height:659px)]:mb-2",
        lineRowClassName,
      )}
    >
      <LineRowParts
        label="You can say"
        isYours
        sentence={
          <span className="flex flex-wrap gap-x-3">
            {line !== undefined && (
              <span
                className={cn(
                  "flex flex-wrap gap-x-[0.4em] font-sound font-medium",
                  !isSoundAlone && "[@media(max-height:659px)]:hidden",
                )}
              >
                <ColouredWords syllables={line.syllables} />
              </span>
            )}{" "}
            <span className={cn(isSoundAlone && "[@media(max-height:659px)]:hidden")}>
              {sentence}
            </span>
          </span>
        }
        sign={<PlayGlyph sounds={isPlaying} className="size-5" />}
      />
    </button>
  );
}
