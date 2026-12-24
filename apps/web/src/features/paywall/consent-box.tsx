import { cn } from "../../lib/utils.ts";
import type { Paywall } from "./use-paywall.ts";

export interface ConsentBoxProps {
  paywall: Paywall;
  /** The colours of an empty box. */
  className: string;
}

/** The box a Learner ticks to waive the right of withdrawal. Nothing is sold without the tick. */
export function ConsentBox({ paywall, className }: ConsentBoxProps) {
  const { consentBox, consentedAt, isBusy, tickMissing, hintId, consent } = paywall;
  return (
    <span className="relative size-6.5 shrink-0">
      <input
        ref={consentBox}
        type="checkbox"
        checked={consentedAt !== null}
        disabled={isBusy}
        aria-invalid={tickMissing}
        aria-describedby={tickMissing ? hintId : undefined}
        onChange={(event) => consent(event.target.checked)}
        className={cn(
          "peer size-6.5 cursor-pointer appearance-none rounded-sm checked:bg-primary checked:shadow-none aria-invalid:outline-none",
          className,
        )}
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="pointer-events-none absolute inset-[5px] hidden size-4 text-primary-foreground peer-checked:block"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M5 12.5l4.5 4.5L19 7.5" />
      </svg>
    </span>
  );
}
