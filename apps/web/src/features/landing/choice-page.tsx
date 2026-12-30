import {
  voices,
  type PhraseLine,
  type SpokenLine,
  type TopicPhrase,
  type Voice,
} from "@streetthai/content";
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode, type Ref } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import { ClipError } from "../../components/play-button.tsx";
import { asTitle } from "../../lib/as-title.ts";
import { cn } from "../../lib/utils.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { useBallRide, type BallRide } from "../../ride/use-ball-ride.ts";
import { KeyHint } from "../../stage/stage-controls.tsx";
import { keepFocus, useStageKeys } from "../../stage/stage-keys.ts";
import { LandingBar } from "./landing-bar.tsx";
import { landingClassName } from "./landing-frame.tsx";
import { LandingBall, LandingWord } from "./landing-word.tsx";
import { spelled, wordsOf } from "./line-words.ts";

export interface ChoicePageProps {
  phrase: TopicPhrase;
  /** The voice of the saved polite word, for somebody who comes back to change it. */
  voice: Voice | undefined;
  audio: AudioPlayer;
  onChoose: (voice: Voice) => void;
  onGoOn: (voice: Voice) => void;
  /** Takes the focus back to Go on. */
  goOnRef?: Ref<HTMLButtonElement>;
  motion?: RideMotion | undefined;
}

/**
 * The one question before the first conversation: the same phrase as men and as women usually end it. A tap on a
 * card says it and chooses it, as often as the visitor likes, and only Go on leads on.
 */
export function ChoicePage({
  phrase: { lines, meaning },
  voice,
  audio,
  onChoose,
  onGoOn,
  goOnRef,
  motion,
}: ChoicePageProps) {
  const [picked, setPicked] = useState<Voice | undefined>(undefined);
  const [turn, setTurn] = useState(0);
  const [lacksChoice, setLacksChoice] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const cards = useRef<HTMLDivElement>(null);
  const chosen = picked ?? voice;
  const line = chosen === undefined ? noLine : lines[chosen];
  const playback = useClipPlayback({ audio, url: line.clip?.url, autoPlay: turn > 0, turn });
  const ride = useBallRide({ playback, line, motion, turn });

  useEffect(() => {
    if (document.activeElement === document.body) heading.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    for (const each of voices) {
      const url = lines[each].clip?.url;
      if (url !== undefined) void audio.load(url);
    }
  }, [audio, lines]);

  function choose(next: Voice): void {
    setLacksChoice(false);
    setPicked(next);
    setTurn((last) => last + 1);
    if (next !== chosen) onChoose(next);
  }

  function goOn(): void {
    if (chosen === undefined) setLacksChoice(true);
    else onGoOn(chosen);
  }

  /** The arrows change the choice, as in every group of radio buttons. */
  function onArrow(event: KeyboardEvent, from: number): void {
    const step = arrows[event.key];
    if (step === undefined) return;
    event.preventDefault();
    const next = voices.at((from + step) % voices.length);
    if (next === undefined) return;
    choose(next);
    cards.current?.querySelector<HTMLElement>(`[data-voice="${next}"]`)?.focus();
  }

  useStageKeys({
    "1": () => choose("male"),
    "2": () => choose("female"),
    " ": chosen && (() => choose(chosen)),
    Enter: goOn,
  });

  return (
    <main data-slot="landing" className={landingClassName}>
      <LandingBar />
      <span className="flex-1" />
      <div className="flex shrink-0 flex-col lg:flex-row lg:items-center lg:justify-between lg:gap-16">
        <div className="lg:max-w-110">
          <h1
            ref={heading}
            id="polite-word"
            tabIndex={-1}
            className="text-[1.375rem] leading-[1.75rem] font-medium outline-none lg:text-[2rem] lg:leading-[2.5rem]"
          >
            {`Choose your polite “${asTitle(meaning)}”`}
          </h1>
          <p
            id="polite-word-why"
            className="pt-1.5 text-ui-md leading-6 text-muted-foreground lg:pt-3 lg:text-ui-lead-lg"
          >
            In Thai, a small word at the end makes a sentence polite.
          </p>
        </div>
        <div className="lg:w-120 lg:shrink-0">
          <div
            ref={cards}
            role="radiogroup"
            aria-labelledby="polite-word"
            aria-describedby="polite-word-why"
            className="-mx-2 flex flex-col gap-2.5 pt-4.5 lg:mx-0 lg:gap-3 lg:pt-0"
          >
            {voices.map((each, index) => (
              <PoliteCard
                key={each}
                voice={each}
                line={lines[each]}
                shortcut={String(index + 1)}
                isChosen={each === chosen}
                isInTabOrder={each === (chosen ?? voices[0])}
                ride={each === chosen ? ride : undefined}
                onChoose={() => choose(each)}
                onKeyDown={(event) => onArrow(event, index)}
              />
            ))}
          </div>
          <div className="flex justify-between gap-4 pt-3 text-ui-sm text-muted-foreground">
            <p role="status">
              {lacksChoice ? (
                <span className="font-medium text-foreground">Choose one of the two first.</span>
              ) : (
                "You can change it later in Settings."
              )}
            </p>
            {voices.some((each) => lines[each].clip?.source === "preview") && (
              <p className="shrink-0">AI voice</p>
            )}
          </div>
          <ClipError playback={playback} className="pt-2 text-left" />
        </div>
      </div>
      <div className="sticky bottom-0 z-1 shrink-0 bg-background pt-3.5 pb-2 lg:static lg:w-120 lg:self-end lg:pt-4.5">
        <button
          ref={goOnRef}
          type="button"
          aria-disabled={chosen === undefined}
          aria-keyshortcuts="Enter"
          onClick={goOn}
          className={cn(
            actClassName,
            "relative w-full",
            chosen === undefined
              ? "bg-card text-muted-foreground"
              : "bg-primary text-primary-foreground",
          )}
        >
          Go on
          <span className="absolute right-7 hidden lg:block">
            <KeyHint>Enter</KeyHint>
          </span>
        </button>
      </div>
      <span className="flex-2 lg:flex-1" />
    </main>
  );
}

interface PoliteCardProps {
  voice: Voice;
  line: PhraseLine;
  shortcut: string;
  isChosen: boolean;
  isInTabOrder: boolean;
  /** The ball that rides the line while its clip plays. */
  ride: BallRide | undefined;
  onChoose: () => void;
  onKeyDown: (event: KeyboardEvent) => void;
}

function PoliteCard({
  voice,
  line,
  shortcut,
  isChosen,
  isInTabOrder,
  ride,
  onChoose,
  onKeyDown,
}: PoliteCardProps) {
  const { words, polite } = wordsOf(line);
  return (
    <button
      type="button"
      role="radio"
      aria-checked={isChosen}
      aria-label={`${usualSpeakers[voice]} ${spelled([...words, polite])}`}
      aria-keyshortcuts={shortcut}
      tabIndex={isInTabOrder ? 0 : -1}
      data-option=""
      data-voice={voice}
      onMouseDown={keepFocus}
      onClick={onChoose}
      onKeyDown={onKeyDown}
      className={cn(
        "relative rounded-[1.625rem] px-5.5 pt-3 pb-3.5 text-left transition-[scale,background-color] duration-120 ease-settle active:scale-98 motion-reduce:scale-100! max-[22.5rem]:py-2 lg:rounded-[2rem] lg:px-8 lg:pt-4.5 lg:pb-5",
        isChosen
          ? "bg-secondary/70 text-secondary-foreground"
          : "bg-card text-card-foreground lg:hover:bg-muted/70",
      )}
    >
      <span className="block pb-1.5 text-ui-md font-medium">{usualSpeakers[voice]}</span>
      <div
        ref={ride?.phrase}
        data-slot="landing-line"
        data-tune={isChosen ? "hello" : undefined}
        className="relative flex flex-wrap gap-x-[0.42em] text-[clamp(21px,calc((100dvh-360px)/11),34px)] lg:text-[2.875rem] lg:[@media(height<45rem)]:text-[2.25rem]"
      >
        {words.map((word, index) => (
          <WordWithMeaning key={index} meaning={line.wordMeanings?.[index]}>
            <LandingWord syllables={word} ride={ride} />
          </WordWithMeaning>
        ))}
        <WordWithMeaning meaning="polite word" isNew>
          <LandingWord syllables={polite} ride={ride} />
        </WordWithMeaning>
        {ride !== undefined && <LandingBall ride={ride} />}
      </div>
      <span
        aria-hidden="true"
        className={cn(
          "absolute top-3 right-5 size-6 rounded-full transition-[border-width,border-color] duration-120 max-[22.5rem]:top-2 lg:top-5 lg:right-7",
          isChosen ? "border-[7px] border-foreground" : "border-2 border-muted-foreground",
        )}
      />
      <span className="absolute top-5 right-17 hidden lg:block">
        <KeyHint>{shortcut}</KeyHint>
      </span>
    </button>
  );
}

interface WordWithMeaningProps {
  meaning: string | undefined;
  /** The polite word, which the page is about. */
  isNew?: boolean;
  children: ReactNode;
}

function WordWithMeaning({ meaning, isNew = false, children }: WordWithMeaningProps) {
  return (
    <span className="block">
      {children}
      <span
        className={cn(
          "block w-max pt-2 font-interface text-ui-sm",
          isNew ? "font-medium" : "text-muted-foreground",
        )}
      >
        {meaning}
      </span>
    </span>
  );
}

const usualSpeakers = {
  male: "Men usually say",
  female: "Women usually say",
} as const satisfies Record<Voice, string>;

const arrows: Readonly<Partial<Record<string, number>>> = {
  ArrowDown: 1,
  ArrowRight: 1,
  ArrowUp: -1,
  ArrowLeft: -1,
};

const noLine: SpokenLine = { syllables: [] };

const actClassName =
  "flex min-h-16 items-center justify-center rounded-[34px] px-3 py-2 text-center text-[1.125rem] leading-[1.625rem] font-medium transition-[scale,background-color,color] duration-120 ease-settle active:scale-97 data-pressed:scale-97 motion-reduce:scale-100! lg:min-h-17 lg:px-8";
