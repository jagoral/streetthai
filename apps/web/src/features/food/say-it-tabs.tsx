import { useLayoutEffect, useRef, useState } from "react";
import { cn } from "../../lib/utils.ts";
import { keepFocus } from "../../stage/stage-keys.ts";
import { moveWithArrows } from "./arrow-focus.ts";

export interface SayItTabsProps {
  /** A short name for each sentence, and at the end the one for the whole order. */
  readonly names: readonly string[];
  readonly at: number;
  readonly onOpen: (at: number) => void;
}

/**
 * The sentences of an order side by side, so that each can be practised alone. A long row slides, with the open one in the
 * middle, and fades only at an end where more follows.
 */
export function SayItTabs({ names, at, onOpen }: SayItTabsProps) {
  const row = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState({ before: false, after: false });

  useLayoutEffect(() => {
    const element = row.current;
    if (element === null) return undefined;
    const look = () => {
      const { scrollLeft, clientWidth, scrollWidth } = element;
      setMore({ before: scrollLeft > 1, after: scrollLeft + clientWidth < scrollWidth - 1 });
    };
    const center = () => {
      const open = element.querySelector<HTMLElement>('[aria-current="true"]');
      if (open !== null)
        element.scrollLeft = open.offsetLeft - (element.clientWidth - open.offsetWidth) / 2;
      look();
    };
    center();
    const size = new ResizeObserver(center);
    size.observe(element);
    element.addEventListener("scroll", look, { passive: true });
    return () => {
      size.disconnect();
      element.removeEventListener("scroll", look);
    };
  }, [at, names.length]);

  return (
    <div
      ref={row}
      role="group"
      aria-label="Your sentences"
      data-slot="say-it-tabs"
      onKeyDown={moveWithArrows}
      style={{
        maskImage: `linear-gradient(90deg, ${more.before ? "transparent" : "#000"}, #000 1.5rem, #000 calc(100% - 1.5rem), ${more.after ? "transparent" : "#000"})`,
      }}
      className="relative flex min-w-0 flex-1 gap-1.5 overflow-x-auto p-1 [scrollbar-width:none]"
    >
      {names.map((name, index) => (
        <button
          key={name}
          type="button"
          aria-current={index === at ? "true" : undefined}
          onMouseDown={keepFocus}
          onClick={() => onOpen(index)}
          className={cn(
            "min-h-11 shrink-0 rounded-full px-3.5 text-ui-md font-medium whitespace-nowrap transition-colors duration-120 ease-settle forced-colors:border",
            index === at
              ? "bg-primary text-primary-foreground forced-colors:outline-2"
              : "bg-card text-muted-foreground hover:text-foreground",
          )}
        >
          {name}
        </button>
      ))}
    </div>
  );
}
