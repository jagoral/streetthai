import { useEffect, useState } from "react";
import type { ClipPlayback } from "../../../audio/use-clip-playback.ts";
import { browserMotion, type RideMotion } from "../../../ride/ride-motion.ts";

export interface PictureStepOptions {
  readonly playback: Pick<ClipPlayback, "status" | "clipTime">;
  /** Whether the row waits for its clip, so that it can open first. */
  readonly isWaiting: boolean;
  /** How often the clip of the word sounded to its end. */
  readonly heard: number;
  readonly motion?: RideMotion | undefined;
}

export interface PictureState {
  /** How far the picture is. `0`: it has just come. `1`: it shows the word. `2`: the word once more, stronger. */
  readonly step: 0 | 1 | 2;
  /** The step that it gets ready for, while it stands and waits for the voice. */
  readonly next: 1 | 2 | undefined;
}

/**
 * Follows the clip of a word and gives the state of its picture. The picture comes with the tap and stands
 * until the clip sounds. Then it does what the word means together with the
 * voice. The next tap shows the next step, and the one after that starts again. A clip that was stopped
 * before it sounded leaves the picture as it stands, and the next tap shows the same step.
 */
export function usePictureStep({
  playback: { status, clipTime },
  isWaiting,
  heard,
  motion = browserMotion,
}: PictureStepOptions): PictureState {
  const [step, setStep] = useState<PictureState["step"]>(0);
  const [place, setPlace] = useState<"stands" | "moves">("stands");
  const [wasPlaying, setWasPlaying] = useState(false);
  const [lastHeard, setLastHeard] = useState(heard);
  const isPlaying = isWaiting || status === "playing";
  const next = step === 1 ? 2 : 1;
  if (isPlaying !== wasPlaying) {
    setWasPlaying(isPlaying);
    if (isPlaying) {
      setPlace("stands");
      if (step === 2) setStep(0);
    }
  }
  if (heard !== lastHeard) {
    setLastHeard(heard);
    if (place === "stands") {
      setPlace("moves");
      setStep(next);
    }
  }

  useEffect(() => {
    if (!isPlaying || place !== "stands") return;
    const look = () => {
      if ((clipTime()?.position ?? 0) > 0) {
        setPlace("moves");
        setStep(next);
      } else cancel = motion.nextFrame(look);
    };
    let cancel = motion.nextFrame(look);
    return () => cancel();
  }, [clipTime, isPlaying, motion, next, place]);

  const isReady = place === "stands";
  if (motion.reduced()) return { step: isReady ? next : step, next: undefined };
  return { step, next: isReady ? next : undefined };
}
