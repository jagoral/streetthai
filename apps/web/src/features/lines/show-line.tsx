import { Dialog } from "@base-ui/react/dialog";
import { useLocation, useNavigate, useRouteContext, useRouter } from "@tanstack/react-router";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import { ClipError } from "../../components/play-button.tsx";
import { pillClassName } from "../../components/show-thai-sheet.tsx";
import { cn } from "../../lib/utils.ts";
import { useIsDesktop } from "../../stage/stage-window.ts";
import type { HeardLine, RowLine } from "./row-line.ts";
import { ThaiToHoldOut } from "./thai-to-hold-out.tsx";
import { keepScreenOn } from "./keep-screen-on.ts";

/** A line whose Thai is here. */
export interface ShownLine extends RowLine {
  readonly heard: HeardLine;
}

/** Fills the screen with a line, which grows from the button that was pressed. */
export type Show = (line: ShownLine, button: HTMLElement) => void;

export interface ShowProviderProps {
  children: ReactNode;
}

/**
 * Holds the screen that a Learner holds out to somebody. It is a step in the history of the browser, so that Back
 * closes it too, and the page under it stays where it was.
 */
export function ShowProvider({ children }: ShowProviderProps) {
  const router = useRouter();
  const navigate = useNavigate();
  const isShowing = useLocation({ select: ({ state }) => state.isShowing === true });
  const [shown, setShown] = useState<Shown>();
  const show = useCallback<Show>(
    (line, button) => {
      const { top, height } = button.getBoundingClientRect();
      setShown({ line, button, from: top + height / 2 });
      void navigate({
        to: ".",
        search: true,
        state: (last) => ({ ...last, isShowing: true }),
        resetScroll: false,
        viewTransition: false,
      });
    },
    [navigate],
  );
  return (
    <ShowContext value={show}>
      {children}
      {shown !== undefined && (
        <ShowLine
          shown={shown}
          isOpen={isShowing}
          onClose={() => {
            if (isShowing) router.history.back();
          }}
        />
      )}
    </ShowContext>
  );
}

export function useShow(): Show {
  const show = useContext(ShowContext);
  if (show === undefined) throw new MissingShowProviderError();
  return show;
}

interface Shown {
  readonly line: ShownLine;
  readonly button: HTMLElement;
  /** How far down the screen the button stands, in px. */
  readonly from: number;
}

interface ShowLineProps {
  shown: Shown;
  isOpen: boolean;
  onClose: () => void;
}

/** White in both themes, because somebody else reads it in the sun. */
function ShowLine({ shown: { line, button, from }, isOpen, onClose }: ShowLineProps) {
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
          style={growsFrom(from)}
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
      <ThaiToHoldOut line={heard} largest={isDesktop ? 230 : 112} />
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

const ShowContext = createContext<Show | undefined>(undefined);

class MissingShowProviderError extends Error {
  constructor() {
    super("Show needs a ShowProvider above it.");
    this.name = "MissingShowProviderError";
  }
}

declare module "@tanstack/react-router" {
  interface HistoryState {
    /** Whether a line fills the screen on top of the page. */
    isShowing?: boolean | undefined;
  }
}
