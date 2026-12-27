import { prefersReducedMotion } from "../../lib/reduced-motion.ts";
import { cn } from "../../lib/utils.ts";
import { keepFocus } from "../../stage/stage-keys.ts";
import type { FromMemory } from "./use-from-memory.ts";

export interface FromMemoryLinkProps {
  readonly memory: FromMemory;
  /** Hears the press before the words go or come back. */
  readonly onPress: () => void;
  readonly className?: string;
}

/** Hides the words of an order, so that the Learner says it from memory, and shows them again. */
export function FromMemoryLink({ memory, onPress, className }: FromMemoryLinkProps) {
  return (
    <button
      type="button"
      data-slot="from-memory"
      onMouseDown={keepFocus}
      onClick={() => {
        onPress();
        memory.toggle();
        if (!memory.isAsking) showWhatToDo();
      }}
      className={cn(
        "ml-auto text-ui-md text-muted-foreground underline underline-offset-4 hover:text-foreground",
        className,
      )}
    >
      {memory.isAsking ? "Show the words" : "Say it from memory"}
    </button>
  );
}

/** The head of the slip says what to do. A long order may have pushed it out of sight. */
function showWhatToDo(): void {
  document
    .querySelector('[data-slot="order-head"]')
    ?.scrollIntoView({ block: "nearest", behavior: prefersReducedMotion() ? "instant" : "smooth" });
}
