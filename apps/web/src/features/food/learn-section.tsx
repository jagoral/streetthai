import { useEffect, useMemo, useRef, useState } from "react";
import { type Dish, type DishSentence, type OrderChange, type Voice } from "@streetthai/content";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import type { SlowerStore } from "../../audio/slower-store.ts";
import { useSlower } from "../../audio/slower-store.ts";
import { useVoiced } from "../../components/device-marks.tsx";
import { ClipError, PlayButton } from "../../components/play-button.tsx";
import { slowerRate } from "../../components/slower-toggle.tsx";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { useBallRide } from "../../ride/use-ball-ride.ts";
import { StageSlower } from "../../stage/stage-controls.tsx";
import { whatTheLinesAre, whyTheNameDiffers } from "./dish-words.ts";
import { amountOf } from "./order-amount.ts";
import { OrderWords } from "./order-words.tsx";
import { orderParts } from "./order-parts.ts";
import { Words, type WordsProps } from "../phrases/word-by-word-row.tsx";
import { meantWords } from "../phrases/word-meanings.ts";
import { SoundsLink, soundsTitle } from "../sounds/sounds-link.tsx";
import { TasteAdvice } from "./taste-line.tsx";
import { useSaidTwice, type RunningLine } from "./use-said-twice.ts";
import { WhoSaysWhat } from "./polite-choice.tsx";

interface LearnSectionProps {
  readonly dish: Dish;
  /** Everything that can be asked for after the order, what was chosen first. */
  readonly changes: readonly OrderChange[];
  readonly voice: Voice;
  readonly onVoiceChange: (voice: Voice) => void;
  readonly slower: SlowerStore;
  readonly audio: AudioPlayer;
  readonly running: RunningLine;
  readonly motion: RideMotion | undefined;
  /** What is good to know about the dish, such as where its sauce comes. */
  readonly advice: readonly string[];
}

/** The lesson: every line by itself, with its own Play, whose ball rides the strokes of that line. */
export function LearnSection({
  dish,
  changes,
  voice,
  onVoiceChange,
  slower,
  audio,
  running,
  motion,
  advice,
}: LearnSectionProps) {
  const isSlower = useSlower(slower);
  const order = dish.sentences[voice];
  const nameDiffers = whyTheNameDiffers[dish.slug];
  const amount = amountOf(order);
  const shared = { audio, running, motion, playbackRate: isSlower ? slowerRate : 1 };
  return (
    <section aria-labelledby="learn-to-say-it" className="flex flex-col pt-7 pb-4">
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <h2
          id="learn-to-say-it"
          tabIndex={-1}
          className="text-[1.5rem] leading-7.5 tracking-[-0.02em] outline-none"
        >
          Learn to say it
        </h2>
        {order.clip !== undefined && <StageSlower slower={isSlower} onSlowerChange={slower.set} />}
      </div>
      <p className="text-ui-md text-pretty text-muted-foreground">
        {whatTheLinesAre}
        {order.clip !== undefined && " Tap a word to hear it alone."}
      </p>
      <SoundsLink
        name="dish-sounds"
        className="flex min-h-11 items-center self-start text-ui-md font-medium underline underline-offset-4"
      >
        {soundsTitle}
      </SoundsLink>
      <WhoSaysWhat voice={voice} onChoose={onVoiceChange} className="pb-4" />
      <LessonLine
        {...shared}
        line={order}
        says={amount === undefined ? dish.name : `${dish.name}, ${amount}`}
        newRowAt={orderParts(order).firstRow}
      />
      {nameDiffers !== undefined && <p className="pb-4 text-ui-md text-pretty">{nameDiffers}</p>}
      {changes.map(({ id, meaning, lines }) => (
        <LessonLine key={id} {...shared} line={lines[voice]} says={meaning} />
      ))}
      {order.clip?.source === "preview" && (
        <p className="pb-3 text-ui-sm text-muted-foreground">AI voice</p>
      )}
      <TasteAdvice sentences={advice} className="border-t border-border pt-4 text-ui-md" />
    </section>
  );
}

interface LessonLineProps {
  readonly line: DishSentence;
  readonly says: string;
  readonly newRowAt?: number | undefined;
  readonly audio: AudioPlayer;
  readonly running: RunningLine;
  readonly motion: RideMotion | undefined;
  readonly playbackRate: number;
}

function LessonLine({
  line,
  says,
  newRowAt,
  audio,
  running,
  motion,
  playbackRate,
}: LessonLineProps) {
  const { playback, isYourTurn } = useSaidTwice({ running, audio, clip: line.clip, playbackRate });
  const ride = useBallRide({
    playback: { status: isYourTurn ? "idle" : playback.status, clipTime: playback.clipTime },
    line,
    motion,
  });
  const shownRide = line.clip === undefined ? undefined : ride;
  const button = useRef<HTMLButtonElement>(null);
  const voiced = useVoiced();
  const words = useMemo(() => meantWords(line), [line]);
  const oneWord: WordsProps["audio"] = {
    playPart: (url, part) => {
      running.current?.();
      running.current = undefined;
      audio.playPart(url, part);
    },
  };
  return (
    <div className="border-t border-border pt-3 pb-4">
      <div className="flex items-center gap-3 pb-3">
        {line.clip !== undefined && (
          <PlayButton
            playback={playback}
            label={`Play: ${says}`}
            ride={{ home: button, ballIsOut: ride.ballIsOut }}
            size="compact"
          />
        )}
        <div className="min-w-0 flex-1">
          <p className="text-ui-lead font-medium text-pretty">{says}</p>
          {line.clip !== undefined && (
            <p aria-live="polite" className="text-ui-md text-muted-foreground">
              {isYourTurn ? (
                <span className="font-medium text-foreground">Your turn: say it</span>
              ) : (
                "Listen, say it, listen again"
              )}
            </p>
          )}
        </div>
      </div>
      <ClipError playback={playback} />
      <div {...voiced} data-slot="lesson-line">
        {words.length === 0 ? (
          <OrderWords sentence={line} largest={largestWord} ride={shownRide} />
        ) : (
          <Words
            words={words}
            clip={line.clip}
            audio={oneWord}
            name={says}
            newRowAt={newRowAt}
            ride={shownRide}
            className="px-0 pt-0 pb-0 @min-[320px]:px-0"
          />
        )}
      </div>
    </div>
  );
}

/** Brings the lesson to the top of the phone, for somebody who wants to speak for themselves. */
export function goToLesson(): void {
  const heading = document.getElementById("learn-to-say-it");
  const isCalm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  heading?.focus({ preventScroll: true });
  heading?.closest("section")?.scrollIntoView({ behavior: isCalm ? "auto" : "smooth" });
}

/** Whether the lesson has come up to the top quarter of the phone, where a way to it is of no more use. */
export function useIsInLesson(): boolean {
  const [isIn, setIsIn] = useState(false);
  useEffect(() => {
    const lesson = document.getElementById("learn-to-say-it")?.closest("section");
    if (lesson === null || lesson === undefined) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => setIsIn(entry?.isIntersecting === true),
      { rootMargin: "0px 0px -75% 0px" },
    );
    observer.observe(lesson);
    return () => observer.disconnect();
  }, []);
  return isIn;
}

/** The largest word of a line without Word Meanings, in frame px. */
const largestWord = 42;
