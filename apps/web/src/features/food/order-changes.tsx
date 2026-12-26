import type { DishSentence, OrderChange, OrderChangeId } from "@streetthai/content";
import { inWholeNames } from "../../lib/in-whole-names.ts";
import { cn } from "../../lib/utils.ts";
import { keepFocus } from "../../stage/stage-keys.ts";

interface OrderChangesProps {
  readonly changes: readonly OrderChange[];
  readonly chosen: readonly OrderChange[];
  readonly onToggle: (id: OrderChangeId) => void;
  readonly className?: string;
}

/** The ways to have the dish cooked differently. A press adds what to say, and a second one takes it back. */
export function OrderChanges({ changes, chosen, onToggle, className }: OrderChangesProps) {
  if (changes.length === 0) return null;
  return (
    <div
      role="group"
      aria-label="Change your order"
      className={cn("flex flex-wrap gap-2", className)}
    >
      {changes.map(({ id, name }) => {
        const isOn = chosen.some((change) => change.id === id);
        return (
          <button
            key={id}
            type="button"
            aria-pressed={isOn}
            onMouseDown={keepFocus}
            onClick={() => onToggle(id)}
            className="min-h-11 rounded-full border border-border bg-card px-4 text-ui-md font-medium text-card-foreground transition-[scale,background-color,color] duration-120 ease-settle active:scale-97 motion-reduce:active:scale-100 aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground forced-colors:aria-pressed:outline-2"
          >
            {!isOn && <span aria-hidden="true">+ </span>}
            {name}
            {isOn && <span aria-hidden="true"> ×</span>}
          </button>
        );
      })}
    </div>
  );
}

interface SaidAfterProps {
  /** What is said before the change: the order, and the changes chosen before this one. */
  readonly first: readonly DishSentence[];
  readonly change: OrderChange;
}

/** Stands over the words of a change: the order comes first, and then what the words mean. */
export function SaidAfter({ first, change }: SaidAfterProps) {
  return (
    <div className="flex flex-col gap-1 pb-1 text-ui-lead text-pretty lg:gap-0 lg:pb-0 lg:text-ui-md tall:gap-1 tall:pb-1 tall:text-ui-lead">
      <p>
        <span className="text-muted-foreground">First: </span>
        <span className="font-sound font-semibold">{first.map(spelled).join(", ")}</span>
      </p>
      <p>
        <span className="text-muted-foreground">Then: </span>
        <span className="font-semibold">{change.meaning}</span>
      </p>
    </div>
  );
}

function spelled({ syllables }: DishSentence): string {
  const words = syllables.map(
    ({ soundSpelling, joinsNext }) => soundSpelling + (joinsNext ? "-" : " "),
  );
  return inWholeNames(words.join("").trimEnd());
}
