import { useId, type MouseEvent } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import type { ClipPlayback } from "../../audio/use-clip-playback.ts";
import { ClipError } from "../../components/play-button.tsx";
import { PlaySurface } from "../../components/play-surface.tsx";
import { cn } from "../../lib/utils.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { useBallRide } from "../../ride/use-ball-ride.ts";
import { useOneOfMany } from "../price-drill/use-one-of-many.ts";
import { lineOf, type MissedAnswer } from "./answer-run.ts";
import { AnswerWords } from "./answer-words.tsx";

export interface MissedAnswersProps {
  /** The id of the title that names the list. */
  labelledBy: string;
  missed: readonly MissedAnswer[];
  audio: AudioPlayer;
  /** Stands each answer on a card, two in a row, as on a desktop. */
  onStage?: boolean;
  motion?: RideMotion | undefined;
}

/** The answers to hear again. Each one plays, and shows what every word of it means. */
export function MissedAnswers({
  labelledBy,
  missed,
  audio,
  onStage = false,
  motion,
}: MissedAnswersProps) {
  const { last, playbackOf, toggle } = useOneOfMany(audio);
  const activeId = last ?? missed[0]?.question.id;
  return (
    <ul
      aria-labelledby={labelledBy}
      className={cn(onStage ? "grid grid-cols-2 gap-4" : "-mx-3 flex flex-col gap-2")}
    >
      {missed.map((answer) => {
        const { id } = answer.question;
        return (
          <MissedRow
            key={id}
            answer={answer}
            playback={playbackOf(id)}
            isActive={id === activeId}
            onToggle={() => toggle(id, lineOf(answer.question).clip?.url)}
            onStage={onStage}
            motion={motion}
          />
        );
      })}
    </ul>
  );
}

export interface RunBarsProps {
  total: number;
  missed: readonly MissedAnswer[];
  className: string;
}

/** The run as one bar for each answer, paler for a missed one. */
export function RunBars({ total, missed, className }: RunBarsProps) {
  const paler = new Set(missed.map(({ index }) => index));
  return (
    <div aria-hidden="true" data-slot="run-bars" className={cn("flex shrink-0", className)}>
      {Array.from({ length: total }, (_, index) => (
        <span
          key={index}
          data-understood={!paler.has(index)}
          className={cn(
            "h-full flex-1 rounded-full",
            paler.has(index) ? "bg-stroke-locked" : "bg-foreground",
          )}
        />
      ))}
    </div>
  );
}

/** The second tap of a double tap on the last Next lands on the buttons of the end, and must do nothing. */
export function unlessDoubleTap(act: () => void): (event: MouseEvent) => void {
  return ({ detail }) => {
    if (detail < 2) act();
  };
}

/** The same for a link. */
export function keepOnDoubleTap(event: MouseEvent): void {
  if (event.detail > 1) event.preventDefault();
}

interface MissedRowProps {
  answer: MissedAnswer;
  playback: ClipPlayback;
  /** Whether the ring waits on this row. */
  isActive: boolean;
  onToggle: () => void;
  onStage: boolean;
  motion: RideMotion | undefined;
}

function MissedRow({
  answer: { question },
  playback,
  isActive,
  onToggle,
  onStage,
  motion,
}: MissedRowProps) {
  const soundId = useId();
  const line = lineOf(question);
  const ride = useBallRide({ playback, line, motion });
  const isPlaying = playback.status === "playing";
  return (
    <li
      data-slot="missed-answer"
      className={cn(
        "relative min-w-0",
        onStage
          ? "rounded-[1.75rem] bg-card px-6.5 pt-5 pb-5.5 text-card-foreground [--background:var(--card)]"
          : "px-3 py-2 [&_button]:scroll-mt-4 [&_button]:scroll-mb-50",
      )}
    >
      <PlaySurface
        playback={playback}
        meaning={question.meaning}
        describedBy={soundId}
        onPlay={onToggle}
      />
      <div className="pointer-events-none relative flex flex-col gap-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className={cn("text-muted-foreground", onStage ? "text-ui-md" : "text-ui-sm")}>
              {question.said}
            </p>
            <p className={cn("font-medium", onStage ? "text-ui-lead-lg" : "text-ui-lead")}>
              {question.meaning}
            </p>
          </div>
          <span
            aria-hidden="true"
            className={cn(
              "flex size-11 shrink-0 items-center justify-center rounded-full",
              onStage ? "bg-muted" : "bg-card",
            )}
          >
            <svg viewBox="0 0 24 24" className="size-5" fill="currentColor">
              {isPlaying ? (
                <rect x="6" y="6" width="12" height="12" rx="2" />
              ) : (
                <path
                  d="M8 5.5v13l10.5-6.5z"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
              )}
            </svg>
          </span>
        </div>
        <div id={soundId}>
          <AnswerWords line={line} largest={23} ride={ride} ring={isActive} />
        </div>
        <ClipError playback={playback} className="text-left" />
      </div>
    </li>
  );
}
