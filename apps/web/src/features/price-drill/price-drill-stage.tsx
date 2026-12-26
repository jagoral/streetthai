import type { Voice } from "@streetthai/content";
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
import { PriceQuestionStage } from "./price-question-stage.tsx";
import { PriceResultsStage } from "./price-results-stage.tsx";
import {
  answeredRun,
  canStop,
  keepRun,
  keptRun,
  retryRun,
  startRun,
  vendorLine,
  type PriceRun,
} from "./price-run.ts";

export interface PriceDrillStageProps {
  prices: readonly DrillPrice[];
  audio: AudioPlayer;
  exit: PricesExit;
  /** Keeps an unfinished run while the learner is on another screen. */
  memory: StageMemory;
  /** Mixes the prices and the amounts beside them. */
  random: Random;
  /** Offers the Word Set Numbers before the first price. */
  numbersFirst?: NumbersFirst | undefined;
  motion?: RideMotion | undefined;
}

/**
 * The price drill on a desktop. It opens at the first price without a start screen and waits silently
 * for the first click or key; every later price plays by itself. Closing after an answer shows the
 * result so far, and keeps the run for this visit.
 */
export function PriceDrillStage({
  prices,
  audio,
  memory,
  random,
  exit,
  numbersFirst,
  motion,
}: PriceDrillStageProps) {
  const navigate = useNavigate();
  const [run, setRun] = useState<PriceRun>(
    () => keptRun(memory) ?? startRun(pricesForRun(memory, prices), firstVoice, random),
  );
  const [playsNext, setPlaysNext] = useState(false);
  const [isStopped, setIsStopped] = useState(false);
  const question = run.questions[run.index];

  useEffect(() => keepRun(memory, run), [memory, run]);

  const close = () => {
    exit.onLeave("key");
    void navigate(exit.link);
  };
  const chooseVoice = (voice: Voice) => setRun({ ...run, voice });
  const stop = canStop(run) ? () => setIsStopped(true) : undefined;

  if (isStopped) {
    return (
      <PriceResultsStage
        run={answeredRun(run)}
        prices={prices}
        audio={audio}
        rest={{
          next: run.picks.length + 1,
          onGoOn: () => {
            setIsStopped(false);
            setPlaysNext(true);
            setRun({ ...run, index: run.picks.length });
          },
        }}
        exit={exit}
        onClose={close}
        motion={motion}
      />
    );
  }
  if (question === undefined) {
    if (run.questions.length === 0) return <NoPrices />;
    return (
      <PriceResultsStage
        run={run}
        prices={prices}
        audio={audio}
        onRetry={() => {
          setPlaysNext(true);
          setRun(retryRun(run, prices, random));
        }}
        onAgain={() => {
          setPlaysNext(false);
          setRun(startRun(pricesForRun(memory, prices), run.voice, random));
        }}
        exit={exit}
        onClose={close}
        motion={motion}
      />
    );
  }
  return (
    <PriceQuestionStage
      key={question.id}
      question={question}
      prices={prices}
      line={vendorLine(prices, question, run.voice)}
      index={run.index}
      total={run.questions.length}
      voice={run.voice}
      onVoiceChange={chooseVoice}
      audio={audio}
      pick={run.picks[run.index]}
      onPick={(amount) => {
        numbersFirst?.set(false);
        setRun({ ...run, picks: [...run.picks, amount] });
      }}
      onNext={() => {
        setPlaysNext(true);
        setRun({ ...run, index: run.index + 1 });
      }}
      exit={exit}
      onStop={stop}
      onClose={stop ?? close}
      numbersFirst={numbersFirst}
      playAtOnce={playsNext}
      isFirstSentence={isFirstSentence(run.questions, run.index)}
      motion={motion}
    />
  );
}

const firstVoice: Voice = "male";

function NoPrices() {
  return (
    <main className="flex h-dvh flex-col gap-2 bg-background px-10 pt-5 text-foreground snug:px-14 grand:px-22">
      <h1 className="text-ui-xl font-medium">{pricesTitle}</h1>
      <p className="text-ui-md text-muted-foreground">No prices to practise in this voice yet.</p>
    </main>
  );
}
