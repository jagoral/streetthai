import { useEffect, useState } from "react";
import type { BallPhase } from "../../../ride/ball-rider.ts";
import { MovingDrawing } from "./moving-drawings.tsx";
import { movingWords, type MovingWordId } from "./moving-words.ts";
import { useIsJustAfter } from "./sample-switch.tsx";

export interface MovingWordProps {
  id: MovingWordId;
  /** Where the ball of the word is. The picture moves when the voice starts to sound. */
  phase: BallPhase;
  isPlaying: boolean;
  /** How long the voice says the word, in ms. */
  voiceTime: number;
}

/**
 * The picture at the end of a row that does what the word means while the voice says it. Each time the word
 * plays again it goes one step further. After the last step it starts again from the beginning. It is only
 * for the eye, and with reduced motion it stands still and shows the meaning at once.
 */
export function MovingWord({ id, phase, isPlaying, voiceTime }: MovingWordProps) {
  const [step, setStep] = useState(0);
  const [wasPlaying, setWasPlaying] = useState(false);
  const [wasSounding, setWasSounding] = useState(false);
  const isSounding = useIsTime(phase === "leaving" || phase === "riding", voiceTime);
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

/** Whether the picture may move: as soon as the voice sounds, or once it has said the word. */
function useIsTime(isSounding: boolean, voiceTime: number): boolean {
  const isJustAfter = useIsJustAfter();
  const [isOver, setIsOver] = useState(false);
  useEffect(() => {
    if (!isSounding) return;
    const timer = setTimeout(() => setIsOver(true), voiceTime);
    return () => {
      clearTimeout(timer);
      setIsOver(false);
    };
  }, [isSounding, voiceTime]);
  return isJustAfter ? isOver : isSounding;
}
