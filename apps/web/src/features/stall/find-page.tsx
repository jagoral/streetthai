import type { ConversationCard, WordLine } from "@streetthai/content";
import { useState } from "react";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import { SpelledLine } from "../../components/spelled-line.tsx";
import { cn } from "../../lib/utils.ts";
import { otherVoice } from "../conversation/conversation-places.ts";
import { meantWords } from "../phrases/word-meanings.ts";
import { SaidLine } from "./said-line.tsx";
import { StallChoice } from "./stall-choice.tsx";
import { isLowScreen, StallButton, StallFrame, StallGoal, StallHeading } from "./stall-frame.tsx";
import { turnOf } from "./stall-run.ts";
import type { StallPageProps } from "./stall-talk.tsx";

/**
 * The move of the Learner: under what the seller has just said stands what they want, and they find their phrase
 * for it. From the second talk on they say it from memory before the phrases show. A wrong one says what it
 * means and leaves the others open.
 */
export function FindPage({
  plan,
  run,
  send,
  voice,
  audio,
  motion,
  isWide,
  onLeave,
}: StallPageProps) {
  const { goal, choices } = turnOf(plan, run);
  const before = run.at === 0 ? undefined : plan.turns[run.at - 1];
  const [isHeard, setIsHeard] = useState(before === undefined);
  const wrong = choices.find(({ id }) => id === run.ruledOut.at(-1));
  const { stop } = useClipPlayback({
    audio,
    url: wrong?.lines[voice].clip?.url,
    autoPlay: wrong !== undefined,
  });
  /** The very first choice comes before the Learner knows how the talk works, so its words help. */
  const showsMeanings = plan.isFirst && run.at === 0;
  const showsChoices = isHeard && !run.isFromMemory;
  const [isShown, setIsShown] = useState(false);
  const showChoices = () => {
    setIsShown(true);
    send({ type: "showed-choices" });
  };
  const choose = ({ id }: ConversationCard) => {
    stop();
    send({ type: "chose-line", id });
  };

  return (
    <StallFrame
      count={{ line: run.at + 1, said: run.at, total: plan.turns.length }}
      isWide={isWide}
      onLeave={onLeave}
      keys={{
        ...(isHeard && run.isFromMemory && { Enter: showChoices }),
        ...(showsChoices &&
          Object.fromEntries(choices.map((card, at) => [`${at + 1}`, () => choose(card)]))),
      }}
      next={
        <div
          className={cn(
            "flex flex-col",
            isHeard
              ? "motion-safe:animate-in motion-safe:duration-260 motion-safe:ease-settle motion-safe:fade-in-0"
              : "invisible",
          )}
        >
          <StallGoal takesFocus={isShown}>{goal}</StallGoal>
          <p role="status" className="pb-2 text-ui-md text-muted-foreground">
            {run.isFromMemory ? (
              "Say it aloud first, from memory."
            ) : wrong === undefined ? (
              "Which of your phrases says that?"
            ) : (
              <>
                <span className="font-medium text-foreground">Not now.</span>{" "}
                <span className={isLowScreen() ? "sr-only" : undefined}>
                  That one says “{wrong.meaning}”
                </span>
              </>
            )}
          </p>
          {run.isFromMemory ? (
            <StallButton isWide={isWide} onClick={showChoices}>
              Now find it
            </StallButton>
          ) : (
            <div
              role="group"
              aria-label={goal}
              className="flex flex-col gap-2 [@media(height<39rem)]:gap-1.5"
            >
              {choices.map((card, at) => {
                const isRuledOut = run.ruledOut.includes(card.id);
                return (
                  <StallChoice
                    key={card.id}
                    hint={isWide ? `${at + 1}` : undefined}
                    isOff={isRuledOut}
                    isRuledOut={isRuledOut}
                    onClick={() => choose(card)}
                  >
                    <span className="flex flex-wrap gap-x-[0.4em] font-sound font-semibold">
                      <SpelledLine syllables={card.lines[voice].syllables} />
                    </span>
                    {(isRuledOut || showsMeanings) && (
                      <span className="block text-ui-sm text-muted-foreground">
                        {isRuledOut ? card.meaning : meaningsOf(card.lines[voice])}
                      </span>
                    )}
                  </StallChoice>
                );
              })}
            </div>
          )}
        </div>
      }
    >
      {before === undefined ? (
        <StallHeading over="At the drinks stall">{`You have just ordered ${plan.drink}.`}</StallHeading>
      ) : (
        <SaidLine
          who="Seller"
          meaning={before.answer.meaning}
          line={before.answer.lines[otherVoice(voice)]}
          audio={audio}
          motion={motion}
          isWide={isWide}
          onHeard={() => setIsHeard(true)}
        >
          <Result picked={run.picked} right={before.question?.right} after={before.after} />
        </SaidLine>
      )}
    </StallFrame>
  );
}

/** The words one by one, without the polite word, such as "take, go back, home". */
function meaningsOf(line: WordLine): string {
  const words = meantWords(line).map(({ meaning }) => meaning);
  return (line.particle === undefined ? words : words.slice(0, -1)).join(", ");
}

interface ResultProps {
  picked: string | undefined;
  right: string | undefined;
  after: string | undefined;
}

/** Whether the last pick was right, and what the answer of the seller means for the Learner. */
function Result({ picked, right, after }: ResultProps) {
  if (picked === undefined && after === undefined) return null;
  return (
    <p className="pt-2 text-ui-md text-muted-foreground [@media(height<39rem)]:pt-1">
      {picked !== undefined && (
        <span className="font-medium text-foreground">
          {picked === right ? "Right." : `Not quite. You chose “${picked}”.`}
        </span>
      )}{" "}
      {after}
    </p>
  );
}
