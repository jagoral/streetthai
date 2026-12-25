import type { PriceItem } from "@streetthai/content";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import type { PricesExit } from "./prices-search.ts";
import { pricesTitle } from "./prices-words.ts";
import { PriceQuestionScreen, PriceScreenFrame } from "./price-question-screen.tsx";
import { PriceResultsScreen } from "./price-results-screen.tsx";
import {
  answerPrice,
  nextPrice,
  retryMissed,
  skipPrice,
  startTurns,
  type PriceTurns,
} from "./price-turns.ts";

export interface PriceDrillScreenProps {
  prices: readonly PriceItem[];
  audio: AudioPlayer;
  exit: PricesExit;
  motion?: RideMotion | undefined;
}

/**
 * The free ch.07 §3B price ear drill on a phone, a pushed screen. It opens at the first price and
 * waits silently for the first tap on Play; every later price plays by itself, in the other voice.
 * After the results the missed prices can be asked again. Leaving forgets an unfinished run.
 */
export function PriceDrillScreen({ prices, audio, exit, motion }: PriceDrillScreenProps) {
  const navigate = useNavigate();
  const [turns, setTurns] = useState<PriceTurns>(() => startTurns(prices));
  const [playsNext, setPlaysNext] = useState(false);
  const { questions, index, picks } = turns.round;
  const question = questions[index];

  function goOn(next: PriceTurns) {
    setPlaysNext(true);
    setTurns(next);
  }

  if (question !== undefined) {
    return (
      <PriceQuestionScreen
        key={question.id}
        question={question}
        position={index + 1}
        total={questions.length}
        audio={audio}
        exit={exit}
        pick={picks[index]}
        onPick={(amount) => setTurns(answerPrice(turns, amount))}
        onNext={() => goOn(nextPrice(turns))}
        onSkip={() => {
          const next = skipPrice(turns);
          if (next.questions.length > 0) {
            goOn(next);
            return;
          }
          exit.onLeave("click");
          void navigate(exit.link);
        }}
        playsByItself={playsNext}
        motion={motion}
      />
    );
  }
  if (turns.questions.length === 0) return <NoPrices exit={exit} />;
  return (
    <PriceResultsScreen
      turns={turns}
      audio={audio}
      exit={exit}
      onRetry={() => goOn(retryMissed(turns, prices))}
      onAgain={() => {
        setPlaysNext(false);
        setTurns(startTurns(prices));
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
