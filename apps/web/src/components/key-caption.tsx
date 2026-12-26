import { cn } from "../lib/utils.ts";

export interface KeyCaptionProps {
  children: string;
  /** Whether the button is what comes next. Its word is then larger and dark. */
  isStrong?: boolean;
}

/**
 * The word under a round button of a player, in a `relative` box around the two. The button has its own name,
 * so a screen reader does not read the word as well. Two words stand below each other in a narrow `@container`.
 */
export function KeyCaption({ children, isStrong = false }: KeyCaptionProps) {
  return (
    <span
      aria-hidden="true"
      data-slot="key-caption"
      className={cn(
        "pointer-events-none absolute top-full left-1/2 -translate-x-1/2 pt-0.5 w-min text-center wrap-normal @min-[320px]:w-max",
        isStrong ? "text-ui-md font-medium text-foreground" : "text-ui-sm text-muted-foreground",
      )}
    >
      {children}
    </span>
  );
}
