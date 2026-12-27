import { lineSize } from "@streetthai/ui";
import { cn } from "../../lib/utils.ts";
import { keepFocus } from "../../stage/stage-keys.ts";
import { useStageWindow } from "../../stage/stage-window.ts";
import { WordRow } from "../../stage/stage-words.tsx";
import { PlayGlyph } from "../steps/step-player.tsx";
import { ColouredWords, useAnswerLine, type AnswerRowProps } from "./answer-line.tsx";

/**
 * What the Learner can say to the question that is large on a desktop, under its strokes, or beside its
 * title in a low window: how it sounds and what it means. A click plays it in its place.
 * Its words have their strokes where the window has room, so that the large words lose very little for them.
 */
export function StageAnswer({ answer, voice }: AnswerRowProps) {
  const { or, ...first } = answer;
  if (or === undefined)
    return <StageAnswerButton answer={first} voice={voice} label="You can say" />;
  return (
    <div data-slot={answerSlot} className="-ml-3.5 flex min-w-0 items-baseline">
      <StageAnswerButton answer={first} voice={voice} label="You can say" isPart />
      <StageAnswerButton answer={or} voice={voice} label="or" isPart />
    </div>
  );
}

interface StageAnswerButtonProps extends AnswerRowProps {
  label: string;
  /** Whether it is one of two, whose frame is the slot. */
  isPart?: boolean;
}

function StageAnswerButton({ label: before, isPart = false, ...props }: StageAnswerButtonProps) {
  const shown = useAnswerLine(props);
  const { width, height, scale } = useStageWindow();
  const showsStrokes = width >= (isPart ? 1280 : 1200) && height >= 780;
  if (shown === undefined) return null;
  const { line, sentence, label, playback } = shown;
  return (
    <div className={cn("shrink-0", !isPart && "-ml-3.5")}>
      <button
        type="button"
        data-slot={isPart ? undefined : answerSlot}
        data-practice=""
        aria-label={label}
        onMouseDown={keepFocus}
        onClick={playback.toggle}
        className={cn(
          "flex min-h-11 w-fit max-w-full items-baseline gap-3.5 rounded-[22px] px-3.5 text-left text-ui-lead transition-colors duration-120 ease-settle hover:bg-muted grand:text-ui-lead-lg",
          showsStrokes ? "py-1" : "py-2",
        )}
      >
        <span className="shrink-0 text-ui-sm text-muted-foreground grand:text-ui-md">{before}</span>
        <span className="flex min-w-0 flex-wrap gap-x-3.5">
          {line !== undefined &&
            (showsStrokes ? (
              <span className="-mb-2">
                <WordRow
                  syllables={line.syllables}
                  size={lineSize((width < 1800 ? 18 : 22) * scale)}
                />
              </span>
            ) : (
              <span
                className={cn(
                  "flex flex-wrap gap-x-[0.4em] font-sound font-medium",
                  isPart && "max-[1279px]:hidden",
                )}
              >
                <ColouredWords syllables={line.syllables} />
              </span>
            ))}
          <span>{sentence}</span>
        </span>
        <PlayGlyph
          sounds={playback.status === "playing"}
          className={cn("size-5 shrink-0", showsStrokes ? "mt-1 self-start" : "self-center")}
        />
      </button>
    </div>
  );
}

/** The `data-slot` of the row, which goes when another line is large. */
export const answerSlot = "answer-row";
