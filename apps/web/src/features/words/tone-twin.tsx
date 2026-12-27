import type { Voice } from "@streetthai/content";
import { useId } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import { useVoiced } from "../../components/device-marks.tsx";
import { ClipError } from "../../components/play-button.tsx";
import { ToneSyllables } from "../../components/tone-syllables.tsx";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { useBallRide } from "../../ride/use-ball-ride.ts";
import { ignoreHeldKey, keepFocus } from "../../stage/stage-keys.ts";
import type { RowCard } from "../phrases/phrase-row.tsx";
import { rowLabel } from "./set-words.ts";
import { LineSign } from "./verb-uses.tsx";

export interface ToneTwinsProps {
  /** The two words, in the order of their set. */
  cards: readonly RowCard[];
  voice: Voice;
  audio: AudioPlayer;
  motion: RideMotion | undefined;
  /** Hears that one of them starts to play. */
  onPlay: () => void;
}

/**
 * Two words that differ only by their tone, side by side, so that both can be heard one right after the other.
 * A tap plays one of them once, and the open word over them stays as it is.
 */
export function ToneTwins({ cards, ...twin }: ToneTwinsProps) {
  const titleId = useId();
  return (
    <div role="group" aria-labelledby={titleId} data-slot="tone-twins" className="tone-twins">
      <p id={titleId} className="pt-0.5 pb-1 text-ui-sm text-muted-foreground">
        The same sounds, another tone:
      </p>
      <div className="grid grid-cols-2 gap-2">
        {cards.map((card) => (
          <Twin key={card.id} card={card} {...twin} />
        ))}
      </div>
    </div>
  );
}

interface TwinProps extends Omit<ToneTwinsProps, "cards"> {
  card: RowCard;
}

function Twin({ card: { meaning, lines }, voice, audio, motion, onPlay }: TwinProps) {
  const errorId = useId();
  const voiced = useVoiced();
  const line = lines[voice];
  const playback = useClipPlayback({ audio, url: line.clip?.url });
  const ride = useBallRide({ playback, line, motion });
  const isPlaying = playback.status === "playing";
  return (
    <div className="min-w-0">
      <div className="tone-twin">
        <button
          type="button"
          {...voiced}
          aria-label={`Compare ${rowLabel(meaning, line.syllables)}`}
          aria-current={isPlaying || undefined}
          aria-describedby={playback.status === "failed" ? errorId : undefined}
          onClick={() => {
            onPlay();
            playback.toggle();
          }}
          onMouseDown={keepFocus}
          onKeyDown={ignoreHeldKey}
          className="verb-use tone-twin-play"
        >
          <LineSign isPlaying={isPlaying} />
        </button>
        <div aria-hidden="true" className="tone-twin-word">
          <span className="text-ui-md">{meaning}</span>
          <ToneSyllables syllables={line.syllables} size="list" ride={ride} ring={false} />
        </div>
      </div>
      <div id={errorId} className="empty:hidden">
        <ClipError playback={playback} className="pb-2 text-left text-pretty" />
      </div>
    </div>
  );
}
