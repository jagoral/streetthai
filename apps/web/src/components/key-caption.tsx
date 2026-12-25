export interface KeyCaptionProps {
  children: string;
}

/**
 * The word under a round button of a player, in a `relative` box around the two. The button has its own name,
 * so a screen reader does not read the word as well.
 */
export function KeyCaption({ children }: KeyCaptionProps) {
  return (
    <span
      aria-hidden="true"
      data-slot="key-caption"
      className="pointer-events-none absolute top-full left-1/2 -translate-x-1/2 pt-0.5 text-center text-ui-sm whitespace-nowrap text-muted-foreground"
    >
      {children}
    </span>
  );
}
