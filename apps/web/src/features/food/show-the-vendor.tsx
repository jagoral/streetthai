import type { Voice } from "@streetthai/content";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { ClipPlayback } from "../../audio/use-clip-playback.ts";
import { ShowThaiSheet, showThaiGutter } from "../../components/show-thai-sheet.tsx";
import { ThaiToShow } from "../../components/thai-to-show.tsx";
import { Sheet, SheetTrigger } from "../../components/ui/sheet.tsx";
import { useShownInHistory } from "../../lib/shown-in-history.ts";
import { cn } from "../../lib/utils.ts";
import { useStageWindow } from "../../stage/stage-window.ts";
import { quietClassName, wayOnClassName } from "./say-it.tsx";
import { NotEverything } from "./not-everything.tsx";
import type { DishOrder } from "./use-dish-order.ts";

export interface ShowTheVendorProps {
  /** The order, and what the Learner asks for after it, each on rows of its own over what it means. */
  readonly said: Pick<DishOrder, "order" | "rows" | "says" | "chosen">;
  readonly voice: Voice;
  /** Says the order and every change. It stops when the screen closes, because only this screen can stop it. */
  readonly playback: ClipPlayback;
  /** Hears that the screen opens, before anything on it can sound. */
  readonly onOpen: () => void;
  /** The name of its step in the history. */
  readonly step?: string;
  /** How strong the button is. `quiet` leaves the strongest fill to the one beside it. */
  readonly look?: keyof typeof looks;
}

/**
 * The Show the vendor button and the full screen it opens: the stored Thai as large as the phone allows, each
 * line over its English, and Play. Only the words scroll. Closing gives the focus back to the button. The browser's Back closes it too.
 */
export function ShowTheVendor({
  said: { order, rows, says, chosen },
  voice,
  playback,
  onOpen,
  step = "vendor",
  look = "main",
}: ShowTheVendorProps) {
  const shown = useShownInHistory(step);
  useStopOnClose(shown.open, playback);
  const { height } = useStageWindow();
  const isOneOfMany = chosen.length > 1 && height < tallPhone;

  return (
    <Sheet {...shown}>
      <SheetTrigger onClick={onOpen} className={looks[look]}>
        Show the vendor
      </SheetTrigger>
      <ShowThaiSheet
        title="Show the vendor"
        playback={playback}
        clipSource={order.clip?.source}
        {...(chosen.length > 0 && { playLabel: playWith(chosen.length) })}
      >
        <VendorWords note={<NotEverything className="pt-3 pb-1" />}>
          {rows.map((row) => (
            <ThaiToShow key={row.thai} line={row} isOneOfMany={isOneOfMany} isEven />
          ))}
          <p className="text-ui-md text-muted-foreground">{says}</p>
          {chosen.map(({ id, meaning, lines }) => (
            <div
              key={id}
              className={cn(
                "border-t border-border",
                isOneOfMany ? "mt-0.5 *:first:pt-0.5" : "mt-1.5",
              )}
            >
              <ThaiToShow line={lines[voice]} isOneOfMany={isOneOfMany} isOneRow />
              <p className="text-ui-md text-muted-foreground">{meaning}</p>
            </div>
          ))}
        </VendorWords>
      </ShowThaiSheet>
    </Sheet>
  );
}

interface VendorWordsProps {
  readonly children: ReactNode;
  readonly note: ReactNode;
}

/** The part that scrolls. It says when more of the order is out of sight below. Before the note alone it only fades. */
function VendorWords({ children, note }: VendorWordsProps) {
  const page = useRef<HTMLDivElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const orderEnd = useRef<HTMLDivElement>(null);
  const [below, setBelow] = useState({ order: false, note: false });

  useEffect(() => {
    if (end.current === null || orderEnd.current === null) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries)
          setBelow((last) => ({
            ...last,
            [target === end.current ? "note" : "order"]: !isIntersecting,
          }));
      },
      { root: page.current, rootMargin: everythingAbove },
    );
    observer.observe(orderEnd.current);
    observer.observe(end.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div
        ref={page}
        data-slot="vendor-words"
        className={cn(
          showThaiGutter,
          "min-h-0 flex-1 overflow-y-auto overscroll-contain leading-[1.45]",
        )}
      >
        {children}
        <div ref={orderEnd} />
        {note}
        <div ref={end} className="h-px" />
        <div className="h-4" />
      </div>
      {!below.order && below.note && (
        <div
          aria-hidden="true"
          data-slot="more-below"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-linear-to-t from-background to-transparent"
        />
      )}
      {below.order && (
        <p
          aria-hidden="true"
          data-slot="more-below"
          className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-center gap-1.5 bg-background pt-2 text-ui-md font-medium"
        >
          More of your order below
          <svg
            viewBox="0 0 24 24"
            className="size-4.5 shrink-0"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M7 10l5 5 5-5" />
          </svg>
        </p>
      )}
    </div>
  );
}

/** Stops what the vendor hears when their screen closes, because the page has no Stop for it. */
export function useStopOnClose(isOpen: boolean, { stop }: Pick<ClipPlayback, "stop">): void {
  const wasOpen = useRef(false);
  useEffect(() => {
    if (wasOpen.current && !isOpen) stop();
    wasOpen.current = isOpen;
  }, [isOpen, stop]);
}

/** What Play says when it says the order and the changes. */
export function playWith(changes: number): string {
  return changes > 1 ? "Play all out loud" : "Play both out loud";
}

const looks = {
  main: cn(wayOnClassName, "bg-primary text-primary-foreground"),
  quiet: cn(wayOnClassName, quietClassName),
  link: "min-h-11 px-3 text-ui-md font-medium underline underline-offset-4",
} as const;

/** From this height, in px, three lines stand whole at their full size. */
const tallPhone = 780;

/** Words that were scrolled past are not below. */
const everythingAbove = "100000px 0px 0px 0px";
