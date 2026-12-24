import { useCallback, useRef, useState, type RefObject } from "react";
import type { ClipPlayback } from "../../audio/use-clip-playback.ts";
import { cn } from "../../lib/utils.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import type { StraightLine } from "./bend-line.ts";
import { useClipShare } from "./clip-share.ts";

export interface SoundLineProps {
  /** Whether a clip was asked to play and does not sound yet. */
  isWaiting: boolean;
  sound: LineSound;
}

/**
 * What a vendor's line looks like on a phone before the answer: one thin straight line, always the
 * same, so nothing about the answer shows. The ring waits at its start; while the clip sounds the ball
 * crosses it.
 */
export function SoundLine({ isWaiting, sound: { ballIsOut, line } }: SoundLineProps) {
  return (
    <div
      ref={line}
      aria-hidden="true"
      data-slot="sound-line"
      className="relative mx-2 h-12 shrink-0"
    >
      <span className={cn(thinLine, "bg-stroke-link")} />
      <span
        data-slot="sound-line-past"
        className={cn(thinLine, "origin-left bg-foreground", !ballIsOut && "hidden")}
      />
      {!ballIsOut && isWaiting && (
        <span className="absolute top-1/2 left-0 size-8.5 -translate-1/2 rounded-full border-2 border-muted-foreground opacity-0 motion-safe:animate-ring-pulse" />
      )}
      {!ballIsOut && (
        <span
          data-slot="sound-ring"
          className="absolute top-1/2 left-0 size-8.5 -translate-1/2 rounded-full border-6 border-foreground bg-background"
        />
      )}
      <span
        data-slot="sound-ball"
        className={cn("absolute top-1/2 left-0", !ballIsOut && "hidden")}
      >
        <span className="absolute -top-3.75 -left-3.75 size-7.5 rounded-full bg-foreground ring-4 ring-background motion-safe:animate-in motion-safe:duration-140 motion-safe:ease-settle motion-safe:zoom-in-50" />
      </span>
    </div>
  );
}

/** The ball on a `SoundLine`. */
export interface LineSound {
  readonly isSounding: boolean;
  /** Whether the ball is on the line. With reduced motion the ring stays instead. */
  readonly ballIsOut: boolean;
  readonly line: RefObject<HTMLDivElement | null>;
}

/** Moves the ball over a `SoundLine` at an even speed. It renders when a clip starts and ends only. */
export function useLineSound(playback: ClipPlayback, motion: RideMotion): LineSound {
  const line = useRef<HTMLDivElement>(null);
  const [isSounding, setIsSounding] = useState(false);
  const [ballIsOut, setBallIsOut] = useState(false);
  const draw = useCallback((share: number | undefined, isStill: boolean) => {
    setIsSounding(share !== undefined);
    setBallIsOut(share !== undefined && !isStill);
    if (share === undefined || line.current === null) return;
    const ball = line.current.querySelector<HTMLElement>('[data-slot="sound-ball"]');
    const past = line.current.querySelector<HTMLElement>('[data-slot="sound-line-past"]');
    if (ball !== null) ball.style.transform = `translateX(${share * line.current.clientWidth}px)`;
    if (past !== null) past.style.transform = `scaleX(${share})`;
  }, []);
  useClipShare({ playback, motion, draw });
  return { isSounding, ballIsOut, line };
}

/** The measures of a `SoundLine` in a stage of this width, in px. */
export function soundLineSize(stageWidth: number): StraightLine {
  return {
    left: 8,
    width: stageWidth - 16,
    height: 48,
    stroke: 3,
    each: 0,
    dash: 0,
    y: 24,
    color: "var(--stroke-link)",
  };
}

const thinLine = "absolute inset-x-0 top-[calc(50%-1.5px)] h-[3px] rounded-full";
