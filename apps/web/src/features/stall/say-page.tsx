import { useEffect, useState } from "react";
import { afterTime } from "../price-drill/after-time.ts";
import { SaidLine, type Hearing } from "./said-line.tsx";
import { StallButton, StallFrame, StallGoal } from "./stall-frame.tsx";
import { pauseToSay } from "./stall-pause.ts";
import { turnOf } from "./stall-run.ts";
import type { StallPageProps } from "./stall-talk.tsx";

/**
 * The line that the Learner found, in their own voice. They say the first one with it and press a button. After
 * each later one the talk waits as long as the line takes, and then the seller answers. A tap ends the pause too.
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
  const { own } = turnOf(plan, run);
  const line = own.lines[voice];
  const [hearing, setHearing] = useState<Hearing | undefined>();
  const isFirst = run.at === 0;
  const goesOn = !isFirst && hearing === "whole";
  const pause = pauseToSay(line.clip?.timing?.length);
  const goOn = () => send({ type: "said-line" });

  useEffect(() => {
    if (!goesOn) return;
    return afterTime(motion, pause, () => send({ type: "said-line" }));
  }, [goesOn, motion, pause, send]);

  return (
    <StallFrame
      count={{ said: run.at, total: plan.turns.length }}
      isWide={isWide}
      onLeave={onLeave}
      keys={{ Enter: goOn }}
      next={
        <>
          <div role="status">
            <StallGoal>
              {isFirst
                ? "Right. Say it aloud with the voice."
                : hearing === undefined
                  ? "Right. Listen, then say it."
                  : "Your turn to say it."}
            </StallGoal>
          </div>
          <StallButton isWide={isWide} isQuiet={!isFirst} onClick={goOn}>
            {isFirst ? "I said it" : "Go on"}
          </StallButton>
        </>
      }
    >
      <SaidLine
        who="You"
        meaning={own.meaning}
        line={line}
        audio={audio}
        motion={motion}
        isWide={isWide}
        onHeard={setHearing}
      />
    </StallFrame>
  );
}
