import type { SpokenLine, TopicSummary, Voice } from "@streetthai/content";
import type { ReactNode } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useClipPlayback, type ClipPlayback } from "../../audio/use-clip-playback.ts";
import { ClipError } from "../../components/play-button.tsx";
import { asTitle } from "../../lib/as-title.ts";
import { cn } from "../../lib/utils.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { useBallRide, type BallRide } from "../../ride/use-ball-ride.ts";
import { keepFocus } from "../../stage/stage-keys.ts";
import { useCardPlayback, type CardPlaybackOptions } from "../phrases/use-card-playback.ts";
import { LineStrokes, type StrokeLook } from "./line-strokes.tsx";

export interface BestLineSource {
  audio: AudioPlayer;
  /** The best-known line in the Learner's voice, once its card is loaded. */
  line: SpokenLine | undefined;
  /** The cards of the Topic, which Play asks for again when that of the line is missing. */
  cards: CardPlaybackOptions["cards"];
  motion?: RideMotion | undefined;
}

export interface BestLinePlayback {
  readonly playback: ClipPlayback;
  readonly ride: BallRide;
}

/** The sound and the ball of the best-known line, or `undefined` for a line that has no clip. */
export function useBestLine({
  audio,
  line = noLine,
  cards,
  motion,
}: BestLineSource): BestLinePlayback | undefined {
  const clip = useClipPlayback({ audio, url: line.clip?.url });
  const playback = useCardPlayback({ playback: clip, isMissing: line === noLine, cards });
  const ride = useBallRide({ playback, line, motion });
  return line !== noLine && line.clip === undefined ? undefined : { playback, ride };
}

export interface BestLineProps {
  topic: TopicSummary;
  voice: Voice;
  look: StrokeLook;
  /** Leave it out for a line that does not play: a locked one, one without a clip, or one whose access is not known. */
  best?: BestLinePlayback | undefined;
  locked?: boolean;
  className?: string;
  wordsClassName: string;
  /** What stands behind the words, such as the key that plays the line. */
  hint?: ReactNode;
}

/**
 * The line a Topic is best known by, as large strokes and what it means, without its words. The strokes
 * and the words are one button that plays it.
 */
export function BestLine({
  topic: { id, bestKnown },
  voice,
  look,
  best,
  locked = false,
  className,
  wordsClassName,
  hint,
}: BestLineProps) {
  const strokes = (
    <LineStrokes
      strokes={bestKnown.strokes[voice]}
      look={look}
      locked={locked}
      ride={best?.ride}
      tune={`topics/${id}`}
    />
  );
  const meaning = asTitle(bestKnown.meaning);
  if (best === undefined) {
    return (
      <div data-slot="best-line" className={cn("flex flex-col", className)}>
        {strokes}
        <p className={cn(wordsClassName, "text-muted-foreground")}>{meaning}</p>
      </div>
    );
  }
  const { playback } = best;
  const isPlaying = playback.status === "playing";
  return (
    <div data-slot="best-line" className={cn("relative -mx-3 flex flex-col px-3", className)}>
      <button
        type="button"
        data-practice=""
        aria-label={`${isPlaying ? "Stop" : "Play"}: ${meaning}`}
        onMouseDown={keepFocus}
        onClick={playback.toggle}
        className="absolute inset-x-0 -inset-y-2 rounded-3xl transition-colors duration-120 ease-settle select-none active:bg-tab-pill hover:bg-muted/60"
      />
      <span className="pointer-events-none relative block">{strokes}</span>
      <span
        aria-hidden="true"
        className={cn("pointer-events-none relative flex items-center gap-1.5", wordsClassName)}
      >
        <svg viewBox="0 0 24 24" className="size-4 shrink-0 text-foreground">
          <path
            d={isPlaying ? "M7 7h10v10H7z" : "M8 5.5v13l10.5-6.5z"}
            fill="currentColor"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinejoin="round"
          />
        </svg>
        <span className="min-w-0">{meaning}</span>
        {hint}
      </span>
      <ClipError playback={playback} className="relative text-left" />
    </div>
  );
}

const noLine: SpokenLine = { syllables: [] };
