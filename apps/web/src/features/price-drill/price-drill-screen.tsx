import type { PriceItem, Voice } from "@streetthai/content";
import { Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import { Chevron } from "../../components/chevron.tsx";
import { ClipError, PlayButton } from "../../components/play-button.tsx";
import { PreviewAudioBadge } from "../../components/preview-audio-badge.tsx";
import { ScreenFrame } from "../../components/screen-frame.tsx";
import { ToneSyllables } from "../../components/tone-syllables.tsx";
import { Button } from "../../components/ui/button.tsx";
import { VoiceChoice } from "../../components/voice-choice.tsx";
import { cn } from "../../lib/utils.ts";
import { priceQuestions, type PriceQuestion } from "./price-questions.ts";

export interface PriceDrillScreenProps {
  prices: readonly PriceItem[];
  audio: AudioPlayer;
  initialVoice?: Voice;
}

/**
 * The free ch.07 §3B price ear drill, a pushed screen: pick a vendor voice and Start, then for
 * each price hear the vendor clip and tap one of up to four amounts; the tapped amount fills right
 * or wrong, the right one is always revealed, and Next moves on. A score card counts the prices
 * heard right. Prices without a clip in the chosen vendor voice are skipped.
 */
export function PriceDrillScreen({ prices, audio, initialVoice = "male" }: PriceDrillScreenProps) {
  const [vendorVoice, setVendorVoice] = useState<Voice>(initialVoice);
  const [run, setRun] = useState<Run | undefined>(undefined);
  const questions = useMemo(() => priceQuestions(prices, vendorVoice), [prices, vendorVoice]);

  if (run === undefined) {
    return (
      <DrillStart
        questionCount={questions.length}
        vendorVoice={vendorVoice}
        onVendorVoiceChange={setVendorVoice}
        onStart={() => setRun({ index: 0, picks: [] })}
      />
    );
  }
  const question = questions[run.index];
  if (question === undefined) {
    return (
      <DrillScore
        questions={questions}
        picks={run.picks}
        onAgain={() => setRun({ index: 0, picks: [] })}
      />
    );
  }
  return (
    <DrillQuestion
      key={run.index}
      question={question}
      position={run.index + 1}
      total={questions.length}
      vendorVoice={vendorVoice}
      audio={audio}
      pick={run.picks[run.index]}
      onPick={(amount) => setRun({ ...run, picks: [...run.picks, amount] })}
      onNext={() => setRun({ ...run, index: run.index + 1 })}
    />
  );
}

interface Run {
  index: number;
  picks: readonly number[];
}

interface DrillStartProps {
  questionCount: number;
  vendorVoice: Voice;
  onVendorVoiceChange: (voice: Voice) => void;
  onStart: () => void;
}

function DrillStart({ questionCount, vendorVoice, onVendorVoiceChange, onStart }: DrillStartProps) {
  return (
    <DrillFrame
      header={
        <Link
          to="/"
          className="flex min-h-11 items-center gap-0.5 rounded-full pr-2.5 pl-1 text-ui-md font-medium"
        >
          <Chevron direction="back" className="size-5.5 shrink-0" />
          Home
        </Link>
      }
      footer={
        questionCount > 0 && (
          <Button onClick={onStart} className="h-16 w-full rounded-full text-ui-md">
            Start
          </Button>
        )
      }
    >
      <div className="flex flex-col gap-4 px-6 pt-4">
        <h1 className="text-ui-lg font-medium">Practise prices</h1>
        <p className="text-ui-sm text-muted-foreground">
          Hear a vendor say a price. Pick what you heard.
        </p>
        <VoiceChoice voice={vendorVoice} onVoiceChange={onVendorVoiceChange} />
        <p className="text-ui-sm text-muted-foreground">
          {questionCount > 0
            ? `${questionCount} ${questionCount === 1 ? "price" : "prices"}`
            : "No prices to practise in this voice yet."}
        </p>
      </div>
    </DrillFrame>
  );
}

interface DrillQuestionProps {
  question: PriceQuestion;
  position: number;
  total: number;
  vendorVoice: Voice;
  audio: AudioPlayer;
  pick: number | undefined;
  onPick: (amount: number) => void;
  onNext: () => void;
}

function DrillQuestion({
  question,
  position,
  total,
  vendorVoice,
  audio,
  pick,
  onPick,
  onNext,
}: DrillQuestionProps) {
  const feedback = useRef<HTMLDivElement>(null);
  const answered = pick !== undefined;
  const right = pick === question.amount;
  const playback = useClipPlayback({ audio, url: question.clipUrl, autoPlay: true });

  useEffect(() => {
    if (answered) feedback.current?.focus();
  }, [answered]);

  return (
    <DrillFrame
      header={
        <Link
          to="/"
          aria-label="Close"
          className="flex size-11 items-center justify-center rounded-full"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5.5" {...strokeIcon}>
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </Link>
      }
      footer={
        answered && (
          <Button onClick={onNext} className="h-16 w-full rounded-full text-ui-md">
            Next
          </Button>
        )
      }
    >
      <div className="flex flex-col gap-2 px-4">
        <h1 className="text-ui-xs font-medium">
          {position} of {total}
        </h1>
        <div aria-hidden="true" className="h-1 overflow-hidden rounded-full bg-secondary">
          <div className="h-full bg-primary" style={{ width: `${(position / total) * 100}%` }} />
        </div>
      </div>
      <div
        className={cn(
          "flex items-center px-4",
          answered ? "flex-wrap justify-center gap-x-4 gap-y-2 pt-3" : "flex-col gap-2 pt-6",
        )}
      >
        <p
          id="price-question"
          className={cn("text-ui-md text-muted-foreground", answered && "sr-only")}
        >
          Which price did you hear?
        </p>
        <PlayButton playback={playback} label="Replay" size={answered ? "compact" : "full"} />
        <ClipError playback={playback} />
        <div className={cn("flex flex-col", answered ? "items-start gap-1" : "items-center gap-2")}>
          <p className="text-ui-xs text-muted-foreground">{voiceLabels[vendorVoice]}</p>
          {question.line.clip?.source === "preview" && <PreviewAudioBadge />}
        </div>
      </div>
      <div className="flex flex-1 flex-col justify-end gap-3 px-4 pt-6">
        {answered && (
          <div
            ref={feedback}
            tabIndex={-1}
            data-slot="price-feedback"
            className="flex flex-col gap-1 rounded-3xl bg-card px-4 py-3 text-card-foreground outline-none"
          >
            <p className="text-ui-md font-semibold">{right ? "Right" : "Not quite"}</p>
            <p className="text-ui-sm">
              {right
                ? `It was ${formatBaht(question.amount)}.`
                : `You picked ${formatBaht(pick)}. It was ${formatBaht(question.amount)}.`}
            </p>
            <ToneSyllables syllables={question.line.syllables} size="list" />
          </div>
        )}
        <div role="group" aria-labelledby="price-question" className="grid grid-cols-2 gap-3">
          {question.options.map((amount) => (
            <AmountOption
              key={amount}
              amount={amount}
              result={resultOf(amount, question.amount, pick)}
              onPick={answered ? undefined : () => onPick(amount)}
            />
          ))}
        </div>
      </div>
    </DrillFrame>
  );
}

interface DrillScoreProps {
  questions: readonly PriceQuestion[];
  picks: readonly number[];
  onAgain: () => void;
}

function DrillScore({ questions, picks, onAgain }: DrillScoreProps) {
  const missed = questions.flatMap((question, index) => {
    const picked = picks[index];
    return picked === undefined || picked === question.amount ? [] : [{ question, picked }];
  });
  const correct = questions.length - missed.length;

  return (
    <DrillFrame
      footer={
        <div className="flex flex-col items-center gap-1">
          <Link
            to="/"
            className="flex h-16 w-full items-center justify-center rounded-full bg-primary text-ui-md font-medium text-primary-foreground"
          >
            Done
          </Link>
          <Button variant="ghost" onClick={onAgain} className="h-11 rounded-full px-4 text-ui-md">
            Go again
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-6 px-6 pt-16">
        <h1 data-slot="price-score" className="flex flex-wrap items-baseline gap-x-2">
          <span className="font-sound text-sound-lg font-semibold tabular-nums">{correct}</span>
          <span className="text-ui-lg">of {questions.length} heard right</span>
        </h1>
        {missed.length > 0 && (
          <section aria-labelledby="price-missed" className="flex flex-col gap-2">
            <h2 id="price-missed" className="text-ui-sm text-muted-foreground">
              Missed · {missed.length}
            </h2>
            <ul className="flex flex-col gap-1 rounded-3xl bg-card px-4 py-2 text-card-foreground">
              {missed.map(({ question, picked }) => (
                <li key={question.id} className="flex flex-col py-2">
                  <span className="text-ui-md font-medium">
                    It was {formatBaht(question.amount)}
                  </span>
                  <span className="text-ui-sm text-muted-foreground">
                    You picked {formatBaht(picked)}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </DrillFrame>
  );
}

type Result = "right" | "wrong" | "idle";

interface AmountOptionProps {
  amount: number;
  result: Result;
  onPick: (() => void) | undefined;
}

function AmountOption({ amount, result, onPick }: AmountOptionProps) {
  return (
    <button
      type="button"
      data-result={result}
      aria-label={`${amount} baht${resultLabels[result]}`}
      aria-disabled={onPick === undefined}
      onClick={onPick}
      className={cn(
        "flex min-h-18 min-w-0 items-center justify-center gap-2 rounded-3xl px-3 py-3 font-sound font-medium tabular-nums transition-colors",
        result === "right" && "bg-primary text-primary-foreground",
        result === "wrong" && "bg-secondary text-secondary-foreground",
        result === "idle" && "bg-card text-card-foreground",
        result === "idle" && onPick === undefined && "text-muted-foreground",
      )}
    >
      {result !== "idle" && (
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0" {...strokeIcon}>
          <path d={result === "right" ? "M5 12.5l4.5 4.5L19 7.5" : "M7 7l10 10M17 7L7 17"} />
        </svg>
      )}
      <span className="min-w-0 text-sound-md wrap-anywhere">{formatBaht(amount)}</span>
    </button>
  );
}

interface DrillFrameProps {
  header?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}

function DrillFrame({ header, footer, children }: DrillFrameProps) {
  return (
    <ScreenFrame
      slot="price-drill"
      header={header}
      footer={footer ?? null}
      footerClassName="min-h-[calc(64px+12px)] bg-background px-4 pt-3 pb-[max(16px,env(safe-area-inset-bottom,0px))]"
    >
      <div className="flex flex-1 flex-col">{children}</div>
    </ScreenFrame>
  );
}

function resultOf(amount: number, answer: number, pick: number | undefined): Result {
  if (pick === undefined) return "idle";
  if (amount === answer) return "right";
  return amount === pick ? "wrong" : "idle";
}

function formatBaht(amount: number): string {
  return bahtFormat.format(amount);
}

const bahtFormat = new Intl.NumberFormat("en", {
  style: "currency",
  currency: "THB",
  currencyDisplay: "narrowSymbol",
  maximumFractionDigits: 0,
});

const resultLabels = {
  right: ", correct answer",
  wrong: ", your answer",
  idle: "",
} as const satisfies Record<Result, string>;

const voiceLabels = {
  male: "Male voice",
  female: "Female voice",
} as const satisfies Record<Voice, string>;

const strokeIcon = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;
