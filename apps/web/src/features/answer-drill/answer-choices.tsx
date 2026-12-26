import { CheckIcon } from "./check-icon.tsx";
import { CloseIcon } from "../../components/close-icon.tsx";
import { cn } from "../../lib/utils.ts";
import { choicesName, nowPick } from "./answers-words.ts";

export interface AnswerChoicesProps {
  /** The id of the line over them, which names them until it holds the result. */
  labelledBy: string | undefined;
  choices: readonly string[];
  answer: string;
  pick: string | undefined;
  /** Whether they are dim because the answer was not heard yet. */
  isWaiting: boolean;
  onPick: (meaning: string) => void;
}

/**
 * The meanings to pick from on a phone, one under the other. After a wrong pick, two of them say whose they are. A
 * low screen then shows only these two, so that the Learner can compare them without scrolling.
 */
export function AnswerChoices({
  labelledBy,
  choices,
  answer,
  pick,
  isWaiting,
  onPick,
}: AnswerChoicesProps) {
  return (
    <div
      role="group"
      aria-labelledby={labelledBy}
      aria-label={labelledBy === undefined ? choicesName : undefined}
      className="flex shrink-0 flex-col gap-2.5 pb-5"
    >
      {choices.map((meaning) => {
        const state = choiceState(meaning, answer, pick, isWaiting);
        const { spoken, said } = choiceWords[state];
        return (
          <button
            key={meaning}
            type="button"
            data-result={state}
            aria-label={`${meaning}${spoken}`}
            aria-disabled={state !== "live"}
            onClick={state === "live" ? () => onPick(meaning) : undefined}
            className={cn(
              "flex min-h-16 min-w-0 scroll-mt-4 scroll-mb-40 items-center justify-between gap-3 rounded-3xl px-5 py-2 text-left [@media(height<43.5rem)]:min-h-13 [@media(height<43.5rem)]:py-1 text-ui-lead font-medium transition-[background-color,color,opacity,scale] duration-200 ease-settle select-none @max-[15rem]:flex-col-reverse @max-[15rem]:items-start @max-[15rem]:justify-center forced-colors:outline-1",
              looks[state],
              state === "out" && pick !== answer && "[@media(height<43.5rem)]:hidden",
            )}
          >
            <span className="flex min-w-0 flex-col text-balance">
              {said !== "" && (
                <span
                  className={cn(
                    "text-ui-sm font-normal",
                    state === "picked" && "text-muted-foreground",
                  )}
                >
                  {said}
                </span>
              )}
              {meaning}
            </span>
            {state === "right" && <CheckIcon />}
            {state === "picked" && <CloseIcon className="size-5 shrink-0 text-muted-foreground" />}
          </button>
        );
      })}
    </div>
  );
}

/** Tells a screen reader that the choices, which waited for the answer, can be picked now. */
export function PickNow({ mayPick }: PickNowProps) {
  return (
    <p role="status" className="sr-only">
      {mayPick && nowPick}
    </p>
  );
}

export interface PickNowProps {
  mayPick: boolean;
}

export type ChoiceState = keyof typeof choiceWords;

export function choiceState(
  meaning: string,
  answer: string,
  pick: string | undefined,
  isWaiting: boolean,
): ChoiceState {
  if (pick === undefined) return isWaiting ? "dim" : "live";
  if (meaning === answer) return "right";
  return meaning === pick ? "picked" : "out";
}

/** What each state says to a screen reader after the meaning, and over it in small type. */
export const choiceWords = {
  dim: { spoken: "", said: "" },
  live: { spoken: "", said: "" },
  right: { spoken: " Correct answer", said: "The answer" },
  picked: { spoken: " Your pick, not right", said: "You picked" },
  out: { spoken: "", said: "" },
} as const;

const looks = {
  dim: "bg-card text-card-foreground opacity-65",
  live: "bg-card text-card-foreground active:scale-98 active:bg-muted motion-reduce:active:scale-100",
  right: "bg-secondary text-secondary-foreground",
  picked: "bg-card text-card-foreground",
  out: "bg-card text-muted-foreground",
} as const satisfies Record<ChoiceState, string>;
