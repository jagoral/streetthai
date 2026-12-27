import type { PhraseCard, PhraseLine } from "@streetthai/content";
import { useEffect, useEffectEvent, useRef, type RefObject } from "react";
import { browserMotion, type RideMotion } from "../../ride/ride-motion.ts";
import { useBallRide } from "../../ride/use-ball-ride.ts";
import { StageFrame, StageHeading, headingTop, largestWords } from "../../stage/stage-frame.tsx";
import { useStageWindow } from "../../stage/stage-window.ts";
import { StageWords } from "../../stage/stage-words.tsx";
import { PassDays } from "./pass-days.tsx";
import { doesNotRenew, passOnText, passOnTitle, receiptLine } from "./paywall-words.tsx";
import { StageButton, StageGap, StageTitle } from "./stage-parts.tsx";
import { useSilentRide } from "./use-silent-ride.ts";
import { asTitle } from "../../lib/as-title.ts";

export interface PassOnPhraseProps {
  phrase: PhraseCard;
  line: PhraseLine;
  expiresAt: Date;
  now: Date;
  /** Called once the phrase has all its words and colours. */
  onAwake: () => void;
  onDone: () => void;
  motion?: RideMotion | undefined;
}

/**
 * The Pass is on, and the phrase that led here wakes up where it stands on its own screen: a silent
 * ball rides its grey strokes, and each one it passes gets its colour and its word.
 */
export function PassOnPhrase({
  phrase,
  line,
  expiresAt,
  now,
  onAwake,
  onDone,
  motion = browserMotion,
}: PassOnPhraseProps) {
  const window = useStageWindow();
  const title = useFocusOnArrival();
  const playback = useSilentRide(line, motion);
  const ride = useBallRide({ playback, line, motion });
  const isAwake = playback.status === "idle";
  const wake = useEffectEvent(onAwake);
  useEffect(() => {
    if (isAwake) wake();
  }, [isAwake]);

  return (
    <StageFrame
      foot={
        <>
          <StageTitle ref={title}>{passOnTitle(false)}</StageTitle>
          <p className="mt-1.5 mb-6.5 text-ui-lead text-muted-foreground">
            {passOnText(expiresAt, now)}
          </p>
          <StageButton onClick={onDone} className="w-50">
            Done
          </StageButton>
        </>
      }
    >
      <StageGap size={headingTop(window)} />
      <StageHeading
        label="You say"
        note={line.clip?.source === "preview" ? "AI voice" : undefined}
        title={asTitle(phrase.meaning)}
      />
      <div data-awake={isAwake} className={isAwake ? "flex flex-1 flex-col" : asleepClassName}>
        <StageWords
          syllables={line.syllables}
          thai={line.thai}
          {...largestWords(window)}
          firstRow={phrase.firstRow}
          ride={ride}
        />
      </div>
    </StageFrame>
  );
}

export interface PassOnDaysProps {
  expiresAt: Date;
  now: Date;
  isExtending: boolean;
  /** What the button says, which leads on from here. */
  action: string;
  onDone: () => void;
}

/** The Pass is on, or longer, without a phrase that led here: its days fill. */
export function PassOnDays({ expiresAt, now, isExtending, action, onDone }: PassOnDaysProps) {
  const title = useFocusOnArrival();
  return (
    <StageFrame className="pb-3">
      <PassDays
        title={passOnTitle(isExtending)}
        titleRef={title}
        activeUntil={expiresAt}
        now={now}
        note={`${doesNotRenew} ${receiptLine}`}
        isNew
      >
        <StageButton onClick={onDone} className="min-w-50">
          {action}
        </StageButton>
      </PassDays>
    </StageFrame>
  );
}

/** Strokes are grey and words hidden until the ball has reached them, which is when a fill has a path. */
const asleepClassName =
  "flex flex-1 flex-col [&_[data-slot=ring]]:hidden [&_[data-slot=tone-stroke]>path:first-child]:stroke-stroke-locked [&_[data-slot=tone-stroke]>path:first-child]:opacity-100! [&_[data-tone]:not(:has([data-slot=tone-fill][d]))_[data-slot=tone-syllable-text]]:opacity-0";

function useFocusOnArrival(): RefObject<HTMLHeadingElement | null> {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    title.current?.focus({ preventScroll: true });
  }, []);
  return title;
}
