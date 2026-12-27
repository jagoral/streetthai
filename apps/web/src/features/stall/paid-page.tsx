import type { ConversationCard } from "@streetthai/content";
import { useState } from "react";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import { ClipError } from "../../components/play-button.tsx";
import { SpelledLine } from "../../components/spelled-line.tsx";
import { useLateEnter } from "../price-drill/use-late-enter.ts";
import { PlayGlyph } from "../steps/step-player.tsx";
import { otherVoice } from "../conversation/conversation-places.ts";
import { StallButton, StallFrame, StallHeading } from "./stall-frame.tsx";
import { inBaht, priceOf, type StallPlan } from "./stall-plan.ts";
import type { StallRun } from "./stall-run.ts";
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
  const own = linesToHear(plan, run);
  const [asked, setAsked] = useState({ id: run.heard?.card.id ?? "", turn: 1 });
  const line =
    asked.id === run.heard?.card.id
      ? run.heard.card.lines[otherVoice(voice)]
      : run.said.find(({ id }) => id === asked.id)?.lines[voice];
  const playback = useClipPlayback({
    audio,
    url: line?.clip?.url,
    autoPlay: true,
    turn: asked.turn,
  });
  const isLate = useLateEnter(motion);

  return (
    <StallFrame
      picture={run.story.drink?.slug}
      isWide={isWide}
      onLeave={onLeave}
      keys={{ Enter: () => isLate("Enter") && onLeave() }}
      next={
        <>
          <p className="pb-2 text-ui-md text-muted-foreground [@media(height<39rem)]:hidden">
            {nextTime(plan, run)}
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
        over={`Seller: ${run.heard?.card.meaning ?? "Thank you!"}`}
        isPreview={own.some(({ lines }) => lines[voice].clip?.source === "preview")}
      >
        Your drink is paid for.
      </StallHeading>
      <p className="pt-2 text-ui-md text-muted-foreground [@media(height<39rem)]:pt-0.5">
        {bought(plan, run)} {howItWent(run)}
      </p>
      <ul className="flex flex-col gap-1.5 pt-4 [@media(height<39rem)]:gap-0.5 [@media(height<39rem)]:pt-1.5">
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
                className="-ml-2.5 flex min-h-11 w-[calc(100%+--spacing(2.5))] items-center justify-between gap-3 rounded-2xl px-2.5 text-left touch-control transition-colors duration-120 hover:bg-muted active:bg-muted"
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

/**
 * The lines of the Learner without the order of the drink that was gone. The lowest phone has room for seven, so the
 * longest talk leaves out "No worries!".
 */
function linesToHear({ talk }: StallPlan, { said, story }: StallRun): readonly ConversationCard[] {
  const lines = said.filter(({ id }) => id !== story.missed?.card.id);
  return lines.length > 7 ? lines.filter(({ id }) => id !== talk.lines.noWorries.id) : lines;
}

/** What the decisions led to, such as "A Thai iced tea, to go, without a bag, 50 baht, in cash." */
function bought(plan: StallPlan, { story }: StallRun): string {
  const { drink, wish, took, pays } = story;
  const parts = {
    nothing: [],
    lessSweet: ["less sweet"],
    toGo: ["to go", took === true ? "in a bag" : "without a bag"],
    noBag: [
      "without a bag",
      ...(took === undefined ? [] : [took ? "with a receipt" : "without a receipt"]),
    ],
  }[wish ?? "nothing"];
  return `${[drink?.name ?? "A drink", ...parts, inBaht(priceOf(plan, story)), pays ?? "in cash"].join(", ")}.`;
}

function howItWent({ asked, understood }: StallRun): string {
  if (asked === 0) return "";
  return `You understood ${understood} of ${asked} ${asked === 1 ? "answer" : "answers"}.`;
}

/** What makes the next talk another one. */
function nextTime({ event }: StallPlan, { story: { wish } }: StallRun): string {
  if (event === "none") return "Next time you can talk a little with the seller while you wait.";
  if (event === "chat") return "Next time something is different at the stall.";
  return wish === "lessSweet"
    ? "Next time you can talk about something else, and ask for something else."
    : "Next time you can talk about something else, and ask for less sugar.";
}
