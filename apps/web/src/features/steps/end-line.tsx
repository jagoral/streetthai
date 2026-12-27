import { cn } from "../../lib/utils.ts";

export interface EndLineProps {
  /** What ends or begins here, as a full sentence. */
  children: string;
  /** What Next leads to, or `undefined` when there is nothing to say about it. */
  next?: string | undefined;
  className?: string;
}

/** Says beside the player that a Scene or a Build-up begins or ends with what is open, and what follows. Its last two words stay in one row. */
export function EndLine({ children, next, className }: EndLineProps) {
  const end = children.split(" ").slice(-2).join(" ");
  return (
    <p data-slot="end-line" className={cn("text-ui-md", className)}>
      {children.slice(0, -end.length)}
      <span className="whitespace-nowrap">{end}</span>
      {next !== undefined && <NextUp>{next}</NextUp>}
    </p>
  );
}

export interface NextUpProps {
  /** What Next leads to. */
  children: string;
  className?: string;
}

/** Says at the end of a line what Next leads to. */
export function NextUp({ children, className }: NextUpProps) {
  return (
    <>
      {" "}
      <span className={cn("inline-block text-ui-sm text-muted-foreground", className)}>
        Next: {children}
      </span>
    </>
  );
}
