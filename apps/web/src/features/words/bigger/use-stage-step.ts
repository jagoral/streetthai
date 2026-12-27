import { useEffect, useState } from "react";
import type { AudioPlayer } from "../../../audio/audio-player.ts";
import { useClipPlayback, type ClipPlayback } from "../../../audio/use-clip-playback.ts";
import { browserMotion } from "../../../ride/ride-motion.ts";
import { after, when, type PictureState } from "../moving/use-picture-step.ts";

export interface StageStepOptions {
  audio: AudioPlayer;
  url: string | undefined;
  /** Whether "Play all" is on: both steps of each word, and then the next word. */
  isShow: boolean;
  onDone: () => void;
}

export interface StageStep {
  readonly state: PictureState;
  readonly playback: ClipPlayback;
  readonly tap: () => void;
}

type Place = "comes" | "says" | "moves" | "rests";

/** The picture stands, and each voice moves it one step. */
export function useStageStep({ audio, url, isShow, onDone }: StageStepOptions): StageStep {
  const motion = browserMotion;
  const [step, setStep] = useState<PictureState["step"]>(0);
  const [place, setPlace] = useState<Place>("comes");
  const playback = useClipPlayback({
    audio,
    url,
    onEnd: () => setPlace("rests"),
    onBroken: () => setPlace("rests"),
  });
  const { toggle, stop, clipTime } = playback;
  const next = step === 1 ? 2 : 1;

  useEffect(() => {
    if (place !== "comes") return;
    return after(motion, 620, () => {
      setPlace("says");
      toggle();
    });
  }, [motion, place, toggle]);

  useEffect(() => {
    if (place !== "says") return;
    return when(
      motion,
      () => (clipTime()?.position ?? 0) > 0,
      () => {
        setPlace("moves");
        setStep(next);
      },
    );
  }, [clipTime, motion, next, place]);

  useEffect(() => {
    if (place !== "rests" || !isShow) return;
    return after(motion, step === 2 ? 1100 : 650, () => {
      if (step === 2) onDone();
      else {
        setPlace("says");
        toggle();
      }
    });
  }, [isShow, motion, onDone, place, step, toggle]);

  const tap = () => {
    if (playback.status === "playing") {
      stop();
      setPlace("rests");
      return;
    }
    if (step === 2) setStep(0);
    setPlace("says");
    toggle();
  };
  const isReady = place === "says" || place === "comes";
  return {
    state: motion.reduced()
      ? { step: isReady ? next : step, next: undefined }
      : { step, next: isReady ? next : undefined },
    playback,
    tap,
  };
}
