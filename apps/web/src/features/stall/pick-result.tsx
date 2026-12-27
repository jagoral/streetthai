import { isLowScreen } from "./stall-frame.tsx";
import type { StallHeard } from "./stall-run.ts";

export interface PickResultProps {
  heard: StallHeard;
}

/** Whether the last pick was right, and what the answer of the seller means for the Learner. */
export function PickResult({ heard: { picked, question, after } }: PickResultProps) {
  if (picked === undefined && after === undefined) return null;
  return (
    <p className="pt-2 text-ui-md text-muted-foreground [@media(height<39rem)]:pt-1">
      {picked !== undefined && (
        <span className="font-medium text-foreground">
          {picked === question?.right ? "Right." : `Not quite. You chose “${picked}”.`}
        </span>
      )}{" "}
      <span className={isLowScreen() ? "sr-only" : undefined}>{after}</span>
    </p>
  );
}
