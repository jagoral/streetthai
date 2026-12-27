import { useState } from "react";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import { ClipError } from "../../components/play-button.tsx";
import { SpelledLine } from "../../components/spelled-line.tsx";
import { useLateEnter } from "../price-drill/use-late-enter.ts";
import { PlayGlyph } from "../steps/step-player.tsx";
import { StallButton, StallFrame, StallHeading } from "./stall-frame.tsx";
import { inBaht, type StallPlan } from "./stall-plan.ts";
import type { StallPageProps } from "./stall-talk.tsx";

export interface PaidPageProps extends StallPageProps {
  onAgain: () => void;
}

/** The end: what the Learner bought, and their four lines, which play. It does not say what they can do now. */
export function PaidPage({
  plan,
  run,
  voice,
  audio,
  motion,
  isWide,
  onLeave,
  onAgain,
}: PaidPageProps) {
  const own = plan.turns.map((turn) => turn.own);
  const [asked, setAsked] = useState({ id: "", turn: 0 });
  const line = own.find(({ id }) => id === asked.id)?.lines[voice];
  const playback = useClipPlayback({
    audio,
    url: line?.clip?.url,
    autoPlay: asked.turn > 0,
    turn: asked.turn,
  });
  const isLate = useLateEnter(motion);

  return (
    <StallFrame
      isWide={isWide}
      onLeave={onLeave}
      keys={{ Enter: () => isLate("Enter") && onLeave() }}
      next={
        <>
          <p className="pb-2 text-ui-md text-muted-foreground">
            Next time you say each line first, and the seller answers something else.
          </p>
          <div className="flex flex-row-reverse flex-wrap gap-x-2.5">
            <div className="flex-[2_1_9rem]">
              <StallButton isWide={isWide} onClick={onLeave}>
                Done
              </StallButton>
            </div>
            <div className="flex-[1_1_6rem]">
              <StallButton isWide={false} isQuiet onClick={onAgain}>
                Again
              </StallButton>
            </div>
          </div>
        </>
      }
    >
      <StallHeading
        over="At the drinks stall"
        isPreview={own.some(({ lines }) => lines[voice].clip?.source === "preview")}
      >
        Your drink is paid for.
      </StallHeading>
      <p className="pt-2 text-ui-md text-muted-foreground">{bought(plan, run.missed)}</p>
      <ul className="flex flex-col gap-3 pt-4 [@media(height<39rem)]:gap-0.5 [@media(height<39rem)]:pt-1.5">
        {own.map(({ id, meaning, lines }) => {
          const isPlaying = asked.id === id && playback.status === "playing";
          return (
            <li key={id}>
              <button
                type="button"
                aria-label={`Play. ${meaning}`}
                aria-pressed={isPlaying}
                onClick={() =>
                  isPlaying ? playback.stop() : setAsked({ id, turn: asked.turn + 1 })
                }
                className="-ml-2.5 flex min-h-11 w-[calc(100%+0.625rem)] items-center justify-between gap-3 rounded-2xl px-2.5 text-left touch-control transition-colors duration-120 hover:bg-muted active:bg-muted"
              >
                <span className="min-w-0">
                  <span className="block text-ui-sm text-muted-foreground">{meaning}</span>
                  <span className="flex flex-wrap gap-x-[0.4em] font-sound text-ui-lead font-semibold">
                    <SpelledLine syllables={lines[voice].syllables} />
                  </span>
                </span>
                <PlayGlyph sounds={isPlaying} className="size-4.5 shrink-0 text-muted-foreground" />
              </button>
            </li>
          );
        })}
      </ul>
      <ClipError playback={playback} className="text-left" />
    </StallFrame>
  );
}

/** Such as "An iced tea, 50 baht, in cash. You missed one answer." */
function bought({ drink, paysByCard, ...price }: StallPlan, missed: number): string {
  const answers =
    missed === 0
      ? "You picked every answer right."
      : missed === 1
        ? "You missed one answer."
        : `You missed ${missed} answers.`;
  const what = `${drink.charAt(0).toUpperCase()}${drink.slice(1)}`;
  return `${what}, ${inBaht(price)}, ${paysByCard ? "by card" : "in cash"}. ${answers}`;
}
