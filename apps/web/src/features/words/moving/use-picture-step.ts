import { useEffect, useState } from "react";
import type { ClipPlayback } from "../../../audio/use-clip-playback.ts";
import { browserMotion, type RideMotion } from "../../../ride/ride-motion.ts";
import type { SeenPictures } from "./seen-pictures.ts";

export interface PictureStepOptions {
  readonly wordId: string;
  readonly playback: Pick<ClipPlayback, "status" | "toggle" | "stop" | "clipTime">;
  /** How often the clip of the word sounded to its end. */
  readonly heard: number;
  readonly motion?: RideMotion | undefined;
  readonly seen: SeenPictures;
}

export interface PictureState {
  /** How far the picture is. `0`: it has just come. `1`: it shows the word. `2`: the word once more, stronger. */
  readonly step: 0 | 1 | 2;
  /** The step that it gets ready for, while it stands and waits for the voice. */
  readonly next: 1 | 2 | undefined;
}

/**
 * Follows the clip of a word and gives the state of its picture, or nothing while there is none. The first
 * voice of a tap has no picture, so that the ear and the tone line come first. After a short breath the
 * picture comes and stands. Then the word sounds once more, and the picture does what it means together
 * with the voice. Once the Learner has seen both steps, the word sounds once and the picture moves after it.
 */
export function usePictureStep({
  wordId,
  playback: { status, toggle, stop, clipTime },
  heard,
  motion = browserMotion,
  seen,
}: PictureStepOptions): PictureState | undefined {
  const [step, setStep] = useState<PictureState["step"]>(0);
  const [isKnown, setIsKnown] = useState(false);
  const [place, setPlace] = useState<PicturePlace>("away");
  const [wasPlaying, setWasPlaying] = useState(false);
  const [lastHeard, setLastHeard] = useState(heard);
  const isPlaying = status === "playing";
  const next = step === 1 ? 2 : 1;
  if (isPlaying !== wasPlaying) {
    setWasPlaying(isPlaying);
    if (isPlaying && place !== "says") {
      setPlace("away");
      setIsKnown(seen.has(wordId));
      if (step === 2) setStep(0);
    }
    if (!isPlaying && place === "says") {
      setPlace("rests");
      setStep(next);
    }
    if (!isPlaying && place === "moves") setPlace("rests");
  }
  if (heard !== lastHeard) {
    setLastHeard(heard);
    if (place === "away") setPlace("waits");
  }

  useEffect(() => {
    if (place !== "waits") return;
    return after(motion, breath, () => setPlace("stands"));
  }, [motion, place]);

  useEffect(() => {
    if (place !== "stands") return;
    const cancel = after(
      motion,
      isKnown ? glanceFor : motion.reduced() ? looksFor : standsFor,
      () => {
        if (isKnown) {
          setPlace("rests");
          setStep(next);
          return;
        }
        if (document.visibilityState !== "visible") return;
        setPlace("says");
        toggle();
      },
    );
    const endListening = onEveryPress(() => {
      setPlace("rests");
      setStep(next);
    });
    return () => {
      cancel();
      endListening();
    };
  }, [isKnown, motion, next, place, toggle]);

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
    if (step === 2) seen.add(wordId);
  }, [seen, step, wordId]);

  const speaks = place === "says" || place === "moves";
  useEffect(() => {
    if (!speaks) return;
    const endListening = onEveryPress(stop);
    return () => {
      endListening();
      stop();
    };
  }, [speaks, stop]);

  if (place === "away" || place === "waits") return undefined;
  const isReady = place === "stands" || place === "says";
  if (motion.reduced()) return { step: isReady ? next : step, next: undefined };
  return { step, next: isReady ? next : undefined };
}

type PicturePlace = "away" | "waits" | "stands" | "says" | "moves" | "rests";

/** The empty moment between the end of the clip and the picture, in ms. */
const breath = 260;

/** How long a picture stands before the voice moves it, in ms, so that the eye finds it. */
const standsFor = 520;

/** The same with reduced motion, where the Learner has a still picture to look at. */
const looksFor = 900;

/** How long the picture of a known word stands before it moves by itself, in ms. */
const glanceFor = 200;

/** Calls `act` on the first frame that is at least `wait` ms later. Returns how to cancel it. */
function after(motion: RideMotion, wait: number, act: () => void): () => void {
  let since: number | undefined;
  return when(
    motion,
    (time) => {
      since ??= time;
      return time - since >= wait;
    },
    act,
  );
}

/** Calls `act` on the first frame on which `isTime`. Returns how to cancel it. */
function when(motion: RideMotion, isTime: (time: number) => boolean, act: () => void): () => void {
  const look = (time: number) => {
    if (isTime(time)) act();
    else cancel = motion.nextFrame(look);
  };
  let cancel = motion.nextFrame(look);
  return () => cancel();
}

/** Calls `act` before whatever the click or the key is for. Returns how to end that. */
function onEveryPress(act: () => void): () => void {
  document.addEventListener("click", act, true);
  document.addEventListener("keydown", act, true);
  return () => {
    document.removeEventListener("click", act, true);
    document.removeEventListener("keydown", act, true);
  };
}
