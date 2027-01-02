import type { ReactNode } from "react";
import { cn } from "../../lib/utils.ts";

export interface PlainScreenProps {
  /** What a test and the focus know it by. */
  name: string;
  children: ReactNode;
}

/** A screen of the first minute, which has no place in the street yet. On a laptop it stands in the middle. */
export function PlainScreen({ name, children }: PlainScreenProps) {
  return (
    <main
      data-slot="talk-screen"
      data-visit-screen={name}
      className="h-dvh overflow-hidden bg-background text-foreground compact:[--talk-largest-in-rows:25]"
    >
      <div className="mx-auto flex h-full max-w-155 flex-col">{children}</div>
    </main>
  );
}

export interface PlainBarProps {
  children: ReactNode;
  className?: string;
}

/** The way to "Sound" at the top of such a screen, and perhaps one more way at the right. */
export function PlainBar({ children, className }: PlainBarProps) {
  return (
    <div
      data-slot="talk-bar"
      className={cn(
        "flex shrink-0 items-center justify-between gap-3 px-4 pt-[calc(14px+env(safe-area-inset-top,0px))] pb-2.5",
        className,
      )}
    >
      {children}
    </div>
  );
}

export interface WordLinkProps {
  onPress: () => void;
  children: ReactNode;
  className?: string;
}

/** A small way out of a screen, such as "I heard nothing". */
export function WordLink({ onPress, children, className }: WordLinkProps) {
  return (
    <button
      type="button"
      onClick={onPress}
      className={cn(
        "min-h-11 px-2 text-ui-note underline decoration-input underline-offset-5 touch-control",
        className,
      )}
    >
      {children}
    </button>
  );
}
