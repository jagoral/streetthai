import { cn } from "../../lib/utils.ts";

export interface EndLineProps {
  /** What ends or begins here, as a full sentence. */
  children: string;
  /** What Next leads to, or `undefined` when there is nothing to say about it. */
  next?: string | undefined;
  className?: string;
}

/** Says beside the player that a Scene or a Build-up begins or ends with what is open, and what follows. */
export function EndLine({ children, next, className }: EndLineProps) {
  return (
    <p data-slot="end-line" className={cn("text-ui-md", className)}>
      {children}
      {next !== undefined && (
        <>
          {" "}
          <span className="inline-block text-ui-sm text-muted-foreground">Next: {next}</span>
        </>
      )}
    </p>
  );
}
