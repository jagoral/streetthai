import type { SpokenLine } from "@streetthai/content";
import type { ReactNode } from "react";
import { actionClassName } from "../../components/action-class.ts";
import { cn } from "../../lib/utils.ts";
import { useStageKeys } from "../../stage/stage-keys.ts";
import { QuietButton } from "./quiet-button.tsx";
import type { SayEvent } from "./said-after.ts";
import { LargeKey, SaidButton } from "./said-button.tsx";
import { answerEdge } from "./talk-classes.ts";
import type { TalkClock } from "./talk-clock.ts";
import { SmallKey, TurnKeys } from "./turn-keys.tsx";

/**
 * What the hand of the Learner does on a screen. Two turns have every button in the same place. On a keyboard Space and
 * Enter tap the wide button, H is the small one on the left, and 1 and 2 choose.
 */
export type TalkFootProps = TurnFoot | StepFoot | ChoiceFoot;

/** The Learner's turn: they say the line, and tap the wide button afterwards. Help and the way out of speaking stand under it. */
export interface TurnFoot {
  form: "turn";
  line: SpokenLine;
  /**
   * `aloud` has "I said it aloud". `quietly` has "Done" and "I can talk now", after "I can't talk here". `never` has only "Done",
   * for somebody who never wants to be asked.
   */
  speaking: "aloud" | "quietly" | "never";
  /** The Learner taps one of two lines on the page, so there is no wide button. */
  chooses?: boolean;
  /** Give `slower` from the moment the whole line stands there, and nothing where there is no help. */
  help?: "help" | "slower" | undefined;
  /** The turn is over and its line sounds. The buttons keep their look and their places, and none of them answers. */
  isOver?: boolean;
  /** What stands in the place of the buttons once the turn is over. They keep their room, so nothing moves. */
  instead?: ReactNode;
  clock?: TalkClock;
  onEvent: (event: TurnFootEvent) => void;
}

export type TurnFootEvent =
  | SayEvent
  | { readonly type: "help" }
  | { readonly type: "slower" }
  /** "Done" of somebody who doesn't speak now. */
  | { readonly type: "done" }
  /** "I can't talk here" gives `false`, and "I can talk now" gives `true`. */
  | { readonly type: "canTalk"; readonly canTalk: boolean };

/** One wide button for what happens next, and perhaps one quiet way beside it. */
export interface StepFoot {
  form: "step";
  go: string;
  other?: string | undefined;
  /** A quiet way above the wide button. It keeps its place from the start, so nothing moves when it comes. */
  before?: QuietWay | undefined;
  onEvent: (event: StepFootEvent) => void;
}

export interface QuietWay {
  readonly says: string;
  readonly isThere: boolean;
  readonly onPress: () => void;
}

export interface StepFootEvent {
  readonly type: "go" | "other";
}

/** Two answers that are equally good. */
export interface ChoiceFoot {
  form: "choice";
  answers: readonly [string, string];
  onEvent: (event: ChoiceFootEvent) => void;
}

export interface ChoiceFootEvent {
  readonly type: "chose";
  readonly which: 0 | 1;
}

export function TalkFoot(props: TalkFootProps) {
  switch (props.form) {
    case "turn":
      return <Turn {...props} />;
    case "step":
      return <Step {...props} />;
    case "choice":
      return <Choice {...props} />;
  }
}

function Turn({
  line,
  speaking,
  chooses = false,
  help,
  isOver = false,
  instead,
  clock,
  onEvent,
}: TurnFoot) {
  const helps = help !== undefined && !isOver ? () => onEvent({ type: help }) : undefined;
  useStageKeys({ h: helps });

  return (
    <div
      data-slot="talk-foot"
      data-form="turn"
      inert={isOver}
      className={cn(
        "relative grid min-h-45 shrink-0 content-start px-6 pt-2 pb-[max(26px,env(safe-area-inset-bottom,0px))] lg:mx-auto lg:w-full lg:max-w-125",
        "*:transition-opacity *:duration-160 *:ease-linear",
        instead !== undefined && "*:not-data-[slot=foot-instead]:opacity-0",
        chooses && "compact:min-h-30",
      )}
    >
      {instead !== undefined && (
        <div
          data-slot="foot-instead"
          className="absolute inset-x-0 top-1.5 flex justify-center starting:opacity-0"
        >
          {instead}
        </div>
      )}
      <TurnKeys
        left={
          help !== undefined && (
            <SmallKey icon={help} onPress={() => onEvent({ type: help })}>
              {help === "help" ? "Help" : "Slower"}
            </SmallKey>
          )
        }
        right={
          speaking !== "never" && (
            <SmallKey
              icon={speaking === "aloud" ? "quiet" : "talk"}
              onPress={() => onEvent({ type: "canTalk", canTalk: speaking !== "aloud" })}
            >
              {speaking === "aloud" ? "I can't talk here" : "I can talk now"}
            </SmallKey>
          )
        }
      >
        {chooses ? undefined : speaking === "aloud" ? (
          <SaidButton line={line} isOff={isOver} onEvent={onEvent} {...(clock && { clock })} />
        ) : (
          <LargeKey isOff={isOver} onPress={() => onEvent({ type: "done" })}>
            Done
          </LargeKey>
        )}
      </TurnKeys>
    </div>
  );
}

function Step({ go, other, before, onEvent }: StepFoot) {
  useStageKeys({ Enter: () => onEvent({ type: "go" }) });
  return (
    <div data-slot="talk-foot" data-form="step" className={barClassName}>
      {before !== undefined && (
        <QuietButton
          onPress={before.onPress}
          className={cn("justify-self-center", !before.isThere && "invisible")}
        >
          {before.says}
        </QuietButton>
      )}
      <button
        type="button"
        onClick={() => onEvent({ type: "go" })}
        className={cn(actionClassName, "bg-primary text-primary-foreground")}
      >
        {go}
      </button>
      {other !== undefined && (
        <QuietButton onPress={() => onEvent({ type: "other" })} className="justify-self-center">
          {other}
        </QuietButton>
      )}
    </div>
  );
}

function Choice({ answers, onEvent }: ChoiceFoot) {
  useStageKeys({
    1: () => onEvent({ type: "chose", which: 0 }),
    2: () => onEvent({ type: "chose", which: 1 }),
  });
  return (
    <div
      data-slot="talk-foot"
      data-form="choice"
      className={cn(barClassName, "grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))]")}
    >
      {answers.map((answer, index) => (
        <button
          key={answer}
          type="button"
          onClick={() => onEvent({ type: "chose", which: index === 0 ? 0 : 1 })}
          className={cn(actionClassName, answerEdge, "bg-card text-card-foreground")}
        >
          {answer}
        </button>
      ))}
    </div>
  );
}

const barClassName =
  "grid shrink-0 gap-2.5 px-6 pt-2 pb-[max(40px,env(safe-area-inset-bottom,0px))] compact:pb-8 lg:mx-auto lg:w-full lg:max-w-125";
