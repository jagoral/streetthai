import type { SpokenLine } from "@streetthai/content";
import { useEffect, useState } from "react";
import type { ClipPlayback } from "../../../audio/use-clip-playback.ts";
import { browserMotion, type RideMotion } from "../../../ride/ride-motion.ts";
import type { SeenPictures } from "./seen-pictures.ts";

export interface PictureStepOptions {
  readonly wordId: string;
  readonly line: SpokenLine;
  readonly playback: Pick<ClipPlayback, "status" | "clipTime">;
  readonly motion?: RideMotion | undefined;
  readonly seen: SeenPictures;
}

export interface PictureState {
  /** How far the picture is. `0`: it has just come. `1`: it shows the word. `2`: the surprise. */
  readonly step: 0 | 1 | 2;
  /** Whether it has just come and still stands as it was, before it takes its step. */
  readonly stands: boolean;
}

/**
 * Follows the clip of a word. While the voice speaks there is no picture, so that the ear and the tone line
 * come first. Then it comes, stands for a moment as it was, and takes a step. It starts again after the last
 * one, and once the Learner has seen both steps, there is only the first.
 */
export function usePictureStep({
  wordId,
  line,
  playback: { status, clipTime },
  motion = browserMotion,
  seen,
}: PictureStepOptions): PictureState | undefined {
  const [step, setStep] = useState<PictureState["step"]>(0);
  const [place, setPlace] = useState<"away" | "stands" | "moves">("away");
  const [wasPlaying, setWasPlaying] = useState(false);
  const isPlaying = status === "playing";
  if (isPlaying !== wasPlaying) {
    setWasPlaying(isPlaying);
    if (isPlaying) {
      setPlace("away");
      if (step === 2 || seen.has(wordId)) setStep(0);
    }
  }

  useEffect(() => {
    if (!isPlaying) return;
    const { timing } = line.clip ?? {};
    const moment = (comesWith === "end" ? timing?.ends.at(-1) : timing?.starts[0]) ?? 0;
    const look = () => {
      const time = clipTime();
      if (time === undefined || time.position === 0 || time.position < moment) {
        cancel = motion.nextFrame(look);
        return;
      }
      setPlace("stands");
    };
    let cancel = motion.nextFrame(look);
    return () => cancel();
  }, [clipTime, isPlaying, line, motion]);

  useEffect(() => {
    if (place !== "stands") return;
    const wait = motion.reduced() ? 0 : standsFor;
    let since: number | undefined;
    const stand = (time: number) => {
      since ??= time;
      if (time - since < wait) {
        cancel = motion.nextFrame(stand);
        return;
      }
      setPlace("moves");
      setStep((last) => (last === 1 ? 2 : 1));
    };
    let cancel = motion.nextFrame(stand);
    return () => cancel();
  }, [place, motion]);

  useEffect(() => {
    if (step === 2) seen.add(wordId);
  }, [seen, step, wordId]);

  return place === "away" ? undefined : { step, stands: place === "stands" };
}

/** The moment of the voice at which a picture comes: the `end` of the word, so that the eye follows the tone first, or its `start`. */
const comesWith: VoiceMoment = "end";

type VoiceMoment = "start" | "end";

/** How long a picture stands before it moves, in ms, so that the eye finds it. */
const standsFor = 260;
