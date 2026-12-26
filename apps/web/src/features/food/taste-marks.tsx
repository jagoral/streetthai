import type { ReactNode } from "react";
import { cn } from "../../lib/utils.ts";

interface MarkProps {
  readonly className?: string;
}

/** A small chili, which stands beside what is spicy. The words beside it say the same. */
export function Chili({ className }: MarkProps) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className={cn("inline", className)} fill="none">
      <path
        d="M13.2 6.2c2.6.3 3.6 2.4 2.9 4.9-1.2 4-5.6 6.7-13 6.3 4.9-1.4 6.1-3.3 6.7-6.5.5-2.9 1.5-4.9 3.4-4.7Z"
        fill="#d43a2f"
      />
      <path
        d="M13.5 6.3c0-1.8.8-3 2.5-3.7"
        stroke="#2f7d3a"
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </svg>
  );
}

/** A small dish of red sauce, which stands before what is hot beside a mild dish. A chili is for the dish itself. */
export function SideDish({ className }: MarkProps) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className={cn("inline", className)} fill="none">
      <path
        d="M1.8 7.6h16.4c0 4-2.2 6.6-4.7 7.9v1.7h-7v-1.7c-2.5-1.3-4.7-3.9-4.7-7.9Z"
        fill="currentColor"
      />
      <ellipse cx={10} cy={7.6} rx={8.2} ry={3.4} fill="currentColor" />
      <ellipse cx={10} cy={7.4} rx={6.6} ry={2.1} fill="#e5533f" />
    </svg>
  );
}

interface CautionProps {
  readonly className?: string;
  readonly children: ReactNode;
}

/** Words that nobody should miss, with a warning sign before them. */
export function Caution({ className, children }: CautionProps) {
  return (
    <p className={cn("flex gap-2.5", className)}>
      <svg
        viewBox="0 0 20 20"
        aria-hidden="true"
        className="mt-px size-5 shrink-0"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M10 3 18 16.5H2ZM10 8.3v3.7M10 14.3v.01" />
      </svg>
      <span>{children}</span>
    </p>
  );
}
