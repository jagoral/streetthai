import { otherVoice } from "../conversation/conversation-places.ts";
import { PickResult } from "./pick-result.tsx";
import { SaidLine } from "./said-line.tsx";
import { StallButton, StallFrame } from "./stall-frame.tsx";
import { countOf } from "./stall-run.ts";
import type { StallPageProps } from "./stall-talk.tsx";

/** An answer of the seller that no line of the Learner follows at once. It stays until the Learner goes on, as every page of the talk does. */
export function ReplyPage({
  plan,
  run,
  send,
  voice,
  audio,
  motion,
  isWide,
  onLeave,
}: StallPageProps) {
  if (run.heard === undefined) return null;
  const { card } = run.heard;
  const goOn = () => send({ type: "went-on" });

  return (
    <StallFrame
      count={countOf(plan, run)}
      picture={run.story.drink?.slug}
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
        meaning={card.meaning}
        line={card.lines[otherVoice(voice)]}
        audio={audio}
        motion={motion}
        isWide={isWide}
      >
        <PickResult heard={run.heard} />
      </SaidLine>
    </StallFrame>
  );
}
