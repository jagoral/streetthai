import { SaidLine } from "./said-line.tsx";
import { StallButton, StallFrame, StallGoal } from "./stall-frame.tsx";
import { countOf, turnOf } from "./stall-run.ts";
import type { StallPageProps } from "./stall-talk.tsx";

/**
 * The line that the Learner found, in their own voice. They say it with the voice, as often as they want, and the
 * seller answers only once they press the button.
 */
export function SayPage({
  plan,
  run,
  send,
  voice,
  audio,
  motion,
  isWide,
  onLeave,
}: StallPageProps) {
  if (run.way === undefined) return null;
  const { own } = run.way;
  const isDecision = turnOf(plan, run).ways.length > 1;
  const goOn = () => send({ type: "said-line" });

  return (
    <StallFrame
      count={countOf(plan, run)}
      picture={run.story.drink?.slug}
      isWide={isWide}
      onLeave={onLeave}
      keys={{ Enter: goOn }}
      next={
        <>
          <StallGoal>{isDecision ? "" : "Right. "}Say it aloud with the voice.</StallGoal>
          <StallButton isWide={isWide} onClick={goOn}>
            I said it
          </StallButton>
        </>
      }
    >
      <SaidLine
        who="You"
        meaning={own.meaning}
        line={own.lines[voice]}
        audio={audio}
        motion={motion}
        isWide={isWide}
      />
    </StallFrame>
  );
}
