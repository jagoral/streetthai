import type { ReactNode } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useSlower, type SlowerStore } from "../../audio/slower-store.ts";
import type { ClipPlayback } from "../../audio/use-clip-playback.ts";
import { ClipError } from "../../components/clip-error.tsx";
import { PlayButton } from "../../components/play-button.tsx";
import { SlowerToggle } from "../../components/slower-toggle.tsx";
import { slowerThatPlays } from "../../components/slower-that-plays.ts";
import type { BallRide } from "../../ride/use-ball-ride.ts";

export interface PhrasePlayerProps {
  audio: AudioPlayer;
  playback: ClipPlayback;
  /** Names Play, and so the line it plays. */
  label: string;
  ride: BallRide;
  slower: SlowerStore;
  /** What stands right of Play and leads on. */
  onward?: ReactNode;
}

/**
 * The player at the bottom of a Phrase Card: Slower, Play as the ball, the way on, and above
 * them the line that says a clip failed.
 */
export function PhrasePlayer({ audio, playback, label, ride, slower, onward }: PhrasePlayerProps) {
  const isSlower = useSlower(slower);
  return (
    <section aria-label="Player" className="@container mx-auto max-w-[390px]">
      <div className="flex flex-col gap-3 px-2 @max-[172px]:px-0.5 @min-[320px]:px-6">
        <ClipError playback={playback} />
        <div className="grid grid-cols-[1fr_auto_1fr] items-center">
          <SlowerToggle
            slower={isSlower}
            onSlowerChange={
              slowerThatPlays(slower, {
                audio,
                isSounding: playback.status === "playing",
                play: playback.toggle,
              }).set
            }
          />
          <div className="screen-act rounded-full">
            <PlayButton playback={playback} label={label} ride={ride} size="fitted" />
          </div>
          {onward}
        </div>
      </div>
    </section>
  );
}
