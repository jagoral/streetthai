import { Dialog } from "@base-ui/react/dialog";
import { useRef, type ReactElement } from "react";
import type { ClipPlayback } from "../audio/use-clip-playback.ts";
import { CloseIcon } from "../components/close-icon.tsx";
import { ClipError } from "../components/play-button.tsx";
import { KeyHint } from "./stage-controls.tsx";
import { useStageWindow, type StageWindow } from "./stage-window.ts";

export interface ThaiWindowProps {
  /** The button that opens it. The focus goes back there. */
  trigger: ReactElement;
  onOpen?: () => void;
  /** Whether it is open, when the page keeps that. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Over the Thai, such as "In Thai". */
  label: string;
  thai: string;
  /** The same Thai in the rows it breaks into, where the sense breaks. Without them it wraps. */
  rows?: readonly string[] | undefined;
  /** What the Thai is, at the bottom left. */
  nameLabel: string;
  name: string;
  /** A quiet line under the name. */
  detail?: string;
  /** A line under `detail`. */
  remark?: string;
  /** Without a clip nothing can be played. */
  playback: ClipPlayback | undefined;
  /** What Play says, when the clip is more than one line. */
  playLabel?: string;
  note?: string | undefined;
}

/**
 * The whole window for somebody else to read: the Thai as large as fits, letter for letter, and one
 * button that says it aloud. It covers the rail, and Esc closes it.
 */
export function ThaiWindow({
  trigger,
  onOpen,
  open,
  onOpenChange,
  label,
  thai,
  rows,
  nameLabel,
  name,
  detail,
  remark,
  playback,
  playLabel = "Play it out loud",
  note,
}: ThaiWindowProps) {
  const play = useRef<HTMLButtonElement>(null);
  const window = useStageWindow();
  const playing = playback?.status === "playing";

  return (
    <Dialog.Root
      {...(open !== undefined && { open })}
      onOpenChange={(next) => {
        if (next) onOpen?.();
        onOpenChange?.(next);
      }}
    >
      <Dialog.Trigger render={trigger} />
      <Dialog.Portal>
        <Dialog.Popup
          initialFocus={play}
          className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-background px-20 pt-6 pb-11 text-foreground transition-opacity duration-200 ease-settle data-ending-style:opacity-0 data-starting-style:opacity-0 snug:px-24 grand:px-32"
        >
          <div className="-ml-3 flex min-h-12 shrink-0 items-center gap-1.5">
            <Dialog.Close
              aria-label="Close"
              className="flex size-11 items-center justify-center rounded-full transition-colors duration-120 hover:bg-muted"
            >
              <CloseIcon className="size-5.5" />
            </Dialog.Close>
            <KeyHint>Esc</KeyHint>
          </div>
          <div className="my-auto flex flex-col gap-1.5 py-6">
            <Dialog.Description className="text-ui-md text-muted-foreground">
              {label}
            </Dialog.Description>
            <p
              lang="th"
              data-slot="thai-window"
              className="font-thai leading-[1.5]"
              style={{
                fontSize: `${(rows === undefined ? thaiSize(thai, window) : rowsSize(rows, window)) / 16}rem`,
              }}
            >
              {rows === undefined
                ? thai
                : rows.map((row, index) => (
                    <span key={index} className="block whitespace-nowrap">
                      {row}
                    </span>
                  ))}
            </p>
          </div>
          <div className="flex shrink-0 items-end justify-between gap-6">
            <div className="flex flex-col gap-0.5">
              <p className="text-ui-sm text-muted-foreground">{nameLabel}</p>
              <Dialog.Title className="text-[1.25rem] leading-6.5 font-medium">{name}</Dialog.Title>
              {detail !== undefined && <p className="text-ui-md text-pretty">{detail}</p>}
              {remark !== undefined && (
                <p className="pt-1 text-ui-sm text-pretty text-muted-foreground">{remark}</p>
              )}
            </div>
            {playback !== undefined && (
              <div className="flex shrink-0 items-center gap-4.5">
                <ClipError playback={playback} className="max-w-70 text-left" />
                {note !== undefined && (
                  <p className="shrink-0 text-ui-sm whitespace-nowrap text-muted-foreground">
                    {note}
                  </p>
                )}
                <button
                  ref={play}
                  type="button"
                  data-practice=""
                  onClick={playback.toggle}
                  className="flex h-16 shrink-0 items-center gap-3 rounded-full bg-primary px-8.5 text-ui-lead-lg font-medium text-primary-foreground transition-[scale] duration-120 ease-settle active:scale-96 motion-reduce:active:scale-100"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    className="size-5.5"
                    fill="currentColor"
                  >
                    {playing ? (
                      <rect x="7" y="7" width="10" height="10" rx="2" />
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
                </button>
              </div>
            )}
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** The largest whole size, in frame px, at which `thai` surely fits on one row of `width`. */
export function thaiRowSize(thai: string, width: number): number {
  const letters = thai.replace(/\p{Mn}/gu, "").length;
  return Math.floor(width / Math.max(1, letters * thaiLetterWidth));
}

const thaiLetterWidth = 0.62;

function thaiSize(thai: string, window: StageWindow): number {
  const { width } = window;
  const base = width >= 1800 ? 112 : width >= 1400 ? 92 : width >= 1200 ? 84 : 72;
  const fitting = thaiRowSize(thai, thaiWidth(window));
  return Math.max(base, Math.min(fitting, Math.floor(base * 1.5)));
}

function rowsSize(rows: readonly string[], window: StageWindow): number {
  const largest = window.width >= 1400 ? 132 : 116;
  const highest = Math.floor((window.height - aroundRows) / (rows.length * rowHeight));
  return Math.min(largest, highest, ...rows.map((row) => thaiRowSize(row, thaiWidth(window))));
}

/** What stands over and under the rows, in frame px: Close, the label, and what the Thai means. */
const aroundRows = 392;
/** How high a row is, in its own size. */
const rowHeight = 1.5;

function thaiWidth({ width }: StageWindow): number {
  const side = (width < 1200 ? 40 : width < 1800 ? 56 : 88) + 40;
  return width - 2 * side;
}
