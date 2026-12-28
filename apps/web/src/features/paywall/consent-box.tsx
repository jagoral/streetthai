import type { RefObject } from "react";
import type { Consent } from "./use-paywall.ts";

export interface ConsentBoxProps {
  consent: Consent;
  box: RefObject<HTMLInputElement | null>;
}

/** The box a Learner ticks to waive the right of withdrawal. Nothing is sold without the tick. */
export function ConsentBox({ consent, box }: ConsentBoxProps) {
  const { isGiven, isMissing, hintId, set } = consent;
  return (
    <span className="relative size-6.5 shrink-0">
      <input
        ref={box}
        type="checkbox"
        checked={isGiven}
        aria-invalid={isMissing}
        aria-describedby={isMissing ? hintId : undefined}
        onChange={(event) => set(event.target.checked)}
        className="peer size-6.5 cursor-pointer appearance-none rounded-sm shadow-[inset_0_0_0_2px_var(--muted-foreground)] transition-colors duration-120 ease-settle checked:bg-primary checked:shadow-none not-checked:in-[label:active]:bg-muted aria-invalid:shadow-[inset_0_0_0_2px_var(--foreground),0_0_0_3px_var(--popover),0_0_0_5px_var(--foreground)] aria-invalid:outline-none"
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
