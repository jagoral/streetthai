import { useEffect, useRef, type ReactNode } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import type { SlowerStore } from "../../audio/slower-store.ts";
import { slowerThatPlays } from "../../components/slower-that-plays.ts";
import { ClipError } from "../../components/clip-error.tsx";
import { PlayButton } from "../../components/play-button.tsx";
import { prefersReducedMotion } from "../../lib/reduced-motion.ts";
import { cn } from "../../lib/utils.ts";
import { StageSlower } from "../../stage/stage-controls.tsx";
import { SoundsLink, strokesTitle } from "../sounds/sounds-link.tsx";
import { listenFor } from "./listen-for.ts";
import { NewLetters } from "./new-letters.tsx";
import { OrderWords } from "./order-words.tsx";
import type { DishOrder } from "./use-dish-order.ts";
import { useLineInSight } from "./use-line-in-sight.ts";
import type { SayIt, SayStep } from "./use-say-it.ts";

/** Short names of the sentences to practise, and at the end of the whole order when it has more than one. */
export function sayItNames({ chosen }: Pick<DishOrder, "chosen">): readonly string[] {
  if (chosen.length === 0) return ["The dish"];
  return ["The dish", ...chosen.map(({ name }) => name), "Whole order"];
}

export interface SayItWordsProps {
  readonly said: DishOrder;
  readonly sayIt: SayIt;
  readonly audio: AudioPlayer;
  /** The largest words, in frame px, of a sentence alone and of one in the whole order. */
  readonly sizes: SayItSizes;
  readonly isPhone?: boolean;
}

export interface SayItSizes {
  readonly alone: number;
  readonly inOrder: number;
}

/**
 * What somebody says now: its English, its words, and what to do. While they say it from memory only the words go, and
 * the strokes and the meanings stay in their places. The whole order comes last: with its words, then with its strokes and meanings, and then from its English alone.
 */
export function SayItWords({ said, sayIt, audio, sizes, isPhone = false }: SayItWordsProps) {
  const { lines, hasShortOrder } = said;
  const { at, isWhole, isEnglishOnly, isReady, isHidden, step, playback, line, ride } = sayIt;
  const list = useRef<HTMLOListElement>(null);
  const isSounding = playback.status === "playing";
  useLineInSight({ list, at: line, isSounding: isPhone && isWhole && isSounding });
  useEffect(() => {
    if (isPhone || !isWhole || !isSounding) return;
    list.current?.children[line]?.scrollIntoView({ block: "nearest" });
  }, [isPhone, isSounding, isWhole, line]);
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!isReady) return;
    title.current?.scrollIntoView({
      block: "nearest",
      behavior: prefersReducedMotion() ? "instant" : "smooth",
    });
  }, [isReady]);
  const goal = isReady
    ? "That was your whole order."
    : isWhole
      ? step === "try"
        ? "You are at the stall. Say your whole order."
        : "This is your whole order."
      : (said.meanings[at] ?? "");
  const wordsOf = (index: number, largest: number) => {
    const sentence = lines[index];
    if (sentence === undefined) return null;
    const url = sentence.clip?.url;
    return (
      <OrderWords
        sentence={sentence}
        isOneRow={index > 0 || hasShortOrder}
        largest={largest}
        ride={index === line ? ride : undefined}
        onPart={
          isHidden || url === undefined
            ? undefined
            : (part) => {
                playback.stop();
                audio.playPart(url, part);
              }
        }
      />
    );
  };
  const shown = step === "try" && !isHidden ? "compare" : step;
  const open = lines[at];
  const hint = open === undefined ? undefined : listenFor(open);
  return (
    <div data-slot="say-it-words" className="flex flex-col gap-5 compact:gap-3">
      <h1
        ref={title}
        tabIndex={-1}
        className={cn(
          "scroll-mt-20 font-medium text-balance outline-none",
          isWhole ? "text-ui-xl" : "text-[1.5rem] leading-7.5",
        )}
      >
        {goal}
      </h1>
      <div
        className={cn(
          "rounded-3xl bg-card py-4 text-card-foreground max-[359px]:-mx-2 max-[359px]:px-2",
          isWhole && isPhone ? "-mx-2 px-2.5" : "px-4",
        )}
      >
        {isWhole ? (
          <ol ref={list} aria-label="Your whole order" className="flex flex-col gap-3">
            {lines.map((_, index) => (
              <li
                key={said.lineNames[index]}
                data-slot="say-it-line"
                className={cn(
                  isPhone ? "scroll-my-8" : "scroll-mt-8 scroll-mb-44",
                  "transition-opacity duration-200",
                  isSounding && index !== line && "opacity-40",
                )}
              >
                <p className="text-ui-md font-medium">{said.meanings[index]}</p>
                {isHidden && isEnglishOnly ? (
                  <div className="mt-2.5 h-3 border-b-2 border-dashed border-border" />
                ) : (
                  <div className={cn("pt-1", isHidden && withoutWords)}>
                    {wordsOf(index, sizes.inOrder)}
                  </div>
                )}
              </li>
            ))}
          </ol>
        ) : (
          <div className={cn("py-1", isHidden && withoutWords)}>{wordsOf(at, sizes.alone)}</div>
        )}
      </div>
      <p role="status" className="sr-only">
        {!isSounding && (isReady ? goal : whatToDo[step].join(" "))}
        {!isSounding && step === "compare" && hint !== undefined && (
          <> {`Listen for ${hint.sound}: ${hint.tone}`}</>
        )}
      </p>
      <div
        aria-hidden="true"
        data-slot="what-to-do"
        className="grid text-center *:col-start-1 *:row-start-1"
      >
        {steps.map((one) => (
          <p key={one} className={cn(one !== shown && "invisible")}>
            <span className={one === "try" ? "text-ui-xl font-semibold" : "text-ui-lead-lg"}>
              {!(isReady && one === "compare") && whatToDo[one][0]}
            </span>
            <span className="block text-ui-md text-muted-foreground">
              {whatToDo[one][1]}
              {one === "compare" && hint !== undefined && (
                <>
                  Listen for{" "}
                  <span className="font-sound font-semibold text-foreground">{hint.sound}</span>:{" "}
                  {hint.tone}
                </>
              )}
            </span>
          </p>
        ))}
      </div>
      {at === 0 && !isWhole && (
        <SoundsLink
          name="say-it-sounds"
          className="flex min-h-11 items-center self-center text-ui-md text-muted-foreground underline underline-offset-4 hover:text-foreground"
        >
          {strokesTitle}
        </SoundsLink>
      )}
      {!isWhole && open !== undefined && <NewLetters key={at} sentence={open} />}
    </div>
  );
}

export interface SayItKeysProps {
  readonly said: DishOrder;
  readonly sayIt: SayIt;
  readonly audio: AudioPlayer;
  readonly slower: SlowerStore;
  readonly playbackRate: number;
  /** Ends the practice. */
  readonly onDone: () => void;
  /** Show the vendor, for the end of the practice on a phone. */
  readonly vendor?: ReactNode;
}

/** Play, and beside it what the Learner can do next: hide the words, show them, go on, or at the end be done. */
export function SayItKeys({
  said,
  sayIt,
  audio,
  slower,
  playbackRate,
  onDone,
  vendor,
}: SayItKeysProps) {
  const {
    step,
    isHeard,
    isHidden,
    playback,
    ride,
    hideWords,
    showWords,
    goOn,
    onlyEnglish,
    isWhole,
    isReady,
  } = sayIt;
  const focusPlay = () => ride.home.current?.focus({ preventScroll: true });
  return (
    <div data-slot="say-it-keys" className="flex flex-col items-center gap-1">
      <ClipError playback={playback} />
      <div className="flex min-h-11 items-center justify-center gap-2">
        {said.order.clip?.source === "preview" && (
          <p className="text-ui-sm text-muted-foreground">AI voice</p>
        )}
        <StageSlower
          slower={playbackRate !== 1}
          onSlowerChange={
            slowerThatPlays(slower, {
              audio,
              isSounding: playback.status === "playing",
              play: playback.toggle,
            }).set
          }
        />
      </div>
      <div className="flex w-full flex-wrap items-center justify-center gap-2">
        <PlayButton
          playback={playback}
          label={isWhole ? "Play your whole order" : "Play this sentence"}
          ride={ride}
          size="compact"
          quiet={step === "compare" || (step === "listen" && isHeard)}
        />
        {step === "listen" && (
          <button
            type="button"
            onClick={() => {
              focusPlay();
              hideWords();
            }}
            className={cn(
              wayOnClassName,
              isHeard ? "bg-primary text-primary-foreground" : quietClassName,
            )}
          >
            Try it without the words
          </button>
        )}
        {step === "try" && (
          <button
            type="button"
            onClick={() => {
              focusPlay();
              showWords();
            }}
            className={cn(wayOnClassName, quietClassName)}
          >
            {isHidden ? "Show the words" : "Keep the words"}
          </button>
        )}
        {step === "compare" && (
          <>
            <button
              type="button"
              onClick={() => {
                focusPlay();
                hideWords();
              }}
              className={cn(wayOnClassName, quietClassName)}
            >
              Once more
            </button>
            {isReady ? (
              <button
                type="button"
                onClick={onDone}
                className={cn(wayOnClassName, "bg-primary text-primary-foreground")}
              >
                Done
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  focusPlay();
                  (isWhole ? onlyEnglish : goOn)();
                }}
                className={cn(wayOnClassName, "bg-primary text-primary-foreground")}
              >
                {isWhole ? "Now from English alone" : "Go on"}
              </button>
            )}
          </>
        )}
      </div>
      {isReady && vendor}
    </div>
  );
}

/** A button that leads on, as wide as its row allows. */
export const wayOnClassName =
  "min-h-15 min-w-min wrap-normal flex-1 basis-0 rounded-[30px] px-2 py-0.5 text-ui-md leading-4.5 font-medium max-[359px]:px-1 transition-[scale] duration-120 ease-settle select-none active:scale-96 motion-reduce:active:scale-100 forced-colors:border";

/** A way on that is not the main one. */
export const quietClassName = "bg-card text-card-foreground inset-ring-2 inset-ring-border";

const steps = ["listen", "try", "compare"] as const;

const whatToDo = {
  listen: ["Listen, and say it with the voice."],
  try: ["Now you: say it aloud.", "Then press Play and compare."],
  compare: ["Compare yours with the voice."],
} satisfies Record<SayStep, readonly string[]>;

/** Hides the words, also from a screen reader. The strokes and the meanings stay. */
const withoutWords =
  "[&_[data-slot=tone-syllable-text]]:invisible [&_[data-slot=stage-words]_.sr-only]:invisible [&_[data-slot=tone-syllables]_.sr-only]:invisible";
