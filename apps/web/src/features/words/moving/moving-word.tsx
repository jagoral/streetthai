import { useState } from "react";
import type { BallPhase } from "../../../ride/ball-rider.ts";
import { MovingDrawing } from "./moving-drawings.tsx";
import { movingWords, type MovingWordId } from "./moving-words.ts";

export interface MovingWordProps {
  id: MovingWordId;
  /** Where the ball of the word is. The picture moves when the voice starts to sound. */
  phase: BallPhase;
  isPlaying: boolean;
}

/**
 * The picture at the end of a row that does what the word means while the voice says it. Each time the word
 * plays again it goes one step further. After the last step it starts again from the beginning. It is only
 * for the eye, and with reduced motion it stands still and shows the meaning at once.
 */
export function MovingWord({ id, phase, isPlaying }: MovingWordProps) {
  const [step, setStep] = useState(0);
  const [wasPlaying, setWasPlaying] = useState(false);
  const [wasSounding, setWasSounding] = useState(false);
  const isSounding = phase === "leaving" || phase === "riding";
  if (isPlaying !== wasPlaying) {
    setWasPlaying(isPlaying);
    if (isPlaying && step === movingWords[id]) setStep(0);
  }
  if (isSounding !== wasSounding) {
    setWasSounding(isSounding);
    if (isSounding) setStep(Math.min(movingWords[id], step + 1));
  }
  return (
    <span aria-hidden="true" className="moving-word-room">
      <span data-slot="moving-word" data-step={step} className="moving-word">
        <MovingDrawing id={id} />
      </span>
    </span>
  );
}
