import { otherVoice } from "../conversation/conversation-places.ts";
import { SaidLine } from "./said-line.tsx";
import { StallButton, StallFrame } from "./stall-frame.tsx";
import { turnOf } from "./stall-run.ts";
import type { StallPageProps } from "./stall-talk.tsx";

/** The last answer of the seller. It stays until the Learner goes on, as every page of the talk does. */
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
  const goOn = () => send({ type: "heard-goodbye" });

  return (
    <StallFrame
      count={{ line: plan.turns.length, said: plan.turns.length, total: plan.turns.length }}
      isWide={isWide}
      onLeave={onLeave}
      keys={{ Enter: goOn }}
      next={
        <StallButton isWide={isWide} onClick={goOn}>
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
      />
    </StallFrame>
  );
}
