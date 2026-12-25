import { cn } from "../../lib/utils.ts";
import type { NumberNote, NumberSum } from "./number-sum.ts";

export interface PriceSumProps {
  sum: NumberSum;
  /** Sets it larger, as on a desktop. */
  onStage?: boolean;
  className?: string;
}

/** How the words of a price make its amount, with a note where a Learner could take it for another
 * amount. */
export function PriceSum({
  sum: { parts, amount, note },
  onStage = false,
  className,
}: PriceSumProps) {
  return (
    <span data-slot="price-sum" className={cn("block", className)}>
      <span className={cn("block font-medium", onStage ? "text-ui-lead-lg" : "text-ui-lead")}>
        {parts} <span className="whitespace-nowrap">= {amount}</span>
      </span>
      {note !== undefined && (
        <span
          className={cn(
            "block pt-0.5 text-pretty text-muted-foreground",
            onStage ? "text-ui-md" : "text-ui-sm",
          )}
        >
          <Note note={note} amount={amount} />
        </span>
      )}
    </span>
  );
}

interface NoteProps {
  note: NumberNote;
  amount: string;
}

function Note({ note, amount }: NoteProps) {
  const said = <Sound>{note.said}</Sound>;
  switch (note.kind) {
    case "short":
      return (
        <>
          {said} is short for <Sound>{note.full}</Sound>, {amount}. The last “{note.dropped}” is
          dropped.
        </>
      );
    case "one-after":
      return (
        <>
          In {said} the “one” comes after “hundred”. It still means {amount}, not {note.notAmount}.
        </>
      );
    case "just-ones":
      return (
        <>
          Here <Sound>{note.last}</Sound> is just {note.meaning}: {said} is {amount}, not{" "}
          {note.notAmount}.
        </>
      );
  }
}

interface SoundProps {
  children: string;
}

function Sound({ children }: SoundProps) {
  return <span className="font-sound font-semibold text-foreground">{children}</span>;
}
