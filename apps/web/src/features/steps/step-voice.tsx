import { useEffect, useRef, useState } from "react";

export interface StepVoiceProps {
  /** What the step says once it is quiet, with what the main button does now. */
  text: string;
  step: number;
  /** Whether nothing plays, waits to play or moves. */
  isSilent: boolean;
  /** Whether its clip could not play. The button changes a moment later. */
  hasFailed: boolean;
  /** Whether the step was heard, or is shown after another one, so that there is something to say. */
  isHeard: boolean;
}

/** Tells a screen reader about a step each time its clip has ended, or at once when no clip plays. */
export function StepVoice({ text, step, isSilent, hasFailed, isHeard }: StepVoiceProps) {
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
    setSaid(text);
  }, [hasFailed, isHeard, isSilent, step, text]);

  return (
    <p role="status" data-slot="step-voice" className="sr-only">
      {said}
    </p>
  );
}
