import type { Voice } from "@streetthai/content";
import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import type { StageMemory } from "../../stage/stage-memory.ts";
import { PriceScreenFrame } from "../price-drill/price-question-screen.tsx";
import type { PricesExit } from "../price-drill/prices-search.ts";
import { AnswerEndScreen } from "./answer-end-screen.tsx";
import { AnswerEndStage } from "./answer-end-stage.tsx";
import { AnswerQuestionScreen } from "./answer-question-screen.tsx";
import { AnswerQuestionStage } from "./answer-question-stage.tsx";
import type { Random } from "../../lib/shuffled.ts";
import { answerQuestions, type AnswerSource } from "./answer-questions.ts";
import {
  heardBefore,
  inVoice,
  keepAsked,
  keepRun,
  keptRun,
  nextAnswer,
  openAnswer,
  pickMeaning,
  retryMissed,
  skipAnswer,
  startRun,
  wasJustMissed,
  type AnswerRun,
} from "./answer-run.ts";
import { actionClassName } from "../../components/action-class.ts";
import { cn } from "../../lib/utils.ts";
import { answersTitle, opensLater, toNextPhrase } from "./answers-words.ts";
import type { MissedStore } from "./missed-store.ts";

export interface AnswerDrillProps {
  /** The phrases to ask about, or `undefined` while they load. */
  source: Pick<AnswerSource, "met" | "starters"> | undefined;
  /** The voice of the Learner, which says their own line. */
  ownVoice: Voice;
  random: Random;
  audio: AudioPlayer;
  exit: PricesExit;
  /** Keeps what was asked in this visit, and an unfinished run. */
  memory: StageMemory;
  /** Keeps the missed answers on the device for a later run. */
  missed: MissedStore;
  /** Whether it stands on a desktop stage. */
  onStage?: boolean;
  motion?: RideMotion | undefined;
}

/**
 * Listen to answers: the Learner sees a phrase, hears a short answer and picks what it means. It opens at the
 * first answer, or where the Learner left it in this visit, and waits silently for the first tap on Play; every
 * later one plays by itself. At the end the missed ones can be asked again.
 */
export function AnswerDrill({ source, ...drill }: AnswerDrillProps) {
  if (source === undefined) return <Waiting {...drill} />;
  return <Drill source={source} {...drill} />;
}

interface LoadedDrillProps extends AnswerDrillProps {
  source: NonNullable<AnswerDrillProps["source"]>;
}

function Drill({
  source,
  ownVoice,
  random,
  audio,
  exit,
  memory,
  missed,
  onStage = false,
  motion,
}: LoadedDrillProps) {
  const navigate = useNavigate();
  const [run, setRun] = useState<AnswerRun>(() => openRun() ?? newRun("female"));
  const [voice, setVoice] = useState<Voice>(openAnswer(run)?.voice ?? "female");
  const [playsNext, setPlaysNext] = useState(false);
  const question = openAnswer(run);
  const { round, questions } = run;

  useEffect(() => keepRun(memory, run), [memory, run]);

  /** The unfinished run of this visit, unless a phrase of it is closed by now, as after the Pass ended. */
  function openRun(): AnswerRun | undefined {
    const kept = keptRun(memory);
    const open = new Set(source.met.map(({ id }) => id));
    if (kept === undefined || !kept.questions.every(({ id }) => open.has(id))) return undefined;
    return onStage ? inVoice(kept, openAnswer(kept)?.voice ?? "female") : kept;
  }

  function newRun(stageVoice: Voice): AnswerRun {
    const asked = startRun(
      answerQuestions({ ...source, heard: heardBefore(memory, missed.read()) }, random),
    );
    return onStage ? inVoice(asked, stageVoice) : asked;
  }

  /** Keeps it at once, because the end asks which answers were just missed. */
  function goOn(next: AnswerRun) {
    keepRun(memory, next);
    setPlaysNext(true);
    setRun(next);
  }

  function leave(by: "click" | "key") {
    exit.onLeave(by);
    void navigate(exit.link);
  }

  function pick(meaning: string) {
    if (question === undefined) return;
    if (!run.lastPicks.has(question.id)) {
      keepAsked(memory, question);
      const isRight = meaning === question.meaning;
      if (!isRight || !wasJustMissed(memory, question)) {
        missed.record(question.id, question.meaning, isRight);
      }
    }
    setRun(pickMeaning(run, meaning));
  }

  function skip() {
    const next = skipAnswer(run);
    if (next.questions.length > 0) {
      goOn(next);
      return;
    }
    keepRun(memory, next);
    leave("click");
  }

  function retry() {
    goOn(retryMissed(run, random));
  }

  function startAgain() {
    setPlaysNext(false);
    setRun(newRun(voice));
  }

  if (question !== undefined) {
    const shared = {
      question,
      own: question.own[ownVoice],
      total: round.ids.length,
      audio,
      exit,
      pick: round.pick,
      onPick: pick,
      onNext: () => goOn(nextAnswer(run)),
      onSkip: skip,
      motion,
    };
    return onStage ? (
      <AnswerQuestionStage
        key={question.id}
        {...shared}
        index={round.index}
        onVoiceChange={(chosen) => {
          setVoice(chosen);
          setRun(inVoice(run, chosen));
        }}
        onClose={() => leave("key")}
        playAtOnce={playsNext}
      />
    ) : (
      <AnswerQuestionScreen
        key={question.id}
        {...shared}
        position={round.index + 1}
        playsByItself={playsNext}
      />
    );
  }
  if (questions.length === 0) return <Waiting exit={exit} onStage={onStage} opensLater />;
  const hasMore = newRun(voice).questions.length > 0;
  const end = {
    run,
    audio,
    exit,
    onRetry: retry,
    onAgain: hasMore ? startAgain : undefined,
    motion,
  };
  return onStage ? (
    <AnswerEndStage {...end} onClose={() => leave("key")} />
  ) : (
    <AnswerEndScreen {...end} />
  );
}

interface WaitingProps extends Pick<AnswerDrillProps, "exit" | "onStage"> {
  /** Whether the Learner has to open more phrases first. */
  opensLater?: boolean;
}

/** Stands while the phrases load, and while the Learner met too few of them. */
function Waiting({ exit, onStage = false, opensLater: isLater = false }: WaitingProps) {
  const words = (
    <div
      aria-busy={!isLater}
      className={cn("flex flex-col gap-2 px-6 pt-4", onStage && "max-w-130")}
    >
      <h1 className={isLater ? "text-ui-xl font-medium" : "sr-only"}>{answersTitle}</h1>
      {isLater && (
        <>
          <p className="text-ui-lead text-balance text-muted-foreground">{opensLater}</p>
          <Link to="/" className={cn(actionClassName, "mt-6 bg-primary text-primary-foreground")}>
            {toNextPhrase}
          </Link>
        </>
      )}
    </div>
  );
  if (onStage) return <main className="h-dvh bg-background pt-5 text-foreground">{words}</main>;
  return <PriceScreenFrame exit={exit}>{words}</PriceScreenFrame>;
}
