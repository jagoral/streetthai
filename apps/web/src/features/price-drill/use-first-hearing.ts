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
import { useHeard, useLostEnd, useStoppedClip } from "./use-heard.ts";

export interface FirstHearingOptions {
  audio: AudioPlayer;
  url: string;
  /** Plays the clip a moment after the question opens. */
  playsByItself: boolean;
  /** Whether the Learner may pick once they stopped the clip. A price needs its whole clip. */
  stopCounts?: boolean;
  /** Another speed, and a start of the clip by something else than Play. */
  replay?: Pick<ClipPlaybackOptions, "autoPlay" | "turn" | "playbackRate">;
  /** `onBroken` of `useClipPlayback`. */
  onBroken?: ClipPlaybackOptions["onBroken"];
  motion: RideMotion;
}

export interface FirstHearing {
  readonly playback: ClipPlayback;
  readonly sound: LineSound;
  /** Whether the clip came to its end once, or was stopped where that counts, so that the Learner may pick. */
  readonly isHeard: boolean;
  /**
   * Plays or stops the clip on a tap, which also calls off the start by itself. A tap right after that start was
   * meant to play, so it does not stop the clip.
   */
  readonly play: () => void;
}

/** The clip of a question on a phone, which has to be heard once before the pick. */
export function useFirstHearing({
  audio,
  url,
  playsByItself,
  stopCounts = false,
  replay,
  onBroken,
  motion,
}: FirstHearingOptions): FirstHearing {
  const heard = useHeard();
  const [waitsToPlay, setWaitsToPlay] = useState(playsByItself);
  const [justStarted, setJustStarted] = useState(false);
  const playback = useClipPlayback({ audio, url, ...replay, onEnd: heard.hear, onBroken });
  const sound = useLineSound(playback, motion);
  const { toggle, clipTime } = playback;
  const isStartedElsewhere = replay?.autoPlay === true;

  useEffect(() => {
    if (!waitsToPlay || isStartedElsewhere) return;
    return afterTime(motion, pauseBeforeClip, () => {
      setWaitsToPlay(false);
      setJustStarted(true);
      toggle();
    });
  }, [isStartedElsewhere, motion, toggle, waitsToPlay]);

  useEffect(() => {
    if (!justStarted) return;
    return afterTime(motion, lateTap, () => setJustStarted(false));
  }, [justStarted, motion]);

  useLostEnd({ ...heard, isSounding: sound.isSounding, clipTime, motion });
  useStoppedClip(heard, playback.status, stopCounts);

  return {
    playback,
    sound,
    isHeard: heard.isHeard,
    play() {
      if (justStarted && playback.status === "playing") return;
      setWaitsToPlay(false);
      toggle();
    },
  };
}

const pauseBeforeClip = 700;
/** How long after the start by itself a tap still means Play, in ms. */
const lateTap = 600;
