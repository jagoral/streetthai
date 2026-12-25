import { useEffect, useRef, useState } from "react";
import { spokenStep, type BuildUpWords } from "./step-words.ts";

export interface StepVoiceProps {
  words: BuildUpWords;
  step: number;
  /** Whether nothing plays, waits to play or moves. */
  isSilent: boolean;
  /** Whether its clip could not play. The button changes a moment later. */
  hasFailed: boolean;
  /** Whether the step was heard, or is shown after another one, so that there is something to say. */
  isHeard: boolean;
  /** What the main button does now. */
  button: string;
}

/** Tells a screen reader about a step each time its clip has ended, or at once when no clip plays. */
export function StepVoice({ words, step, isSilent, hasFailed, isHeard, button }: StepVoiceProps) {
  const [said, setSaid] = useState("");
  const told = useRef<number | undefined>(undefined);
  const first = useRef(step);

  useEffect(() => {
    if (step !== first.current) first.current = -1;
    const isOpening = step === first.current && !isHeard;
    if (!isSilent) {
      told.current = undefined;
      setSaid("");
      return;
    }
    if (isOpening || (hasFailed && !isHeard) || told.current === step) return;
    told.current = step;
    setSaid(`${spokenStep(words, step)} ${button}.`);
  }, [button, hasFailed, isHeard, isSilent, step, words]);

  return (
    <p role="status" data-slot="step-voice" className="sr-only">
      {said}
    </p>
  );
}
