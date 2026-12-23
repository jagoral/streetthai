import type { DishSentence } from "@streetthai/content";
import { useEffect, useRef, useState } from "react";
import type { ClipPlayback } from "../../audio/use-clip-playback.ts";
import { ClipError } from "../../components/play-button.tsx";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "../../components/ui/sheet.tsx";
import { cn } from "../../lib/utils.ts";
import { VendorThai } from "./vendor-thai.tsx";

export interface ShowTheVendorProps {
  name: string;
  sentence: DishSentence;
  /** The dish page's own playback, so a clip goes on when the screen opens or closes. */
  playback: ClipPlayback;
}

/**
 * The Show the vendor button and the full screen it opens: the stored Thai sentence as large as the
 * phone allows, the dish name for the learner, and Play. Only the words scroll. Closing gives the
 * focus back to the button.
 */
export function ShowTheVendor({ name, sentence, playback }: ShowTheVendorProps) {
  return (
    <Sheet>
      <SheetTrigger className={cn(pillClassName, "min-w-0 flex-1")}>Show the vendor</SheetTrigger>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        className="gap-0 bg-background pt-[env(safe-area-inset-top,0px)] pr-[env(safe-area-inset-right,0px)] pl-[env(safe-area-inset-left,0px)] text-foreground data-[side=bottom]:h-full data-[side=bottom]:border-t-0"
      >
        <SheetTitle className="sr-only">Show the vendor</SheetTitle>
        <div className="@container flex min-h-0 flex-1 flex-col">
          <div className="flex min-h-13 shrink-0 items-center @min-[384px]:px-3">
            <SheetClose
              aria-label="Close"
              className="flex size-11 items-center justify-center rounded-full"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="size-5.5"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
              >
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </SheetClose>
          </div>
          <VendorWords name={name} sentence={sentence} />
          <div
            className={cn(
              gutterClassName,
              "flex shrink-0 flex-col gap-3 pt-4 pb-[max(34px,env(safe-area-inset-bottom,0px))]",
            )}
          >
            <ClipError playback={playback} />
            {sentence.clip && (
              <button type="button" onClick={playback.toggle} className={pillClassName}>
                <span className="flex items-center gap-2.5">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    className="size-5 shrink-0"
                    fill="currentColor"
                  >
                    {playback.status === "playing" ? (
                      <rect x="6" y="6" width="12" height="12" rx="2" />
                    ) : (
                      <path
                        d="M8 5.5v13l10.5-6.5z"
                        stroke="currentColor"
                        strokeWidth="3"
                        strokeLinejoin="round"
                      />
                    )}
                  </svg>
                  {playback.status === "playing" ? "Stop" : "Play it out loud"}
                </span>
                {sentence.clip.source === "preview" && (
                  <span className="text-ui-sm opacity-80">Preview Audio</span>
                )}
              </button>
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

interface VendorWordsProps {
  name: string;
  sentence: DishSentence;
}

function VendorWords({ name, sentence }: VendorWordsProps) {
  const page = useRef<HTMLDivElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const [moreBelow, setMoreBelow] = useState(false);

  useEffect(() => {
    if (end.current === null) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry !== undefined) setMoreBelow(!entry.isIntersecting);
      },
      { root: page.current },
    );
    observer.observe(end.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div
        ref={page}
        data-slot="vendor-words"
        className={cn(gutterClassName, "min-h-0 flex-1 overflow-y-auto overscroll-contain pt-2")}
      >
        <p className="text-ui-sm text-muted-foreground">In Thai (for the vendor)</p>
        <VendorThai sentence={sentence} />
        <div ref={end} className="h-px" />
        <p className="pt-7 text-ui-sm text-muted-foreground">Your order (for you)</p>
        <p className="pt-1 pb-4 text-ui-md wrap-anywhere">{name}</p>
      </div>
      {moreBelow && (
        <p
          aria-hidden="true"
          data-slot="more-below"
          className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-center gap-1.5 bg-background pt-2 text-ui-md font-medium"
        >
          More below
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

const pillClassName =
  "flex min-h-15 flex-wrap items-center justify-center gap-x-2.5 rounded-full bg-primary px-2 py-2 @min-[320px]:px-5 text-center text-ui-md font-medium text-primary-foreground transition-[scale] duration-120 ease-settle select-none active:scale-98 motion-reduce:active:scale-100";

const gutterClassName = "px-1.5 @min-[320px]:px-3 @min-[384px]:px-6";
