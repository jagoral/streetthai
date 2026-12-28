import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "../../lib/reduced-motion.ts";

export interface NewLineBelowProps {
  /** The place of the line in the order that came in last and that nobody has heard yet. */
  readonly place: number | undefined;
  /** What that line means. */
  readonly says: string | undefined;
}

/**
 * Names the new line of an order over the button at the foot of a phone, while the name of the line cannot be seen. A choice
 * is silent, so without it nobody would see what a tap did. A press brings the line into the middle. It stands on the paper of the
 * page, so that no word looks out from under it, and makes room for the open list of meats and for
 * whoever goes through the order with the keyboard.
 */
export function NewLineBelow({ place, says }: NewLineBelowProps) {
  const root = useRef<HTMLDivElement>(null);
  const [isHidden, setIsHidden] = useState(false);

  useEffect(() => {
    const name = lineAt(place)?.querySelector('[data-slot="order-line-name"]') ?? undefined;
    if (name === undefined) return setIsHidden(false);
    const foot = Math.ceil(
      root.current?.closest('[data-slot="screen-footer"]')?.getBoundingClientRect().height ?? 0,
    );
    const observer = new IntersectionObserver(
      ([entry]) => setIsHidden(entry !== undefined && entry.intersectionRatio < 0.9),
      { rootMargin: `100000px 0px -${foot}px 0px`, threshold: [0, 0.9] },
    );
    observer.observe(name);
    return () => observer.disconnect();
  }, [place, says]);

  return (
    <div
      ref={root}
      className="relative flex justify-center has-[button]:bg-background has-[button]:before:absolute has-[button]:before:inset-x-0 has-[button]:before:bottom-full has-[button]:before:h-4 has-[button]:before:bg-linear-to-t has-[button]:before:from-background has-[button]:before:to-transparent [p:not(:empty)+&]:before:hidden in-[main:has(.order-slip_:focus-visible)]:hidden in-[main:has([data-slot=meat-choice]>[aria-expanded=true])]:hidden"
    >
      {isHidden && says !== undefined && (
        <button
          type="button"
          aria-label={`Show the new line: ${says}`}
          data-slot="new-line-below"
          onClick={() =>
            lineAt(place)?.scrollIntoView({
              block: "center",
              behavior: prefersReducedMotion() ? "instant" : "smooth",
            })
          }
          className="added-word mx-3 mb-1 flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-card px-4 text-left text-ui-md leading-5 font-medium text-card-foreground shadow-[0_4px_14px_rgb(20_30_50/0.22)]"
        >
          {says}
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="size-4.5 shrink-0"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.25}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 5v14M6 13l6 6 6-6" />
          </svg>
        </button>
      )}
    </div>
  );
}

function lineAt(place: number | undefined): Element | undefined {
  if (place === undefined) return undefined;
  return document.querySelectorAll('main [data-slot="order-line"]')[place];
}
