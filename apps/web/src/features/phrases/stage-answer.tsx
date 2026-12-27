import { keepFocus } from "../../stage/stage-keys.ts";
import { PlayGlyph } from "../steps/step-player.tsx";
import { ColouredWords, useAnswerLine, type AnswerRowProps } from "./answer-line.tsx";

/**
 * What the Learner can say to the question that is large on a desktop, under its strokes, or beside its
 * title in a low window: how it sounds and what it means. A click plays it in its place.
 */
export function StageAnswer(props: AnswerRowProps) {
  const shown = useAnswerLine(props);
  if (shown === undefined) return null;
  const { line, sentence, label, playback } = shown;
  return (
    <div className="-ml-3.5 shrink-0">
      <button
        type="button"
        data-slot={answerSlot}
        data-practice=""
        aria-label={label}
        onMouseDown={keepFocus}
        onClick={playback.toggle}
        className="flex min-h-11 w-fit max-w-full items-baseline gap-3.5 rounded-[22px] px-3.5 py-2 text-left text-ui-lead transition-colors duration-120 ease-settle hover:bg-muted grand:text-ui-lead-lg"
      >
        <span className="shrink-0 text-ui-sm text-muted-foreground grand:text-ui-md">
          You can say
        </span>
        <span className="flex min-w-0 flex-wrap gap-x-3.5">
          {line !== undefined && (
            <span className="flex flex-wrap gap-x-[0.4em] font-sound font-medium">
              <ColouredWords syllables={line.syllables} />
            </span>
          )}
          <span>{sentence}</span>
        </span>
        <PlayGlyph sounds={playback.status === "playing"} className="size-5 shrink-0 self-center" />
      </button>
    </div>
  );
}

/** The `data-slot` of the row, which goes when another line is large. */
export const answerSlot = "answer-row";
