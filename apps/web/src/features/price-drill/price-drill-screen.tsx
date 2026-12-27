import { useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import type { Random } from "../../lib/shuffled.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import type { StageMemory } from "../../stage/stage-memory.ts";
import { isFirstSentence, pricesForRun, type DrillPrice } from "./bare-numbers.ts";
import type { NumbersFirst } from "./numbers-first.tsx";
import type { PricesExit } from "./prices-search.ts";
import { pricesTitle } from "./prices-words.ts";
import { PriceQuestionScreen, PriceScreenFrame } from "./price-question-screen.tsx";
import { PriceResultsScreen } from "./price-results-screen.tsx";
import { canStop } from "./price-run.ts";
import {
  answeredTurns,
  answerPrice,
  keepTurns,
  keptTurns,
  nextPrice,
  retryMissed,
  skipPrice,
  startTurns,
  type PriceTurns,
} from "./price-turns.ts";

export interface PriceDrillScreenProps {
  prices: readonly DrillPrice[];
  audio: AudioPlayer;
  exit: PricesExit;
  /** Keeps an unfinished run while the Learner is on another screen. */
  memory: StageMemory;
  /** Mixes the prices and the amounts beside them. */
  random: Random;
  /** Offers the Word Set Numbers before the first price. */
  numbersFirst?: NumbersFirst | undefined;
  motion?: RideMotion | undefined;
}

/**
 * The free ch.07 §3B price ear drill on a phone, a pushed screen. It opens at the first price and
 * waits silently for the first tap on Play; every later price plays by itself, in the other voice.
 * After the results the missed prices can be asked again. Closing after an answer shows the result so far, and
 * an unfinished run goes on at the same price until the app reloads.
 */
export function PriceDrillScreen({
  prices,
  audio,
  exit,
  memory,
  random,
  numbersFirst,
  motion,
}: PriceDrillScreenProps) {
  const navigate = useNavigate();
  const [turns, setTurns] = useState<PriceTurns>(
    () => keptTurns(memory, prices) ?? startTurns(pricesForRun(memory, prices), random),
  );
  const [playsNext, setPlaysNext] = useState(false);
  const [isStopped, setIsStopped] = useState(false);
  const { questions, index, picks } = turns.round;
  const question = questions[index];

  useEffect(() => keepTurns(memory, turns), [memory, turns]);

  function goOn(next: PriceTurns) {
    setPlaysNext(true);
    setTurns(next);
  }

  if (isStopped) {
    return (
      <PriceResultsScreen
        turns={answeredTurns(turns)}
        prices={prices}
        audio={audio}
        exit={exit}
        rest={{
          next: picks.length + 1,
          onGoOn: () => {
            setIsStopped(false);
            goOn(index < picks.length ? nextPrice(turns) : turns);
          },
        }}
        motion={motion}
      />
    );
  }
  if (question !== undefined) {
    return (
      <PriceQuestionScreen
        key={question.id}
        question={question}
        prices={prices}
        position={index + 1}
        total={questions.length}
        audio={audio}
        exit={exit}
        pick={picks[index]}
        onPick={(amount) => {
          numbersFirst?.set(false);
          setTurns(answerPrice(turns, amount));
        }}
        onNext={() => goOn(nextPrice(turns))}
        onSkip={() => {
          const next = skipPrice(turns);
          if (next.questions.length > 0) {
            goOn(next);
            return;
          }
          keepTurns(memory, next);
          exit.onLeave("click");
          void navigate(exit.link);
        }}
        onStop={canStop(turns.round) ? () => setIsStopped(true) : undefined}
        numbersFirst={numbersFirst}
        playsByItself={playsNext}
        isFirstSentence={isFirstSentence(questions, index)}
        motion={motion}
      />
    );
  }
  if (turns.questions.length === 0) return <NoPrices exit={exit} />;
  return (
    <PriceResultsScreen
      turns={turns}
      prices={prices}
      audio={audio}
      exit={exit}
      onRetry={() => goOn(retryMissed(turns, prices, random))}
      onAgain={() => {
        setPlaysNext(false);
        setTurns(startTurns(pricesForRun(memory, prices), random));
      }}
      motion={motion}
    />
  );
}

type NoPricesProps = Pick<PriceDrillScreenProps, "exit">;

function NoPrices({ exit }: NoPricesProps) {
  return (
    <PriceScreenFrame exit={exit}>
      <div className="flex flex-col gap-2 px-6 pt-4">
        <h1 className="text-ui-xl font-medium">{pricesTitle}</h1>
        <p className="text-ui-md text-muted-foreground">No prices to practise in this voice yet.</p>
      </div>
    </PriceScreenFrame>
  );
}
