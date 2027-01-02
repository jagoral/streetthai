import { actionClassName } from "../../components/action-class.ts";
import { cn } from "../../lib/utils.ts";
import { TakenNote, useFocusAfterSwap } from "../lines/taken-note.tsx";
import { useLearnNext } from "../lines/use-learner-lines.tsx";

export interface LearnTheseNextProps {
  /** The lines of the Topic that the Learner does not have yet, in their order. */
  ids: readonly string[];
  className?: string;
}

/** Brings all lines of a Topic that are still new into the talks, in their order, one or two at a time. */
export function LearnTheseNext({ ids, className }: LearnTheseNextProps) {
  const { lines, takeAll, undoAll } = useLearnNext();
  const waiting = new Set(lines.ids);
  const isTaken = ids.every((id) => waiting.has(id));
  const { row, swapping } = useFocusAfterSwap(isTaken);
  const isOnlyOneByOne = ids.every((id) => lines.taken.includes(id));
  return (
    <div
      ref={row}
      data-slot="learn-these-next"
      className={cn("flex min-h-15 flex-wrap items-center", className)}
    >
      {isTaken ? (
        <TakenNote
          undoName="Undo: learn these lines next"
          onUndo={isOnlyOneByOne ? undefined : swapping(() => undoAll(ids))}
        >
          {ids.length === 1 ? "Your next talk brings it." : "Your next talks bring them."}
        </TakenNote>
      ) : (
        <button
          type="button"
          onClick={swapping(() => takeAll(ids))}
          className={cn(actionClassName, "bg-primary text-primary-foreground lg:w-fit lg:px-8")}
        >
          Learn these lines next
        </button>
      )}
    </div>
  );
}
