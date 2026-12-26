import type { ReactNode } from "react";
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
  /** What Play says, when the clip is more than one line. */
  playLabel?: string;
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
  playLabel = "Play it out loud",
  children,
  finalFocus,
}: ShowThaiSheetProps) {
  const playing = playback.status === "playing";
  return (
    <SheetContent
      side="bottom"
      showCloseButton={false}
      finalFocus={finalFocus}
      className="gap-0 bg-background pt-[env(safe-area-inset-top,0px)] pr-[env(safe-area-inset-right,0px)] pl-[env(safe-area-inset-left,0px)] text-foreground data-[side=bottom]:h-full data-[side=bottom]:border-t-0"
    >
      <SheetTitle className="sr-only">{title}</SheetTitle>
      <div className="@container flex min-h-0 flex-1 flex-col">
        <div className="flex min-h-13 shrink-0 items-center @min-[384px]:px-3">
          <SheetClose aria-label="Close" className={iconButtonClassName}>
            <CloseIcon className="size-5.5" />
          </SheetClose>
        </div>
        {children}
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
                {playing ? "Stop" : playLabel}
              </span>
              {clipSource === "preview" && <span className="text-ui-sm opacity-80">AI voice</span>}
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
  "flex min-h-15 flex-wrap forced-colors:border items-center justify-center gap-x-2.5 rounded-full px-2 py-2 @min-[320px]:px-5 text-center text-ui-lead font-medium transition-[scale] duration-120 ease-settle select-none active:scale-96 motion-reduce:active:scale-100";
