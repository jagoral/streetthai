import type { RefObject } from "react";
import { hiddenForSounds } from "../../components/device-marks.tsx";
import { CloseIcon } from "../../components/close-icon.tsx";
import { openerIn } from "../../lib/focus-return.ts";
import { SoundsLink, soundsTitle, useSoundsOpener } from "./sounds-link.tsx";
import { useSoundsMark, type SoundsMark } from "./sounds-mark.ts";

export interface SoundsRowProps {
  mark: SoundsMark;
  /** Where the focus goes once the cross has taken the row away. */
  start: RefObject<HTMLElement | null>;
  /** Hears the cross, for a screen reader that has to learn where the intro is now. */
  onHide: () => void;
}

/** The quiet row on Home that opens the Sound Spelling intro, until the Learner finishes or hides it. */
export function SoundsRow({ mark, start, onHide }: SoundsRowProps) {
  const isOffered = useSoundsOpener("") !== undefined;
  if (useSoundsMark(mark) || !isOffered) return null;
  return (
    <div
      data-slot="sounds-row"
      className={`@container mb-3.5 flex min-h-12 shrink-0 items-stretch rounded-3xl bg-card text-card-foreground ${hiddenForSounds}`}
    >
      <SoundsLink
        name={openerIn("home", "sounds")}
        className="flex min-w-0 flex-1 items-center gap-2 rounded-3xl py-2 pl-4 @max-[9rem]:pl-2 min-[390px]:gap-2.5 touch-control active:bg-muted"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="size-5.5 shrink-0 text-tone-falling @max-[12rem]:hidden"
          fill="none"
          stroke="currentColor"
          strokeWidth={3}
          strokeLinecap="round"
        >
          <path d="M3.5 15c2.5-7 5.5-7 8.5-1.5s5.5 5 8.5-3.5" />
        </svg>
        <span className="flex min-w-0 flex-wrap items-baseline gap-x-2 min-[390px]:gap-x-2.5">
          <span className="text-ui-md">{soundsTitle}</span>{" "}
          <span className="text-ui-sm text-muted-foreground">1 min</span>
        </span>
      </SoundsLink>
      <button
        type="button"
        aria-label={`Hide “${soundsTitle}”`}
        onClick={() => {
          mark.set();
          start.current?.focus({ preventScroll: true });
          onHide();
        }}
        className="flex size-12 shrink-0 items-center justify-center rounded-full text-muted-foreground touch-control active:bg-muted"
      >
        <CloseIcon className="size-3.75" />
      </button>
    </div>
  );
}
