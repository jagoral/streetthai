import type { WordLine } from "@streetthai/content";
import type { ReactNode } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import { ClipError } from "../../components/play-button.tsx";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { useBallRide } from "../../ride/use-ball-ride.ts";
import { AnswerWords } from "../answer-drill/answer-words.tsx";
import { PlayGlyph } from "../steps/step-player.tsx";
import { isLowScreen, StallHeading } from "./stall-frame.tsx";

/** `whole`: the line sounded to its end. `cut`: it could not play, or somebody stopped it. */
export type Hearing = "whole" | "cut";

export interface SaidLineProps {
  who: "Seller" | "You";
  meaning: string;
  line: WordLine;
  audio: AudioPlayer;
  motion: RideMotion;
  isWide: boolean;
  /** Called each time the line is over, however it ended, so that the talk never waits for a sound. */
  onHeard: (hearing: Hearing) => void;
  children?: ReactNode;
}

/** A line that was just said: its English, its words over their curves, and the sound, which plays by itself. */
export function SaidLine({
  who,
  meaning,
  line,
  audio,
  motion,
  isWide,
  onHeard,
  children,
}: SaidLineProps) {
  const playback = useClipPlayback({
    audio,
    url: line.clip?.url,
    autoPlay: true,
    onEnd: () => onHeard("whole"),
    onBroken: () => onHeard("cut"),
  });
  const ride = useBallRide({ playback, line, motion });
  const isPlaying = playback.status === "playing";

  function playOrStop() {
    playback.toggle();
    if (isPlaying) onHeard("cut");
  }

  return (
    <>
      <StallHeading over={who} isPreview={line.clip?.source === "preview"}>
        {meaning}
      </StallHeading>
      <div className="pt-5 [@media(height<39rem)]:pt-2">
        <AnswerWords line={line} largest={largestWord(isWide)} ride={ride} />
      </div>
      {children}
      <button
        type="button"
        aria-pressed={isPlaying}
        onClick={playOrStop}
        className="-ml-2.5 flex min-h-11 touch-control items-center gap-1.5 self-start rounded-full px-2.5 text-ui-md transition-colors duration-120 hover:bg-muted active:bg-muted"
      >
        <PlayGlyph sounds={isPlaying} className="size-4.5 shrink-0" />
        Hear it again
      </button>
      <ClipError playback={playback} className="text-left" />
    </>
  );
}

function largestWord(isWide: boolean): number {
  if (isLowScreen()) return isWide ? 36 : 25;
  return isWide ? 46 : 32;
}
