import { Tick } from "../../components/tick.tsx";
import { cn } from "../../lib/utils.ts";
import { edgePillClassName } from "./edge-pill.ts";
import { TakenNote, useFocusAfterSwap } from "./taken-note.tsx";
import { useLearnNext, useLineStanding } from "./use-learner-lines.tsx";

export interface LearnItNextProps {
  /** A line that a talk can load: a phrase, or the order of a dish. */
  id: string;
  /** Whether the promise stands beside the button. Without it the button stands among others, and says it after the tap. */
  hasPromise?: boolean;
  className?: string;
}

/**
 * What the talks do with a line: "Learn it next" brings it into the next one, and a tick says that it waits there, until
 * that talk was held. A line that somebody has said already has its tick, and one that comes back by itself has no button.
 */
export function LearnItNext({ id, hasPromise = false, className }: LearnItNextProps) {
  const { lines, take, undo } = useLearnNext();
  const standing = useLineStanding(id);
  const place = lines.taken.indexOf(id);
  const isTaken = standing === "new" && place !== -1;
  const { row, swapping } = useFocusAfterSwap(isTaken);
  return (
    <div
      ref={row}
      data-slot="learn-it-next"
      data-standing={isTaken ? "taken" : standing}
      className={cn("flex min-h-11 flex-wrap items-center gap-x-3.5 gap-y-1", className)}
    >
      {standing === "said" && (
        <p className="flex min-w-0 items-center gap-2.5 text-ui-note font-medium">
          <Tick className="size-5 shrink-0" />
          <span>You have said or picked this without Help</span>
        </p>
      )}
      {standing === "returns" && <p className={quietClassName}>Your talks bring it back.</p>}
      {isTaken && (
        <TakenNote undoName="Undo: learn it next" onUndo={swapping(() => undo(id))}>
          {place === 0 ? promise : "One of your next talks brings it."}
        </TakenNote>
      )}
      {standing === "new" && !isTaken && (
        <>
          <button type="button" onClick={swapping(() => take(id))} className={edgePillClassName}>
            <PlusIcon />
            Learn it next
          </button>
          {hasPromise && <p className={quietClassName}>{promise}</p>}
        </>
      )}
    </div>
  );
}

function PlusIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-4.5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
    >
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

const promise = "Your next talk brings it.";
const quietClassName = "text-ui-note text-muted-foreground";
