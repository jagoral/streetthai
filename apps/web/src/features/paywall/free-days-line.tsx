import { FREE_TRIAL_DAYS } from "@streetthai/entitlements/client";
import { cn } from "../../lib/utils.ts";

export interface FreeDaysLineProps {
  daysLeft: number;
  className?: string;
}

/** The 7 free days: pale marks are over, the ball is today, dark marks are still free, the open circle is the first payment. */
export function FreeDaysLine({ daysLeft, className }: FreeDaysLineProps) {
  const left = Math.min(Math.max(daysLeft, 1), FREE_TRIAL_DAYS);
  const today = FREE_TRIAL_DAYS - left;
  return (
    <div
      aria-hidden="true"
      data-slot="free-days"
      className={cn("flex h-6 w-full shrink-0 items-center gap-[3%]", className)}
    >
      {Array.from({ length: FREE_TRIAL_DAYS }, (_, day) =>
        day === today ? (
          <span key={day} className="aspect-square h-full shrink-0 rounded-full bg-primary" />
        ) : (
          <span
            key={day}
            data-mark={day < today ? "over" : "left"}
            className={cn(
              "h-1/2 min-w-0 flex-1 rounded-full",
              day < today ? "bg-stroke-locked" : "bg-foreground",
            )}
          />
        ),
      )}
      <span className="aspect-square h-full shrink-0 rounded-full border-3 border-foreground" />
    </div>
  );
}
