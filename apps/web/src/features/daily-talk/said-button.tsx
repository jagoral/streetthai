import type { SpokenLine } from "@streetthai/content";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { actionClassName } from "../../components/action-class.ts";
import { cn } from "../../lib/utils.ts";
import { ignoreHeldKey, useStageKeys } from "../../stage/stage-keys.ts";
import { saidAfter, type SayEvent } from "./said-after.ts";
import { browserClock, type TalkClock } from "./talk-clock.ts";

export interface SaidButtonProps {
  /** What the Learner says. Nobody says it in less time than its recording takes. */
  line: SpokenLine;
  /** The turn is over, so no key taps it any more. */
  isOff?: boolean;
  clock?: TalkClock;
  onEvent: (event: SayEvent) => void;
}

/**
 * The Learner says the line to the room, and taps this afterwards. It listens to nobody and knows only how long the
 * page was open. Mount it anew for each turn. Space and Enter tap it, wherever on the page the focus is.
 */
export function SaidButton({
  line,
  isOff = false,
  clock = browserClock,
  onEvent,
}: SaidButtonProps) {
  const openedAt = useRef(0);
  useLayoutEffect(() => {
    openedAt.current = clock.now();
  }, [clock]);
  return (
    <LargeKey
      isOff={isOff}
      onPress={() => onEvent(saidAfter(clock.now() - openedAt.current, line))}
    >
      {iSaidIt}
    </LargeKey>
  );
}

export const iSaidIt = "I said it aloud";

export interface LargeKeyProps {
  isOff?: boolean;
  onPress: () => void;
  children: ReactNode;
}

/** The wide button of a turn. Space and Enter tap it, wherever on the page the focus is. */
export function LargeKey({ isOff = false, onPress, children }: LargeKeyProps) {
  useStageKeys(isOff ? {} : { " ": onPress, Enter: onPress });
  return (
    <button
      type="button"
      data-slot="large-key"
      onClick={onPress}
      onKeyDown={ignoreHeldKey}
      className={cn(actionClassName, "gap-2.5 bg-primary text-primary-foreground")}
    >
      {children}
    </button>
  );
}
