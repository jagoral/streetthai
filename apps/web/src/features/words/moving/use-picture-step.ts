import { useEffect, useRef, useState, type RefObject } from "react";
import type { ClipPlayback } from "../../../audio/use-clip-playback.ts";
import { browserMotion, type RideMotion } from "../../../ride/ride-motion.ts";
import type { SeenPictures } from "./seen-pictures.ts";

export interface PictureStepOptions {
  readonly wordId: string;
  readonly playback: Pick<ClipPlayback, "status" | "toggle" | "stop">;
  /** How often the clip of the word sounded to its end. */
  readonly heard: number;
  readonly motion?: RideMotion | undefined;
  readonly seen: SeenPictures;
}

export interface PictureState {
  /** How far the picture is. `0`: it has just come. `1`: it shows the word. `2`: the surprise. */
  readonly step: 0 | 1 | 2;
  /** Whether it stands as it is and may not move: before its step, or because the Learner knows it. */
  readonly stands: boolean;
}

export interface PictureStep {
  /** The picture, or nothing while it is away. */
  readonly state: PictureState | undefined;
  /** The element of the picture, to know when it has come to rest. */
  readonly picture: RefObject<HTMLSpanElement | null>;
}

/**
 * Follows the clip of a word. While the voice speaks there is no picture, so that the ear and the tone line
 * come first. After a short breath it comes, stands for a moment and takes its step. When it has come to
 * rest, the word sounds once more, so that the last thing is the Thai word. Once the Learner has seen both
 * steps, the picture of the first comes and stands, and the word sounds once.
 */
export function usePictureStep({
  wordId,
  playback: { status, toggle, stop },
  heard,
  motion = browserMotion,
  seen,
}: PictureStepOptions): PictureStep {
  const [step, setStep] = useState<PictureState["step"]>(0);
  const [place, setPlace] = useState<PicturePlace>("away");
  const [isKnown, setIsKnown] = useState(() => seen.has(wordId));
  const [wasPlaying, setWasPlaying] = useState(false);
  const [lastHeard, setLastHeard] = useState(heard);
  const picture = useRef<HTMLSpanElement>(null);
  const isPlaying = status === "playing";
  if (isPlaying !== wasPlaying) {
    setWasPlaying(isPlaying);
    if (isPlaying && place !== "says") {
      const knows = seen.has(wordId);
      setIsKnown(knows);
      setPlace("away");
      if (knows) setStep(1);
    }
    if (!isPlaying && place === "says") setPlace("rests");
  }
  if (heard !== lastHeard) {
    setLastHeard(heard);
    if (place === "away") setPlace("waits");
  }

  useEffect(() => {
    if (place !== "waits") return;
    return after(motion, breath, () => setPlace(isKnown ? "rests" : "stands"));
  }, [isKnown, motion, place]);

  useEffect(() => {
    if (place !== "stands") return;
    return after(motion, motion.reduced() ? 0 : standsFor, () => {
      setPlace("moves");
      setStep((last) => (last === 1 ? 2 : 1));
    });
  }, [motion, place]);

  useEffect(() => {
    if (step === 2) seen.add(wordId);
  }, [seen, step, wordId]);

  useEffect(() => {
    if (place !== "moves") return;
    const drawn = picture.current;
    if (drawn === null || !drawn.checkVisibility()) return;
    let isCurrent = true;
    let cancel = () => {};
    const say = () => {
      if (document.visibilityState !== "visible") return;
      setPlace("says");
      toggle();
    };
    const rest = () => {
      isCurrent = false;
      cancel();
      setPlace("rests");
    };
    const movements = drawn.getAnimations({ subtree: true }).map(({ finished }) => finished);
    void Promise.allSettled(movements).then(() => {
      if (isCurrent) cancel = after(motion, motion.reduced() ? looksFor : restsFor, say);
    });
    const endListening = onEveryPress(rest);
    return () => {
      isCurrent = false;
      cancel();
      endListening();
    };
  }, [motion, place, toggle]);

  useEffect(() => {
    if (place !== "says") return;
    const endListening = onEveryPress(stop);
    return () => {
      endListening();
      stop();
    };
  }, [place, stop]);

  const isAway = place === "away" || place === "waits";
  return {
    state: isAway
      ? undefined
      : { step, stands: place === "stands" || (place === "rests" && isKnown) },
    picture,
  };
}

type PicturePlace = "away" | "waits" | "stands" | "moves" | "says" | "rests";

/** The empty moment between the end of the clip and the picture, in ms. */
const breath = 300;

/** How long a picture stands before it moves, in ms, so that the eye finds it. */
const standsFor = 260;

/** The time between the end of the movement and the word that comes back, in ms. */
const restsFor = 250;

/** The same with reduced motion, where the Learner first has to look at the still picture. */
const looksFor = 700;

/** Calls `act` on the first frame that is at least `wait` ms later. Returns how to cancel it. */
function after(motion: RideMotion, wait: number, act: () => void): () => void {
  let since: number | undefined;
  const look = (time: number) => {
    since ??= time;
    if (time - since >= wait) act();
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
