import type { StallPrice } from "@streetthai/content";
import { cn } from "../../lib/utils.ts";
import { KeyHint } from "../../stage/stage-controls.tsx";
import { choosePrice } from "./conversation-copy.ts";

export interface PriceChoicesProps {
  prices: readonly StallPrice[];
  /** Whether the seller was heard once. Before that nothing can be picked. */
  isOpen: boolean;
  isWide: boolean;
  onPick: (baht: number) => void;
}

/** What the tea can cost, in the place of the player. A pick shows what the seller said. */
export function PriceChoices({ prices, isOpen, isWide, onPick }: PriceChoicesProps) {
  return (
    <div
      role="group"
      aria-label={choosePrice}
      data-question=""
      data-glide="answers-price"
      data-enters=""
      className={cn("relative z-2 shrink-0", isWide ? "pb-8" : "pb-6")}
    >
      <p className="text-ui-sm text-muted-foreground lg:text-ui-md">{choosePrice}</p>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,5.5rem),1fr))] gap-2 pt-2 lg:max-w-160 lg:gap-3 lg:pt-3">
        {prices.map(({ baht }, index) => (
          <button
            key={baht}
            type="button"
            aria-disabled={!isOpen}
            aria-keyshortcuts={isWide && isOpen ? `${index + 1}` : undefined}
            onClick={isOpen ? () => onPick(baht) : undefined}
            className="flex min-h-14 touch-control items-center justify-center gap-3 rounded-2xl bg-card px-1.5 text-ui-lead font-medium text-card-foreground transition-[scale,background-color,opacity] duration-120 ease-settle not-aria-disabled:hover:bg-muted not-aria-disabled:active:scale-97 aria-disabled:opacity-65 motion-reduce:active:scale-100 lg:min-h-17 lg:rounded-3xl forced-colors:outline-1 forced-colors:outline-solid"
          >
            {baht} baht
            {isWide && isOpen && <KeyHint>{`${index + 1}`}</KeyHint>}
          </button>
        ))}
      </div>
    </div>
  );
}
