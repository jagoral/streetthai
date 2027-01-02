import { Dialog } from "@base-ui/react/dialog";
import { useRouteContext } from "@tanstack/react-router";
import { useEffect, type CSSProperties } from "react";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import { ClipError } from "../../components/clip-error.tsx";
import { pillClassName } from "../../components/show-thai-sheet.tsx";
import { cn } from "../../lib/utils.ts";
import { useIsDesktop } from "../../stage/stage-window.ts";
import { keepScreenOn } from "./keep-screen-on.ts";
import type { ShownLine } from "./show-line.tsx";
import { ThaiToHoldOut } from "./thai-to-hold-out.tsx";

export interface Shown {
  readonly line: ShownLine;
  readonly button: HTMLElement;
  readonly buttonMiddle: number;
}

export interface LineHeldOutProps {
  shown: Shown;
  isOpen: boolean;
  onClose: () => void;
}

/** The line that fills the screen, for somebody to read. */
export function LineHeldOut({
  shown: { line, button, buttonMiddle },
  isOpen,
  onClose,
}: LineHeldOutProps) {
  return (
    <Dialog.Root
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Popup
          data-slot="show-line"
          finalFocus={() => (button.isConnected ? button : true)}
          style={growsFrom(buttonMiddle)}
          className="light fixed inset-0 z-50 flex h-dvh origin-[50%_var(--from)] flex-col bg-card pt-[max(20px,env(safe-area-inset-top,0px))] pr-[max(24px,env(safe-area-inset-right,0px))] pb-[max(32px,env(safe-area-inset-bottom,0px))] pl-[max(24px,env(safe-area-inset-left,0px))] text-foreground transition-[opacity,scale] duration-240 ease-settle data-ending-style:opacity-0 data-ending-style:duration-140 data-starting-style:scale-90 data-starting-style:opacity-0 motion-reduce:transition-none lg:px-14 lg:pt-7 lg:pb-11"
        >
          <ShownThai line={line} />
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function ShownThai({ line: { meaning, heard } }: Pick<Shown, "line">) {
  const { audio } = useRouteContext({ from: "__root__" });
  const playback = useClipPlayback({ audio, url: heard.clip?.url });
  const isPlaying = playback.status === "playing";
  const isDesktop = useIsDesktop();
  useEffect(() => keepScreenOn(document), []);
  return (
    <>
      <Dialog.Title className="shrink-0 text-ui-lead wrap-anywhere lg:text-ui-lead-lg">
        {meaning}
      </Dialog.Title>
      <ThaiToHoldOut line={heard} largestFontSize={isDesktop ? 230 : 112} />
      <ClipError playback={playback} className="pb-2" />
      <div className="flex shrink-0 flex-wrap gap-2.5 lg:justify-center">
        <Dialog.Close
          className={cn(pillClassName, "bg-secondary px-5 text-secondary-foreground lg:px-8")}
        >
          Close
          <kbd className="hidden rounded-md bg-card px-1.75 text-ui-xs leading-6 font-medium lg:inline">
            Esc
          </kbd>
        </Dialog.Close>
        {heard.clip !== undefined && (
          <button
            type="button"
            data-practice=""
            onClick={playback.toggle}
            className={cn(
              pillClassName,
              "flex-1 bg-primary text-primary-foreground lg:flex-none lg:px-8",
            )}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="size-5 shrink-0"
              fill="currentColor"
            >
              {isPlaying ? (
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
            {isPlaying ? "Stop" : "Play it out loud"}
          </button>
        )}
      </div>
    </>
  );
}

function growsFrom(from: number): CSSProperties & Readonly<Record<"--from", string>> {
  return { "--from": `${from}px` };
}
