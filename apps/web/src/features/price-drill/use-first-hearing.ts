import { useEffect, useState } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import {
  useClipPlayback,
  type ClipPlayback,
  type ClipPlaybackOptions,
} from "../../audio/use-clip-playback.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { afterTime } from "./after-time.ts";
import { useLineSound, type LineSound } from "./sound-line.tsx";
import { useHeard, useLostEnd } from "./use-heard.ts";

export interface FirstHearingOptions {
  audio: AudioPlayer;
  url: string;
  /** Plays the clip a moment after the question opens. */
  playsByItself: boolean;
  /** Another speed, and a start of the clip by something else than Play. */
  replay?: Pick<ClipPlaybackOptions, "autoPlay" | "turn" | "playbackRate">;
  motion: RideMotion;
}

export interface FirstHearing {
  readonly playback: ClipPlayback;
  readonly sound: LineSound;
  /** Whether the clip came to its end once, so that the Learner may pick. */
  readonly isHeard: boolean;
  /** Plays or stops the clip on a tap, which also calls off the start by itself. */
  readonly play: () => void;
}

/** The clip of a question on a phone, which has to be heard once before the pick. */
export function useFirstHearing({
  audio,
  url,
  playsByItself,
  replay,
  motion,
}: FirstHearingOptions): FirstHearing {
  const heard = useHeard();
  const [waitsToPlay, setWaitsToPlay] = useState(playsByItself);
  const playback = useClipPlayback({ audio, url, ...replay, onEnd: heard.hear });
  const sound = useLineSound(playback, motion);
  const { toggle, clipTime } = playback;

  useEffect(() => {
    if (!waitsToPlay) return;
    return afterTime(motion, pauseBeforeClip, () => {
      setWaitsToPlay(false);
      toggle();
    });
  }, [motion, toggle, waitsToPlay]);

  useLostEnd({ ...heard, isSounding: sound.isSounding, clipTime, motion });

  return {
    playback,
    sound,
    isHeard: heard.isHeard,
    play() {
      setWaitsToPlay(false);
      toggle();
    },
  };
}

const pauseBeforeClip = 700;
