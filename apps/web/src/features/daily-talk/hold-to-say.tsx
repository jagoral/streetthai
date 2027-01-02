import type { SpokenLine } from "@streetthai/content";
import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { cn } from "../../lib/utils.ts";
import { useStageKeys } from "../../stage/stage-keys.ts";
import { timeHeld } from "./held-press.ts";
import {
  pressRun,
  readyRun,
  speechOf,
  type PressAction,
  type PressRun,
  type SayEvent,
} from "./press-run.ts";
import { browserClock, eachFrame, type TalkClock } from "./talk-clock.ts";

export type { SayEvent } from "./press-run.ts";

export interface HoldToSayProps {
  /** What the Learner says. Its recording tells how short is too short. */
  line: SpokenLine;
  /**
   * Whether this turn was too short once already, so the page shows that it was. The next time is `unsaid`, and the
   * talk goes on. Set it back with the next turn.
   */
  wasTooShort: boolean;
  /** Says "hold or tap" under "Speak". */
  hasHint?: boolean;
  /** What stands on the button until somebody speaks, in the place of "Speak". */
  label?: ReactNode;
  clock?: TalkClock;
  onEvent: (event: SayEvent) => void;
}

/**
 * The round button with which the Learner speaks into their own room: hold it and speak, or tap, speak and tap. Both
 * always work. It listens to nobody and counts only the time. A screen reader, a switch and Enter tap it, and Space
 * holds it as a finger does, wherever on the page the focus is.
 */
export function HoldToSay({
  line,
  wasTooShort,
  hasHint = false,
  label = "Speak",
  clock = browserClock,
  onEvent,
}: HoldToSayProps) {
  const run = useRef<PressRun>(readyRun);
  const isFinger = useRef(false);
  const latest = useRef(onEvent);
  const how = useId();
  const [isSpeaking, setIsSpeaking] = useState(false);
  const speech = useMemo(() => speechOf(line), [line]);

  useEffect(() => {
    latest.current = onEvent;
  }, [onEvent]);

  const act = useCallback(
    (action: PressAction, ago = 0) => {
      const now = clock.now() - ago;
      const next = pressRun(run.current, { action, now, speech, wasTooShort });
      ({ run: run.current } = next);
      setIsSpeaking(next.run.type === "speaking");
      if (next.event !== undefined) latest.current(next.event);
    },
    [clock, speech, wasTooShort],
  );

  useEffect(
    () => () => {
      if (run.current.type === "ready") return;
      run.current = readyRun;
      latest.current({ type: "readyAgain" });
    },
    [],
  );

  useEffect(() => {
    if (!isSpeaking) return;
    const listening = new AbortController();
    const { signal } = listening;
    const stop = () => act("stop");
    const hide = () => document.hidden && stop();
    document.addEventListener("visibilitychange", hide, { signal });
    window.addEventListener("pagehide", stop, { signal });
    window.addEventListener("blur", stop, { signal });
    const endFrames = eachFrame(clock, () => act("frame"));
    return () => {
      listening.abort();
      endFrames();
    };
  }, [act, clock, isSpeaking]);

  useStageKeys({ " ": () => act("down") });

  useEffect(() => {
    if (!isSpeaking) return;
    const letGo = (event: KeyboardEvent) => event.key === " " && act("up");
    window.addEventListener("keyup", letGo);
    return () => window.removeEventListener("keyup", letGo);
  }, [act, isSpeaking]);

  return (
    <button
      type="button"
      data-slot="hold-to-say"
      data-speaking={isSpeaking ? "" : undefined}
      aria-describedby={how}
      onContextMenu={(event) => event.preventDefault()}
      onPointerDown={(event) => {
        if (!event.isPrimary || event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        isFinger.current = true;
        act("down", timeHeld(event.nativeEvent));
      }}
      onPointerUp={(event) => event.isPrimary && act("up")}
      onPointerCancel={() => {
        isFinger.current = false;
        act("stop");
      }}
      onClick={({ detail }) => {
        const isOfFinger = detail !== 0 && isFinger.current;
        isFinger.current = false;
        if (!isOfFinger) act("press");
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter" && event.repeat) event.preventDefault();
        if (event.key !== " ") return;
        event.preventDefault();
        if (!event.repeat) act("down");
      }}
      onKeyUp={(event) => event.key === " " && event.preventDefault()}
      className={cn(roundClassName, "touch-none", isSpeaking && "before:scale-[1.1667]")}
    >
      <span className="relative">
        {isSpeaking ? "Done" : label}
        {!isSpeaking && hasHint && (
          <span
            aria-hidden="true"
            className="mt-0.5 block text-[min(0.78125rem,13.5px)]/[1.2] font-normal"
          >
            hold or tap
          </span>
        )}
      </span>
      <span id={how} hidden>
        Double tap, say it, and double tap again.
      </span>
    </button>
  );
}

/** The look of the round button, also where it only says "Done". */
export const roundClassName =
  "relative isolate flex size-24 shrink-0 items-center justify-center rounded-full text-center text-[min(1.25rem,28px)]/[1.2] font-medium text-primary-foreground touch-control select-none before:absolute before:inset-0 before:-z-10 before:rounded-full before:bg-primary before:transition-[scale] before:duration-160 before:ease-settle active:before:scale-96 motion-reduce:before:transition-none forced-colors:before:border";
