import { useState, type ReactNode } from "react";
import type { ClipPlayback } from "../audio/use-clip-playback.ts";
import { cn } from "../lib/utils.ts";
import { iconButtonClassName } from "./action-class.ts";
import { CloseIcon } from "./close-icon.tsx";
import { ClipError } from "./play-button.tsx";
import { SheetClose, SheetContent, SheetTitle, type SheetContentProps } from "./ui/sheet.tsx";

export interface ShowThaiSheetProps extends Pick<SheetContentProps, "finalFocus"> {
  /** Names the screen for a screen reader. */
  title: string;
  /** The page's own playback, so a clip goes on when the screen opens or closes. */
  playback: ClipPlayback;
  /** Where the clip comes from. Without a clip there is no Play. */
  clipSource: "preview" | "studio" | undefined;
  /** The Thai and the words around it. Only this part scrolls. */
  children: ReactNode;
}

/**
 * The full screen that a learner holds out to someone else: Close, the Thai, and at the bottom Play it
 * out loud. Put it in a `Sheet`.
 */
export function ShowThaiSheet({
  title,
  playback,
  clipSource,
  children,
  finalFocus,
}: ShowThaiSheetProps) {
  const playing = playback.status === "playing";
  const [turned, setTurned] = useState(false);
  return (
    <SheetContent
      side="bottom"
      showCloseButton={false}
      finalFocus={finalFocus}
      className="gap-0 bg-background pt-[env(safe-area-inset-top,0px)] pr-[env(safe-area-inset-right,0px)] pl-[env(safe-area-inset-left,0px)] text-foreground data-[side=bottom]:h-full data-[side=bottom]:border-t-0"
    >
      <SheetTitle className="sr-only">{title}</SheetTitle>
      <div className="@container flex min-h-0 flex-1 flex-col">
        <div className="flex min-h-13 shrink-0 items-center justify-between @min-[384px]:px-3">
          <SheetClose aria-label="Close" className={iconButtonClassName}>
            <CloseIcon className="size-5.5" />
          </SheetClose>
          <button
            type="button"
            aria-pressed={turned}
            onClick={() => setTurned(!turned)}
            className="flex min-h-11 items-center gap-2 rounded-full px-3 text-ui-md font-medium active:bg-muted"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="size-5.5 transition-transform duration-350 ease-settle aria-hidden:block motion-reduce:transition-none"
              style={{ rotate: turned ? "180deg" : "0deg", transitionProperty: "rotate" }}
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5M20 4v4.5h-4.5M20 12a8 8 0 0 1-13.7 5.6L4 15.5M4 20v-4.5h4.5" />
            </svg>
            {turned ? "Turn back" : "Turn to them"}
          </button>
        </div>
        <div
          data-slot="turning"
          className="flex min-h-0 flex-1 flex-col ease-[cubic-bezier(0.45,0.05,0.3,1)] motion-reduce:transition-none"
          style={{ rotate: turned ? "180deg" : "0deg", transition: "rotate 340ms" }}
        >
          {children}
        </div>
        <div
          className={cn(
            showThaiGutter,
            "flex shrink-0 flex-col gap-3 pt-4 pb-[max(34px,env(safe-area-inset-bottom,0px))]",
          )}
        >
          <ClipError playback={playback} />
          {clipSource !== undefined && (
            <button
              type="button"
              onClick={playback.toggle}
              className={cn(pillClassName, "bg-primary text-primary-foreground")}
            >
              <span className="flex items-center gap-2.5">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className="size-5 shrink-0"
                  fill="currentColor"
                >
                  {playing ? (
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
                {playing ? "Stop" : "Play it out loud"}
              </span>
              {clipSource === "preview" && (
                <span className="text-ui-sm opacity-80">Preview Audio</span>
              )}
            </button>
          )}
        </div>
      </div>
    </SheetContent>
  );
}

/** The side gutter of `ShowThaiSheet`, for what stands in it. */
export const showThaiGutter = "px-1.5 @min-[320px]:px-3 @min-[384px]:px-6";

/** The classes of a wide pill button at the bottom of a phone screen. */
export const pillClassName =
  "flex min-h-15 flex-wrap items-center justify-center gap-x-2.5 rounded-full px-2 py-2 @min-[320px]:px-5 text-center text-ui-lead font-medium transition-[scale] duration-120 ease-settle select-none active:scale-96 motion-reduce:active:scale-100";
