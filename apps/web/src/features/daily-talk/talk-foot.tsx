import type { SpokenLine } from "@streetthai/content";
import { useState, type ReactNode } from "react";
import { actionClassName } from "../../components/action-class.ts";
import { cn } from "../../lib/utils.ts";
import { HoldToSay, roundClassName, type SayEvent } from "./hold-to-say.tsx";
import type { TalkClock } from "./talk-clock.ts";
import { TalkIcon, type TalkIconName } from "./talk-icon.tsx";

/** What the hand of the Learner does on a screen. Two turns have every button in the same place. */
export type TalkFootProps = TurnFoot | StepFoot | ChoiceFoot;

/** The Learner's turn: the round button, help on its left, and the way out of speaking on its right. */
export interface TurnFoot {
  form: "turn";
  line: SpokenLine;
  /**
   * `aloud` has "Speak". `quietly` has "Done" and "I can talk now", after "I can't talk here". `never` has only "Done",
   * for somebody who never wants to be asked.
   */
  speaking: "aloud" | "quietly" | "never";
  /** Give `slower` from the moment the whole line stands there, and nothing where there is no help. */
  help?: "help" | "slower" | undefined;
  /** Whether this turn was too short once already, as in `HoldToSay`. */
  wasTooShort: boolean;
  /** The turn is over and its line sounds. The buttons keep their look and their places, and none of them answers. */
  isOver?: boolean;
  /** Says "hold or tap" under "Speak". */
  hasHint?: boolean;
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
  onEvent: (event: StepFootEvent) => void;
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
  help,
  wasTooShort,
  isOver = false,
  hasHint = false,
  clock,
  onEvent,
}: TurnFoot) {
  const [isSpeaking, setIsSpeaking] = useState(false);

  function hear(event: SayEvent) {
    setIsSpeaking(event.type === "began");
    onEvent(event);
  }

  return (
    <div
      data-slot="talk-foot"
      data-form="turn"
      inert={isOver}
      onContextMenu={(event) => event.preventDefault()}
      className="grid min-h-45 shrink-0 touch-control grid-cols-[1fr_112px_1fr] items-start justify-items-center px-3 pt-1.5 pb-[max(26px,env(safe-area-inset-bottom,0px))]"
    >
      <SideSlot isAway={isSpeaking}>
        {help === "help" && (
          <SideButton icon="help" onPress={() => onEvent({ type: "help" })}>
            Help
          </SideButton>
        )}
        {help === "slower" && (
          <SideButton icon="slower" onPress={() => onEvent({ type: "slower" })}>
            Slower
          </SideButton>
        )}
      </SideSlot>
      {speaking === "aloud" ? (
        <HoldToSay
          line={line}
          wasTooShort={wasTooShort}
          hasHint={hasHint}
          onEvent={hear}
          {...(clock && { clock })}
        />
      ) : (
        <button type="button" onClick={() => onEvent({ type: "done" })} className={roundClassName}>
          Done
        </button>
      )}
      <SideSlot isAway={isSpeaking}>
        {speaking === "aloud" && (
          <SideButton icon="quiet" onPress={() => onEvent({ type: "canTalk", canTalk: false })}>
            I can't talk here
          </SideButton>
        )}
        {speaking === "quietly" && (
          <SideButton icon="talk" onPress={() => onEvent({ type: "canTalk", canTalk: true })}>
            I can talk now
          </SideButton>
        )}
      </SideSlot>
    </div>
  );
}

interface SideSlotProps {
  isAway: boolean;
  children: ReactNode;
}

function SideSlot({ isAway, children }: SideSlotProps) {
  return <div className={cn("w-full", isAway && "invisible")}>{children}</div>;
}

interface SideButtonProps {
  icon: TalkIconName;
  onPress: () => void;
  children: string;
}

function SideButton({ icon, onPress, children }: SideButtonProps) {
  return (
    <button
      type="button"
      onClick={onPress}
      className="group mx-auto flex min-w-14 touch-control flex-col items-center gap-1.5 pt-5 text-center text-[min(0.9375rem,24px)]/[1.27]"
    >
      <span className="talk-lift flex size-14 items-center justify-center rounded-full bg-card transition-[scale] duration-120 ease-settle group-active:scale-96 motion-reduce:group-active:scale-100 forced-colors:border">
        <TalkIcon name={icon} className={icon === "help" ? "size-7.5" : "size-6.5"} />
      </span>
      {children}
    </button>
  );
}

function Step({ go, other, onEvent }: StepFoot) {
  return (
    <div data-slot="talk-foot" data-form="step" className={barClassName}>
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
          className={cn(actionClassName, "talk-edge bg-card text-card-foreground")}
        >
          {answer}
        </button>
      ))}
    </div>
  );
}

export interface QuietButtonProps {
  onPress: () => void;
  /** An edge says that it is an answer, such as "Just nod". Without it, it is a small way beside the main one. */
  isAnswer?: boolean;
  className?: string;
  children: string;
}

/** A small white button of a talk, on the ground or under the wide one. */
export function QuietButton({ onPress, isAnswer = false, className, children }: QuietButtonProps) {
  return (
    <button
      type="button"
      onClick={onPress}
      className={cn(
        "flex min-h-11 items-center justify-center rounded-3xl bg-card px-4.5 py-1.5 text-center text-ui-lead text-card-foreground touch-control transition-[scale] duration-120 ease-settle active:scale-96 motion-reduce:active:scale-100 forced-colors:border",
        isAnswer ? "talk-edge" : "talk-lift",
        className,
      )}
    >
      {children}
    </button>
  );
}

const barClassName =
  "grid shrink-0 gap-2.5 px-6 pt-2 pb-[max(40px,env(safe-area-inset-bottom,0px))] compact:pb-8";
