import type { Voice } from "@streetthai/content";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import type { StageMemory } from "../../stage/stage-memory.ts";
import { DEFAULT_REPLY_VOICE } from "../phrases/phrase-voices.tsx";
import { PriceScreenFrame } from "../price-drill/price-question-screen.tsx";
import type { PricesExit } from "../price-drill/prices-search.ts";
import { AnswerEndScreen } from "./answer-end-screen.tsx";
import { AnswerEndStage } from "./answer-end-stage.tsx";
import { AnswerQuestionScreen } from "./answer-question-screen.tsx";
import { AnswerQuestionStage } from "./answer-question-stage.tsx";
import type { Random } from "../../lib/shuffled.ts";
import { whyHighPoliteWord } from "../../lib/high-polite-word.ts";
import { answerQuestions, type AnswerSource } from "./answer-questions.ts";
import {
  heardBefore,
  inVoice,
  keepAsked,
  keepRun,
  keptRun,
  newHighPoliteReason,
  nextAnswer,
  openAnswer,
  pickMeaning,
  retryMissed,
  skipAnswer,
  startRun,
  wasJustMissed,
  type AnswerRun,
} from "./answer-run.ts";
import { AnswersLater, AnswersLaterStage } from "./answers-later.tsx";
import { answersTitle } from "./answers-words.ts";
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
  const firstVoice = memory.replyVoice ?? DEFAULT_REPLY_VOICE;
  const [run, setRun] = useState<AnswerRun>(() => openRun() ?? newRun(firstVoice));
  const [voice, setVoice] = useState<Voice>(openAnswer(run)?.voice ?? firstVoice);
  const [playsNext, setPlaysNext] = useState(false);
  const question = openAnswer(run);
  const { round, questions } = run;

  useEffect(() => keepRun(memory, run), [memory, run]);

  /** The unfinished run of this visit, unless a phrase of it is closed by now, as after the Pass ended. */
  function openRun(): AnswerRun | undefined {
    const kept = keptRun(memory);
    const open = new Set(source.met.map(({ id }) => id));
    if (kept === undefined || !kept.questions.every(({ id }) => open.has(id))) return undefined;
    return onStage ? inVoice(kept, openAnswer(kept)?.voice ?? firstVoice) : kept;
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
    const reason = newHighPoliteReason(run);
    const shared = {
      question,
      own: question.own[ownVoice],
      total: round.ids.length,
      audio,
      exit,
      note: reason && whyHighPoliteWord(ownVoice, reason),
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
  if (questions.length === 0)
    return onStage ? (
      <AnswersLaterStage exit={exit} met={source.met.length} onClose={() => leave("key")} />
    ) : (
      <AnswersLater exit={exit} met={source.met.length} />
    );
  const more = newRun(voice).questions;
  const asked = heardBefore(memory, missed.read());
  const end = {
    run,
    audio,
    exit,
    onRetry: retry,
    onAgain: more.length > 0 ? startAgain : undefined,
    hasNew: more.some(({ id }) => !asked.has(id)),
    motion,
  };
  return onStage ? (
    <AnswerEndStage {...end} onClose={() => leave("key")} />
  ) : (
    <AnswerEndScreen {...end} />
  );
}

/** Stands while the phrases load. */
function Waiting({ exit, onStage = false }: Pick<AnswerDrillProps, "exit" | "onStage">) {
  const words = (
    <h1 aria-busy="true" className="sr-only">
      {answersTitle}
    </h1>
  );
  if (onStage) return <main className="h-dvh bg-background text-foreground">{words}</main>;
  return <PriceScreenFrame exit={exit}>{words}</PriceScreenFrame>;
}
