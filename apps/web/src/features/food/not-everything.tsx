import { cn } from "../../lib/utils.ts";
import { notEverything } from "./dish-words.ts";

interface NotEverythingProps {
  readonly className?: string;
}

/**
 * What the app cannot tell somebody about a dish. It is small and quiet and stands after everything a Learner came
 * for, but always in the page itself, never behind a tap.
 */
export function NotEverything({ className }: NotEverythingProps) {
  return (
    <p className={cn("text-ui-sm text-pretty text-muted-foreground", className)}>{notEverything}</p>
  );
}
