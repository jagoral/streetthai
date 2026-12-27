import { useEffect, useState } from "react";
import { otherVoice } from "../conversation/conversation-places.ts";
import { afterTime } from "../price-drill/after-time.ts";
import { SaidLine, type Hearing } from "./said-line.tsx";
import { StallButton, StallFrame } from "./stall-frame.tsx";
import { turnOf } from "./stall-run.ts";
import type { StallPageProps } from "./stall-talk.tsx";

/** The last answer of the seller. The end comes by itself once it was heard. */
export function GoodbyePage({
  plan,
  run,
  send,
  voice,
  audio,
  motion,
  isWide,
  onLeave,
}: StallPageProps) {
  const { answer } = turnOf(plan, run);
  const [hearing, setHearing] = useState<Hearing | undefined>();
  const goOn = () => send({ type: "heard-goodbye" });

  useEffect(() => {
    if (hearing !== "whole") return;
    return afterTime(motion, restAfterGoodbye, () => send({ type: "heard-goodbye" }));
  }, [hearing, motion, send]);

  return (
    <StallFrame
      count={{ said: plan.turns.length, total: plan.turns.length }}
      isWide={isWide}
      onLeave={onLeave}
      keys={{ Enter: goOn }}
      next={
        <StallButton isWide={isWide} isQuiet onClick={goOn}>
          Go on
        </StallButton>
      }
    >
      <SaidLine
        who="Seller"
        meaning={answer.meaning}
        line={answer.lines[otherVoice(voice)]}
        audio={audio}
        motion={motion}
        isWide={isWide}
        onHeard={setHearing}
      />
    </StallFrame>
  );
}

/** In ms. */
const restAfterGoodbye = 900;
