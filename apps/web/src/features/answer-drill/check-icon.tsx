import { cn } from "../../lib/utils.ts";

export interface CheckIconProps {
  className?: string;
}

/** The mark of the right choice. It pops in as the choice is picked. */
export function CheckIcon({ className }: CheckIconProps) {
  return (
    <span
      className={cn(
        "flex size-6.5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground motion-safe:animate-in motion-safe:duration-300 motion-safe:ease-settle motion-safe:fade-in-0 motion-safe:zoom-in-50",
        className,
      )}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-4"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M5 12.5l4.5 4.5L19 7.5" />
      </svg>
    </span>
  );
}
