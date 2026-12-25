import { cn } from "../../lib/utils.ts";
import type { NumberSum } from "./number-sum.ts";

export interface PriceSumProps {
  sum: NumberSum;
  /** Sets it larger, as on a desktop. */
  onStage?: boolean;
  className?: string;
}

/** How the words of a price make its amount, with the full form of a number that was said short. */
export function PriceSum({
  sum: { parts, amount, short },
  onStage = false,
  className,
}: PriceSumProps) {
  return (
    <span data-slot="price-sum" className={cn("block", className)}>
      <span className={cn("block font-medium", onStage ? "text-ui-lead-lg" : "text-ui-lead")}>
        {parts} <span className="whitespace-nowrap">= {amount}</span>
      </span>
      {short !== undefined && (
        <span
          className={cn(
            "block pt-0.5 text-pretty text-muted-foreground",
            onStage ? "text-ui-md" : "text-ui-sm",
          )}
        >
          <Sound>{short.said}</Sound> is short for <Sound>{short.full}</Sound>, {amount}. The last “
          {short.dropped}” is dropped.
        </span>
      )}
    </span>
  );
}

interface SoundProps {
  children: string;
}

function Sound({ children }: SoundProps) {
  return <span className="font-sound font-semibold text-foreground">{children}</span>;
}
