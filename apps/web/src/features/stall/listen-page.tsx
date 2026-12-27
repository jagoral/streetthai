import type { ConversationCard } from "@streetthai/content";
import { useState } from "react";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import { ClipError } from "../../components/play-button.tsx";
import { slowerRate } from "../../components/slower-toggle.tsx";
import { SpelledLine } from "../../components/spelled-line.tsx";
import { PickNow } from "../answer-drill/answer-choices.tsx";
import { otherVoice } from "../conversation/conversation-places.ts";
import { SoundLine } from "../price-drill/sound-line.tsx";
import { useFirstHearing } from "../price-drill/use-first-hearing.ts";
import { StallChoice } from "./stall-choice.tsx";
import { StallButton, StallFrame, StallGoal, StallHeading } from "./stall-frame.tsx";
import { turnOf } from "./stall-run.ts";
import type { StallPageProps } from "./stall-talk.tsx";

/** What sounds after a tap on a help phrase, before the seller repeats. */
type Asking = "again" | "slowly" | "moreSlowly";

/**
 * The seller answers, and the Learner has to understand it: the page shows a plain line and no word of the answer.
 * The choices open once it was heard. Two phrases help: with both the seller says it again, and with the second
 * one more slowly.
 */
export function ListenPage({
  talk,
  plan,
  run,
  send,
  voice,
  audio,
  motion,
  isWide,
  onLeave,
}: StallPageProps) {
  const { answer, question } = turnOf(plan, run);
  const { asks = "", options = [] } = question ?? {};
  const sellerVoice = otherVoice(voice);
  const line = answer.lines[sellerVoice];
  const [asking, setAsking] = useState<Asking | undefined>();
  const [replay, setReplay] = useState({ turn: 0, playbackRate: 1 });
  const [isCutOff, setIsCutOff] = useState(false);
  const [isRetried, setIsRetried] = useState(false);
  const { playback, sound, isHeard, play } = useFirstHearing({
    audio,
    url: line.clip?.url ?? "",
    playsByItself: true,
    replay: { autoPlay: replay.turn > 0, ...replay },
    onBroken: (reason) => setIsCutOff(reason === "stopped"),
    motion,
  });
  const said = asking && helpLines[asking](talk.lines);
  const speaker = asking === "moreSlowly" ? "Seller" : "You";
  useClipPlayback({
    audio,
    url: said?.lines[speaker === "You" ? voice : sellerVoice].clip?.url,
    autoPlay: asking !== undefined,
    onEnd: goOnAsking,
    onBroken: goOnAsking,
  });
  const isWaiting = asking === undefined && playback.status !== "playing";
  const isFailed = isWaiting && playback.status === "failed";
  /** Such as by a call. Without a way on the choices would stay closed for good. */
  const isStopped = isWaiting && !isFailed && isCutOff && !isHeard;
  const mayPick = isWaiting && !isFailed && isHeard;
  const pick = (option: string) => send({ type: "picked", option });

  function goOnAsking() {
    if (asking === "slowly") {
      setAsking("moreSlowly");
      return;
    }
    setAsking(undefined);
    setReplay({ turn: replay.turn + 1, playbackRate: asking === "moreSlowly" ? slowerRate : 1 });
  }

  function hearAgain() {
    if (asking === undefined && playback.status !== "playing") play();
  }

  function tryAgain() {
    setIsRetried(true);
    play();
  }

  return (
    <StallFrame
      count={{ line: run.at + 1, said: run.at + 1, total: plan.turns.length }}
      isWide={isWide}
      onLeave={onLeave}
      keys={{
        " ": hearAgain,
        ...((isFailed || isStopped) && { Enter: tryAgain }),
        ...(mayPick &&
          Object.fromEntries(options.map((option, at) => [`${at + 1}`, () => pick(option)]))),
      }}
      next={
        isFailed || isStopped ? (
          <>
            <StallButton isWide={isWide} onClick={tryAgain}>
              Try again
            </StallButton>
            <StallButton isWide={false} isQuiet onClick={() => send({ type: "skipped" })}>
              Go on without it
            </StallButton>
          </>
        ) : (
          <>
            <StallGoal takesFocus={isRetried}>{asks}</StallGoal>
            <div
              role="group"
              aria-label={asks}
              className="grid grid-cols-[repeat(auto-fit,minmax(5.25rem,1fr))] gap-2 pt-1"
            >
              {options.map((option, at) => (
                <StallChoice
                  key={option}
                  hint={isWide ? `${at + 1}` : undefined}
                  isOff={!mayPick}
                  isCentred
                  onClick={() => pick(option)}
                >
                  {option}
                </StallChoice>
              ))}
            </div>
            <PickNow mayPick={mayPick} />
            <p className="pt-4 pb-2 text-ui-md text-muted-foreground [@media(height<39rem)]:pt-2 [@media(height<39rem)]:pb-1">
              Did you miss it? Say one of these.
            </p>
            <div className="flex flex-wrap gap-2">
              {helps.map((help) => {
                const card = talk.lines[help];
                return (
                  <button
                    key={help}
                    type="button"
                    aria-disabled={!mayPick}
                    onClick={mayPick ? () => setAsking(help) : undefined}
                    className="min-h-11 flex-[1_1_8.125rem] rounded-3xl bg-muted px-3.5 py-1.5 text-left text-ui-sm touch-control transition-[opacity,scale] duration-200 ease-settle active:scale-98 aria-disabled:opacity-65 motion-reduce:active:scale-100"
                  >
                    <span className="flex flex-wrap gap-x-[0.4em] font-sound font-semibold">
                      <SpelledLine syllables={card.lines[voice].syllables} />
                    </span>
                    <span className="block text-muted-foreground">{card.meaning}</span>
                  </button>
                );
              })}
            </div>
            <p role="status" className="min-h-7 pt-2 text-ui-md text-muted-foreground">
              {said !== undefined && `${speaker}: ${said.meaning}`}
            </p>
          </>
        )
      }
    >
      <StallHeading over="Seller" isPreview={line.clip?.source === "preview"}>
        Listen.
      </StallHeading>
      <div className="py-5 [@media(height<39rem)]:py-1">
        <SoundLine isWaiting={playback.status === "playing" && !sound.isSounding} sound={sound} />
      </div>
      {isFailed && <ClipError playback={playback} className="text-left" />}
      {isStopped && (
        <p role="alert" className="text-ui-md text-muted-foreground">
          The sound stopped before the end.
        </p>
      )}
    </StallFrame>
  );
}

const helps = ["again", "slowly"] as const;

const helpLines: Record<Asking, (lines: StallPageProps["talk"]["lines"]) => ConversationCard> = {
  again: ({ again }) => again,
  slowly: ({ slowly }) => slowly,
  moreSlowly: ({ moreSlowly }) => moreSlowly,
};
