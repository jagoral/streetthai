import type { ConversationCard, StallDrink, WordLine } from "@streetthai/content";
import { useState } from "react";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import { SpelledLine } from "../../components/spelled-line.tsx";
import { cn } from "../../lib/utils.ts";
import { DishPicture } from "../food/dish-picture.tsx";
import { otherVoice } from "../conversation/conversation-places.ts";
import { meantWords } from "../phrases/word-meanings.ts";
import { PickResult } from "./pick-result.tsx";
import { SaidLine } from "./said-line.tsx";
import { StallChoice } from "./stall-choice.tsx";
import { isLowScreen, StallButton, StallFrame, StallGoal, StallHeading } from "./stall-frame.tsx";
import { isSaidAtOnce, isTriedFromMemory, type StallPlan } from "./stall-plan.ts";
import { countOf, turnOf } from "./stall-run.ts";
import type { StallPageProps } from "./stall-talk.tsx";

/**
 * The move of the Learner: under what the seller has just said stands what they want, and they find their phrase
 * for it, or decide between phrases that all fit. What they have said here before they say from memory before the phrases show.
 * A wrong one says what it means and leaves the others open.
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
  const turn = turnOf(plan, run);
  const { goal, choices, ways } = turn;
  const isAtOnce = isSaidAtOnce(plan, run.step, turn);
  const { heard } = run;
  const isDecision = ways.length > 1;
  const [isHeard, setIsHeard] = useState(heard === undefined);
  const wrong = choices.find(({ id }) => id === run.ruledOut.at(-1));
  const { stop } = useClipPlayback({
    audio,
    url: wrong?.lines[voice].clip?.url,
    autoPlay: wrong !== undefined,
  });
  /** Nobody can decide between words that they don't understand. */
  const needsMeanings = isDecision && !isTriedFromMemory(plan, turn);
  const showsMeaning = (id: string) => needsMeanings || !plan.known.has(id);
  const showsChoices = isHeard && !run.isFromMemory;
  const [isShown, setIsShown] = useState(false);
  const goOn = () => {
    if (isAtOnce) return send({ type: "recalled" });
    setIsShown(true);
    send({ type: "showed-choices" });
  };
  const choose = ({ id }: ConversationCard) => {
    stop();
    send({ type: "chose-line", id });
  };

  return (
    <StallFrame
      count={countOf(plan, run)}
      picture={run.story.drink?.slug}
      stall={
        heard === undefined || run.step === "reorder"
          ? plan.talk.drinks.filter((drink) => drink !== run.story.missed).map(({ slug }) => slug)
          : undefined
      }
      isWide={isWide}
      onLeave={onLeave}
      keys={{
        ...(isHeard && run.isFromMemory && { Enter: goOn }),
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
          <p
            role="status"
            className="pb-2 text-ui-md text-muted-foreground [@media(height<39rem)]:pb-1"
          >
            {run.isFromMemory ? (
              isDecision ? (
                "Say one of these from memory."
              ) : isAtOnce ? (
                "Say it aloud, from memory."
              ) : (
                "Say it aloud first, from memory."
              )
            ) : wrong === undefined ? (
              isDecision ? (
                "Which phrase says what you want?"
              ) : (
                "Which phrase says that?"
              )
            ) : (
              <>
                <span className="font-medium text-foreground">Not now.</span>{" "}
                <span className={isLowScreen() ? "sr-only" : undefined}>
                  That one says “{wrong.meaning}”
                </span>
              </>
            )}
          </p>
          {run.isFromMemory && isDecision && (
            <ul className="flex flex-col gap-1 pb-3 text-ui-lead">
              {ways.map(({ own }) => (
                <li key={own.id} className="flex items-center gap-3 has-[svg]:py-1">
                  <DrinkPicture plan={plan} id={own.id} />
                  {own.meaning}
                </li>
              ))}
            </ul>
          )}
          {run.isFromMemory ? (
            <StallButton isWide={isWide} onClick={goOn}>
              {isAtOnce ? "I said it" : "Now find it"}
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
                    <span className="flex items-center gap-3">
                      {plan.isFirst && <DrinkPicture plan={plan} id={card.id} />}
                      <span className="min-w-0">
                        <span className="flex flex-wrap gap-x-[0.4em] font-sound font-semibold">
                          <SpelledLine syllables={card.lines[voice].syllables} />
                        </span>
                        {(isRuledOut || showsMeaning(card.id)) && (
                          <span className="block text-ui-sm text-muted-foreground">
                            {isRuledOut ? card.meaning : meaningsOf(card.lines[voice])}
                          </span>
                        )}
                      </span>
                    </span>
                  </StallChoice>
                );
              })}
            </div>
          )}
        </div>
      }
    >
      {heard === undefined ? (
        <>
          <StallHeading over="At the drinks stall">It is your turn.</StallHeading>
          {plan.lastDrink !== undefined && (
            <p className="pt-2 text-ui-md text-muted-foreground">
              Last time you had {plan.lastDrink.charAt(0).toLowerCase()}
              {plan.lastDrink.slice(1)}.
            </p>
          )}
        </>
      ) : (
        <SaidLine
          who="Seller"
          meaning={heard.card.meaning}
          line={heard.card.lines[otherVoice(voice)]}
          audio={audio}
          motion={motion}
          isWide={isWide}
          onHeard={() => setIsHeard(true)}
        >
          <PickResult heard={heard} />
        </SaidLine>
      )}
    </StallFrame>
  );
}

interface DrinkPictureProps {
  readonly plan: StallPlan;
  readonly id: string;
}

/**
 * The picture of a drink beside its line, where the Learner decides what to drink. Beside phrases that they know it
 * would tell them the right one without the words.
 */
function DrinkPicture({ plan, id }: DrinkPictureProps) {
  const drink = drinkOf(plan, id);
  return (
    drink !== undefined && (
      <DishPicture
        slug={drink.slug}
        className="-my-1 -ml-2 size-[56px] max-[374px]:size-[48px] @max-[16rem]:hidden [@media(height<39rem)]:size-[44px]"
      />
    )
  );
}

/** The words one by one, without the polite word, such as "take, go back, home". */
function meaningsOf(line: WordLine): string {
  const words = meantWords(line).map(({ meaning }) => meaning);
  return (line.particle === undefined ? words : words.slice(0, -1)).join(", ");
}

function drinkOf({ talk }: StallPlan, id: string): StallDrink | undefined {
  return talk.drinks.find(({ card }) => card.id === id);
}
