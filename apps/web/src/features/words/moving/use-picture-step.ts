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

/** How far a picture is. `0`: it waits for the voice. `1`: it shows the word. `2`: the surprise. */
export type PictureStep = 0 | 1 | 2;

/**
 * Follows the clip of a word. The picture takes a step each time the word was said, and it starts again after
 * the last one. Once the Learner has seen both steps, there is only the first.
 */
export function usePictureStep({
  wordId,
  line,
  playback: { status, clipTime },
  motion = browserMotion,
  seen,
}: PictureStepOptions): PictureStep {
  const [step, setStep] = useState<PictureStep>(0);
  const [wasPlaying, setWasPlaying] = useState(false);
  const isPlaying = status === "playing";
  if (isPlaying !== wasPlaying) {
    setWasPlaying(isPlaying);
    if (isPlaying && (step === 2 || seen.has(wordId))) setStep(0);
  }

  useEffect(() => {
    if (!isPlaying) return;
    const { timing } = line.clip ?? {};
    const moment = (movesWith === "end" ? timing?.ends.at(-1) : timing?.starts[0]) ?? 0;
    const look = () => {
      const time = clipTime();
      if (time === undefined || time.position === 0 || time.position < moment) {
        cancel = motion.nextFrame(look);
        return;
      }
      setStep((last) => (last === 1 ? 2 : 1));
    };
    let cancel = motion.nextFrame(look);
    return () => cancel();
  }, [clipTime, isPlaying, line, motion]);

  useEffect(() => {
    if (step === 2) seen.add(wordId);
  }, [seen, step, wordId]);

  return step;
}

/** The moment of the voice at which a picture moves: the `end` of the word, so that the eye follows the tone first, or its `start`. */
const movesWith: VoiceMoment = "end";

type VoiceMoment = "start" | "end";
