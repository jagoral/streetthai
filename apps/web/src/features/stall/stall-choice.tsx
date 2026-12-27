import type { ReactNode } from "react";
import { cn } from "../../lib/utils.ts";
import { KeyHint } from "../../stage/stage-controls.tsx";
import { unlessDoubleTap } from "../answer-drill/missed-answers.tsx";

export interface StallChoiceProps {
  /** The key that picks it on a desktop. */
  hint?: string | undefined;
  isOff: boolean;
  /** How it looks while it is off: one that waits stands out more than one that is ruled out. */
  isRuledOut?: boolean;
  isCentred?: boolean;
  onClick: () => void;
  children: ReactNode;
}

/** One of the choices under what the Learner wants. It keeps the focus while it is off. */
export function StallChoice({
  hint,
  isOff,
  isRuledOut = false,
  isCentred = false,
  onClick,
  children,
}: StallChoiceProps) {
  return (
    <button
      type="button"
      aria-disabled={isOff}
      onClick={isOff ? undefined : unlessDoubleTap(onClick)}
      className={cn(
        "flex min-h-14 min-w-0 items-center justify-between gap-3 rounded-3xl bg-card px-4.5 py-2 text-left text-ui-lead text-card-foreground touch-control transition-[background-color,opacity,scale] duration-200 ease-settle [@media(height<39rem)]:min-h-11.5 [@media(height<39rem)]:py-1 forced-colors:outline-1",
        isCentred && "justify-center px-2 text-center",
        isOff
          ? isRuledOut
            ? "text-muted-foreground"
            : "opacity-65"
          : "active:scale-98 active:bg-muted motion-reduce:active:scale-100",
      )}
    >
      <span className="min-w-0">{children}</span>
      {hint !== undefined && !isOff && <KeyHint>{hint}</KeyHint>}
    </button>
  );
}
