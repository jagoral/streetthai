import type { ReplyVariant, Voice } from "@streetthai/content";
import { useLayoutEffect, useRef, useState } from "react";
import type { ClipPlayback } from "../../audio/use-clip-playback.ts";
import { Chevron } from "../../components/chevron.tsx";
import { SpelledLine } from "../../components/spelled-line.tsx";
import { openerIn } from "../../lib/focus-return.ts";
import { cn } from "../../lib/utils.ts";
import { keepFocus } from "../../stage/stage-keys.ts";
import { NewLetters, SoundsLink, soundsTitle } from "../sounds/sounds-link.tsx";
import { PlayGlyph } from "../steps/step-player.tsx";

export interface HomeRowProps {
  /** What they may say back, once the phrase was heard to its end. */
  answer: ReplyVariant | undefined;
  voice: Voice;
  playback: Pick<ClipPlayback, "status" | "toggle">;
  /** What the Learner has to know about this phrase before the answer, in place of the sentence about the lines. */
  note?: string | undefined;
  /** Hears that the Learner leaves for the intro, so that the way back leads to the same phrase. */
  onLeave?: () => void;
}

/**
 * The row over the player of Home on a desktop. It says what the lines and colours mean, until the phrase was
 * heard. Then one answer stands there, ready to play, and nothing around it moves. The way to the Sound
 * Spelling intro goes to the right end of the row, and steps back where the answer needs the room.
 */
export function HomeRow({ answer, voice, playback, note, onLeave }: HomeRowProps) {
  const row = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const way = useRef<HTMLSpanElement>(null);
  const [hasRoom, setHasRoom] = useState(true);
  const steppedBack = answer !== undefined && !hasRoom;

  useLayoutEffect(() => {
    if (answer === undefined || row.current === null) return undefined;
    const measure = () => {
      if (row.current === null || button.current === null || way.current === null) return;
      const needed = button.current.offsetWidth + way.current.offsetWidth + gap;
      const fits = needed <= row.current.clientWidth;
      if (!fits && way.current.contains(document.activeElement)) {
        button.current.focus({ preventScroll: true });
      }
      setHasRoom(fits);
    };
    measure();
    const observer = new ResizeObserver(measure);
    for (const part of [row.current, button.current, way.current]) {
      if (part !== null) observer.observe(part);
    }
    return () => observer.disconnect();
  }, [answer]);

  const isPlaying = playback.status === "playing";
  const line = answer?.lines[voice];
  return (
    <div
      ref={row}
      data-slot="home-row"
      className="relative mt-3 mb-7 flex min-h-6 shrink-0 items-center text-ui-md text-muted-foreground tall:mt-0 tall:mb-10 grand:text-ui-lead-lg"
    >
      {answer === undefined || line === undefined ? (
        <p>
          {note ?? "Each line shows how your voice moves. Each colour is one of the five tones."}
        </p>
      ) : (
        <button
          key={answer.meaning}
          ref={button}
          type="button"
          data-practice=""
          data-speaker="local"
          aria-label={`They may say: ${answer.meaning} ${isPlaying ? "Stop" : "Play"}`}
          onMouseDown={keepFocus}
          onClick={playback.toggle}
          className="relative -top-1 -my-3 flex min-h-12 max-w-full shrink-0 items-center gap-3 rounded-3xl bg-card py-1.5 pr-6 pl-2 text-left text-card-foreground transition-[scale,background-color] duration-120 ease-settle hover:bg-muted active:scale-98 motion-safe:animate-words-rise motion-reduce:active:scale-100"
        >
          <span className="flex size-8.5 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
            <PlayGlyph sounds={isPlaying} className="size-4.5" />
          </span>
          <span className="shrink-0 text-ui-md text-muted-foreground">They may say</span>
          <span className="flex min-w-0 flex-wrap items-baseline gap-x-5.5">
            <span className="text-ui-lead font-medium">{answer.meaning}</span>
            <span className="flex min-w-0 flex-wrap gap-x-[0.36em] font-sound text-ui-lead-lg font-semibold">
              <SpelledLine syllables={line.syllables} />
            </span>
          </span>
        </button>
      )}
      <span
        ref={way}
        onClickCapture={onLeave}
        className={cn(
          "ml-2 shrink-0",
          answer !== undefined && "relative -top-1 ml-auto",
          steppedBack && "invisible absolute right-0",
        )}
      >
        <SoundsLink name={openerIn("home", "sounds")} className={soundsClassName}>
          <span className="underline-offset-4 group-hover/way:underline">{soundsTitle}</span>
          <NewLetters />
          <Chevron direction="forward" className="size-4" />
        </SoundsLink>
      </span>
    </div>
  );
}

/** The least room between the answer and the way beside it, in px. */
const gap = 24;
const soundsClassName =
  "group/way inline-flex min-h-6 items-center gap-1.5 rounded-full font-medium whitespace-nowrap text-foreground";
