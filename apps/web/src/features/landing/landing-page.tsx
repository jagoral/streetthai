import { SoundsLink, soundsTitle } from "../sounds/sounds-link.tsx";
import { Chevron } from "../../components/chevron.tsx";
import {
  politeWords,
  voices,
  type PhraseLine,
  type Syllable,
  type TopicPhrase,
  type Voice,
} from "@streetthai/content";
import { lineWidth } from "@streetthai/ui";
import { Link } from "@tanstack/react-router";
import {
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  type Ref,
} from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { soundStarts as soundStartsHere, type SoundStart } from "../../audio/sound-start.ts";
import type { Clock } from "../../billing/clock.ts";
import { LogoMark } from "../../components/logo-mark.tsx";
import { ClipError } from "../../components/play-button.tsx";
import { wordsOfLine } from "../../components/tone-syllables.tsx";
import { asTitle } from "../../lib/as-title.ts";
import { cn } from "../../lib/utils.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { KeyHint, StageChoice, politeOptions } from "../../stage/stage-controls.tsx";
import { useStageKeys } from "../../stage/stage-keys.ts";
import type { LandingContent } from "./landing-content.ts";
import { browserLandingMotion, type LandingMotion } from "./landing-motion.ts";
import { LandingBall, LandingWord, WaitingStroke } from "./landing-word.tsx";
import { politeName, useLanding, type Landing } from "./use-landing.ts";

export interface LandingPageProps {
  content: LandingContent;
  /** The voice of the chosen polite word, or `undefined` before the choice. */
  voice: Voice | undefined;
  audio: AudioPlayer;
  clock: Pick<Clock, "sleep">;
  /** Saves the polite word. `voice` follows, a moment later when the device is still reading. */
  onChoose: (voice: Voice) => void;
  onStart: () => void;
  /** The way back into a conversation that was left before its end. */
  resume?: Resume | undefined;
  /** Takes the focus back to Start. */
  startRef?: Ref<HTMLButtonElement>;
  /** Whether the app has taken the page over. The other states of the page in the HTML stand still. */
  isLive?: boolean;
  /** Tells what was pressed before the app ran. The page asks once, as soon as it is live. */
  takeEarly?: (() => EarlyPress | undefined) | undefined;
  motion?: LandingMotion;
  rideMotion?: RideMotion;
  soundStarts?: SoundStart;
}

export interface Resume {
  /** What the button says, such as "Go on to your lines". */
  readonly label: string;
  /** What the quiet button under it says, which opens the first line or goes on with a practice. */
  readonly startAgain: string;
  readonly onResume: () => void;
  readonly onStartAgain: () => void;
}

/** `data-early` of a control that can be pressed before the app runs. */
export type EarlyPress = Voice | "start";

/**
 * The first page of somebody new: one real phrase that waits for its last word. They choose their polite
 * word, it moves into the line, the phrase plays, and Start leads on.
 */
export function LandingPage({
  content: { phrase, freePhrases, hasConversation },
  voice,
  audio,
  clock,
  onChoose,
  onStart,
  resume,
  startRef,
  isLive = true,
  takeEarly,
  motion = browserLandingMotion,
  rideMotion,
  soundStarts = soundStartsHere,
}: LandingPageProps) {
  const landing = useLanding({
    voice,
    lines: phrase.lines,
    audio,
    clock,
    motion,
    rideMotion,
    soundStarts,
    onChoose,
  });
  const { shown, choose, togglePlay } = landing;
  const isChosen = shown !== undefined;
  const hasTakenEarly = useRef(false);

  useEffect(() => {
    if (!isLive || hasTakenEarly.current) return;
    hasTakenEarly.current = true;
    const early = takeEarly?.();
    if (early === "start") (resume?.onResume ?? onStart)();
    else if (early !== undefined) choose(early);
  }, [choose, isLive, onStart, resume, takeEarly]);

  useStageKeys(
    isLive
      ? {
          "1": () => choose("male"),
          "2": () => choose("female"),
          " ": isChosen ? togglePlay : undefined,
        }
      : {},
  );

  return (
    <main
      ref={landing.page}
      data-slot="landing"
      className="isolate mx-auto flex min-h-dvh w-full max-w-120 flex-col bg-background px-6 pt-[env(safe-area-inset-top,0px)] pb-[max(8px,env(safe-area-inset-bottom,0px))] text-foreground lg:max-w-354 lg:px-12 lg:pb-6 snug:px-22"
    >
      <LandingBar />
      {isChosen ? (
        <Chosen
          landing={landing}
          voice={shown}
          phrase={phrase}
          hasSounds={!hasConversation}
          onStart={onStart}
          resume={resume}
          startRef={startRef}
        />
      ) : (
        <Unchosen landing={landing} phrase={phrase} freePhrases={freePhrases} />
      )}
      <div
        ref={landing.layer}
        aria-hidden="true"
        inert
        className="pointer-events-none fixed inset-0 -z-1 overflow-hidden"
      />
    </main>
  );
}

function LandingBar() {
  return (
    <header className="flex h-13 shrink-0 items-center justify-between lg:h-22">
      <div data-glide="logo" className="flex items-center gap-2.5 lg:gap-3">
        <LogoMark className="h-7 w-auto" />
        <p className="text-[1.0625rem] leading-[1.5rem] font-medium lg:text-[1.25rem] lg:leading-[1.75rem]">
          StreetThai
        </p>
      </div>
      <LegalLinks className="hidden gap-6 text-[0.9375rem] leading-[1.375rem] lg:flex" />
    </header>
  );
}

interface LegalLinksProps {
  className: string;
}

function LegalLinks({ className }: LegalLinksProps) {
  return (
    <nav aria-label="Legal" className={cn("text-muted-foreground", className)}>
      {legalLinks.map(({ to, label }) => (
        <Link
          key={to}
          to={to}
          className="touch-control flex min-h-11 min-w-11 items-center justify-center transition-colors duration-120 hover:text-foreground max-lg:active:opacity-60"
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}

interface UnchosenProps {
  landing: Landing;
  phrase: TopicPhrase;
  freePhrases: number;
}

function Unchosen({ landing, phrase, freePhrases }: UnchosenProps) {
  const { words } = wordsOf(phrase.lines.male);
  return (
    <>
      <div data-leaves="" className="@container shrink-0 pt-3.5 lg:pt-4">
        <h1 className="text-[min(2.3125rem,10.8cqi)] leading-[1.135] tracking-[-0.03em] lg:text-[4rem] lg:leading-[4.375rem] lg:tracking-[-0.035em]">
          Speak everyday Thai
        </h1>
        <p className="pt-2 text-ui-lead leading-6 text-muted-foreground lg:text-[1.25rem] lg:leading-[1.75rem]">
          Listen to short phrases and repeat them.{" "}
          <span className="inline-block">{`The first ${freePhrases} are free.`}</span>
        </p>
      </div>
      <span className="hidden min-h-10 flex-1 lg:block" />
      <div className="flex flex-1 flex-col lg:flex-none lg:flex-row lg:justify-between lg:gap-16">
        <section className="flex flex-1 flex-col lg:min-w-0">
          <span className="min-h-3 flex-1 lg:hidden" />
          <PhraseTitle phrase={phrase} as="h2" />
          <p className="sr-only">{`${spelled(words)}, then your polite word.`}</p>
          <PhraseWords
            phrase={phrase}
            className="mt-3.25 [--largest:72px] max-lg:[@media(height<50rem)]:[--largest:44px] lg:mt-11 lg:[--largest:108px] lg:[@media(height<50rem)]:mt-7"
          />
          <span className="flex-1 lg:hidden" />
        </section>
        <section
          aria-labelledby="polite-word"
          className="flex shrink-0 flex-col lg:w-100 snug:w-110"
        >
          <div data-leaves="">
            <h2
              id="polite-word"
              className="text-[1.375rem] leading-[1.75rem] font-medium lg:text-[1.5rem] lg:leading-[2rem]"
            >
              Choose your polite word
            </h2>
            <p className="pt-1.5 text-ui-md leading-6 text-muted-foreground">
              It ends a polite sentence. Men usually say <PoliteSound voice="male" /> and{" "}
              <span className="whitespace-nowrap">
                women <PoliteSound voice="female" />.
              </span>{" "}
              You can choose either.
            </p>
          </div>
          <div
            role="group"
            aria-labelledby="polite-word"
            className={cn(
              "-mx-2 grid grid-cols-[repeat(auto-fit,minmax(min(100%,8.75rem),1fr))] gap-2.5 pt-5.25 lg:mx-0 lg:gap-3 lg:pt-5.75",
              landing.pressed !== undefined && "pointer-events-none",
            )}
          >
            {voices.map((voice, index) => (
              <PoliteCard
                key={voice}
                voice={voice}
                shortcut={String(index + 1)}
                isPressed={landing.pressed === voice}
                onChoose={({ clientX: x, clientY: y }) => landing.choose(voice, { x, y })}
              />
            ))}
          </div>
          <noscript>
            <p className="pt-3 text-ui-md">StreetThai needs JavaScript to play the phrases.</p>
          </noscript>
        </section>
      </div>
      <span className="hidden flex-1 lg:block" />
      <div data-leaves="" className="shrink-0 pt-1.5 lg:hidden">
        <LegalLinks className="flex flex-wrap justify-center gap-x-4.5 text-ui-sm" />
      </div>
    </>
  );
}

interface PoliteCardProps {
  voice: Voice;
  shortcut: string;
  isPressed: boolean;
  onChoose: (event: MouseEvent) => void;
}

function PoliteCard({ voice, shortcut, isPressed, onChoose }: PoliteCardProps) {
  const { syllable } = politeWords[voice];
  return (
    <button
      type="button"
      data-leaves=""
      data-option=""
      data-early={voice}
      aria-label={syllable.soundSpelling}
      aria-keyshortcuts={shortcut}
      onClick={onChoose}
      className={cn(
        "relative h-41 max-lg:[@media(height<50rem)]:h-38 rounded-[1.625rem] bg-card text-left text-card-foreground transition-[scale,background-color] duration-120 ease-settle active:scale-97 data-pressed:scale-97 motion-reduce:scale-100! lg:h-64.5 lg:rounded-[2rem] lg:hover:bg-muted/70 snug:h-77 xl:[@media(width>=88.5rem)_and_(height>=50rem)]:h-84",
        isPressed && "scale-97",
      )}
    >
      <span
        aria-hidden="true"
        className="absolute top-4 left-6.5 text-[43px] lg:top-6 lg:left-8 lg:text-[54px] snug:top-7 snug:text-[66px]"
      >
        <LandingWord syllables={[syllable]} name={politeName(voice)} />
      </span>
      <PlaySign className="absolute right-5 bottom-5 size-6 lg:right-auto lg:bottom-6.5 lg:left-7 lg:size-8" />
      <span className="absolute right-7 bottom-7.5 hidden lg:block">
        <KeyHint>{shortcut}</KeyHint>
      </span>
    </button>
  );
}

interface ChosenProps {
  landing: Landing;
  voice: Voice;
  phrase: TopicPhrase;
  /** Whether the way to the Sound Spelling intro is here. While Start opens the conversation, only Home has it. */
  hasSounds: boolean;
  onStart: () => void;
  resume: Resume | undefined;
  startRef: Ref<HTMLButtonElement> | undefined;
}

function Chosen({ landing, voice, phrase, hasSounds, onStart, resume, startRef }: ChosenProps) {
  const { isPlaying, playback, ride, start } = landing;
  const line = phrase.lines[voice];
  return (
    <>
      <span className="min-h-2 flex-123 lg:flex-1" />
      <section className="shrink-0">
        <div className="flex items-center justify-between gap-4 lg:justify-start lg:gap-4.5">
          <PhraseTitle phrase={phrase} as="h1" />
          {line.clip !== undefined && (
            <div data-enters="" className="flex shrink-0 items-center gap-4.5">
              <button
                ref={landing.playButton}
                type="button"
                data-practice=""
                aria-label={`Play: ${phrase.meaning}`}
                aria-pressed={isPlaying}
                onClick={landing.togglePlay}
                onKeyDown={(event) => event.repeat && event.preventDefault()}
                className="flex size-13 items-center justify-center rounded-full bg-card text-card-foreground transition-[scale] duration-120 ease-settle active:scale-96 motion-reduce:active:scale-100 lg:size-15"
              >
                <PlaySign isStop={isPlaying} className="size-6 lg:size-7" />
              </button>
              <span className="hidden lg:block">
                <KeyHint>Space</KeyHint>
              </span>
            </div>
          )}
        </div>
        <ReadLine
          phrase={phrase}
          line={line}
          isSounding={landing.isSounding}
          hasFailed={playback.status === "failed"}
        />
        <PhraseWords
          phrase={phrase}
          voice={voice}
          landing={landing}
          className="mt-3.25 [--largest:72px] lg:mt-4.75 lg:[--largest:max(60px,min(126px,(100dvh-296px)/4))]"
        >
          <LandingBall ride={ride} />
        </PhraseWords>
        <ClipError playback={playback} className="pt-3 text-left" />
      </section>
      <span className="min-h-4 flex-159 lg:h-9.5 lg:min-h-0 lg:flex-none" />
      <PoliteSwitch landing={landing} voice={voice} />
      <LandingStart
        state={start}
        hasSounds={hasSounds}
        onStart={onStart}
        resume={resume}
        startRef={startRef}
      />
      <span className="hidden flex-1 lg:block" />
    </>
  );
}

interface PoliteSwitchProps {
  landing: Landing;
  voice: Voice;
}

/** Changes the polite word and plays the line again. It leaves out the second half of a double tap on a card. */
function PoliteSwitch({ landing, voice }: PoliteSwitchProps) {
  const isIgnored = useRef(false);
  const judge = ({ clientX: x, clientY: y }: PointerEvent) => {
    isIgnored.current = landing.isDoubleTap({ x, y });
  };
  return (
    <div
      data-enters=""
      onPointerDownCapture={judge}
      onClickCapture={(event) => {
        if (isIgnored.current && event.detail > 0) event.stopPropagation();
        isIgnored.current = false;
      }}
      className="flex shrink-0 flex-wrap items-center justify-between lg:justify-start lg:gap-5"
    >
      <span aria-hidden="true" className="text-ui-md text-muted-foreground">
        Your polite word
      </span>
      <StageChoice
        label="Your polite word"
        options={switchOptions}
        chosen={voice}
        onChoose={landing.choose}
        sound
        isRightInHtml
      />
    </div>
  );
}

interface LandingStartProps {
  state: Landing["start"];
  hasSounds: boolean;
  onStart: () => void;
  resume: Resume | undefined;
  startRef: Ref<HTMLButtonElement> | undefined;
}

/** What leads on from the landing page. Everything here takes a press only once `state` is `open`. */
function LandingStart({ state, hasSounds, onStart, resume, startRef }: LandingStartProps) {
  return (
    <div
      data-enters=""
      inert={state !== "open"}
      className={cn("shrink-0 pt-4.5 lg:pt-6.5", state === "hidden" && "motion-reduce:invisible")}
    >
      {hasSounds && (
        <SoundsLink
          name="landing-sounds"
          className="touch-control -mt-3.5 mb-3.5 flex min-h-11 items-center justify-between text-ui-md text-muted-foreground active:opacity-60 lg:hidden"
        >
          {soundsTitle}
          <Chevron direction="forward" className="size-4.5 shrink-0" />
        </SoundsLink>
      )}
      <div className="flex flex-col lg:flex-row lg:items-center lg:gap-7">
        <button
          ref={startRef}
          type="button"
          data-early="start"
          onClick={resume?.onResume ?? onStart}
          className="flex min-h-16 w-full items-center justify-center rounded-[34px] bg-primary px-3 py-2 text-center text-[1.125rem] leading-[1.625rem] font-medium text-primary-foreground transition-[scale] duration-120 ease-settle active:scale-97 data-pressed:scale-97 motion-reduce:scale-100! lg:min-h-17 lg:w-auto lg:min-w-45 lg:px-8"
        >
          {resume?.label ?? "Start"}
        </button>
        {resume === undefined ? (
          <p className="pt-3.5 text-center text-ui-sm text-muted-foreground lg:pt-0 lg:text-ui-md">
            No account is needed.
          </p>
        ) : (
          <button
            type="button"
            onClick={resume.onStartAgain}
            className="touch-control -mt-1 -mb-1.5 flex min-h-11 items-center justify-center text-ui-md underline-offset-4 hover:underline max-lg:active:opacity-60 lg:my-0"
          >
            {resume.startAgain}
          </button>
        )}
        {hasSounds && (
          <SoundsLink
            name="landing-sounds-wide"
            className="hidden items-center gap-1 rounded-full text-ui-md whitespace-nowrap underline-offset-4 hover:underline lg:inline-flex"
          >
            {soundsTitle}
            <Chevron direction="forward" className="size-4.5" />
          </SoundsLink>
        )}
      </div>
      <LegalLinks className="flex flex-wrap justify-center gap-x-4.5 pt-1 text-ui-sm lg:hidden" />
    </div>
  );
}

interface PhraseTitleProps {
  phrase: TopicPhrase;
  as: "h1" | "h2";
}

function PhraseTitle({ phrase, as: Heading }: PhraseTitleProps) {
  const isPreview = voices.some((voice) => phrase.lines[voice].clip?.source === "preview");
  return (
    <div className="min-w-0">
      <Heading
        data-glide="title"
        className="w-fit text-[1.125rem] leading-[1.625rem] font-medium wrap-anywhere lg:text-[1.5rem] lg:leading-[2rem]"
      >
        {asTitle(phrase.meaning)}
      </Heading>
      {isPreview && (
        <p data-glide="preview" className="w-fit text-ui-sm text-muted-foreground">
          AI voice
        </p>
      )}
    </div>
  );
}

interface PhraseWordsProps {
  phrase: TopicPhrase;
  voice?: Voice;
  landing?: Landing;
  /** Sets `--largest`, the largest word this window takes. */
  className: string;
  children?: ReactNode;
}

/**
 * The words of the phrase over their strokes and meanings, as large as the row allows. Without a voice a
 * pale stroke waits in the place of the longer polite word.
 */
function PhraseWords({ phrase, voice, landing, className, children }: PhraseWordsProps) {
  const line = phrase.lines[voice ?? "male"];
  const { words, polite } = wordsOf(line);
  const width = voice === undefined ? widestLine(phrase) : lineWidth(line.syllables);
  return (
    <div aria-hidden="true" data-ride-scroller="" className="@container shrink-0">
      <div
        ref={landing?.ride.phrase}
        data-slot="landing-line"
        data-tune={voice === undefined ? undefined : "hello"}
        className={cn(
          "relative flex gap-[0.42em] pb-[calc(0.176em+27.2px)] lg:pb-[calc(0.176em+34.2px)] font-sound font-semibold [--spare:0.2] transition-none lg:[--spare:0.305] **:transition-none",
          className,
        )}
        style={{ fontSize: `min(var(--largest), 100cqi / (${width} + var(--spare)))` }}
      >
        {words.map((word, index) => (
          <WordWithMeaning
            key={index}
            name={`meaning-${index}`}
            meaning={line.wordMeanings?.[index]}
          >
            <LandingWord
              syllables={word}
              name={`word-${index}`}
              ride={landing?.ride}
              hasRing={index === 0 && landing?.hasRing === true}
            />
          </WordWithMeaning>
        ))}
        {voice === undefined ? (
          <WaitingStroke width={politeWidth} />
        ) : (
          <WordWithMeaning name="meaning-polite" meaning="polite word" isNew>
            <span key={voice} data-leaves="" className="block">
              <LandingWord
                syllables={polite}
                name={politeName(voice)}
                ride={landing?.ride}
                hasRing={words.length === 0 && landing?.hasRing === true}
              />
            </span>
          </WordWithMeaning>
        )}
        {children}
      </div>
    </div>
  );
}

interface WordWithMeaningProps {
  name: string;
  meaning: string | undefined;
  /** The word the visitor just learned: its meaning stands in ink and comes last. */
  isNew?: boolean;
  children: ReactNode;
}

function WordWithMeaning({ name, meaning, isNew = false, children }: WordWithMeaningProps) {
  return (
    <span className="relative block">
      {children}
      {meaning !== undefined && (
        <span className="absolute top-[calc(100%+0.176em+7.2px)] left-0">
          <span
            data-glide={name}
            data-enters={isNew ? "late" : undefined}
            className={cn(
              "block w-max font-interface text-[min(0.9375rem,4.81cqi)] leading-[1.25rem] lg:text-[1.25rem] lg:leading-[1.6875rem]",
              isNew ? "font-medium" : "font-normal text-muted-foreground",
            )}
          >
            {meaning}
          </span>
        </span>
      )}
    </span>
  );
}

interface ReadLineProps {
  phrase: TopicPhrase;
  line: PhraseLine;
  /** Whether the clip plays or is about to. */
  isSounding: boolean;
  /** Whether the clip did not play, which the page announces instead of the line. */
  hasFailed: boolean;
}

/** The whole line for a screen reader. It is announced after the clip and not over it. */
function ReadLine({ phrase, line, isSounding, hasFailed }: ReadLineProps) {
  const [last, setLast] = useState({ line, isSounding });
  const [isAnnounced, setIsAnnounced] = useState(false);
  if (last.line !== line || last.isSounding !== isSounding) {
    setLast({ line, isSounding });
    setIsAnnounced(last.line === line && !isSounding && !hasFailed);
  }
  const { words, polite } = wordsOf(line);
  const said = `${phrase.meaning} ${spelled([...words, polite])}.`;
  return (
    <>
      <p role="status" className="sr-only">
        {isAnnounced && said}
      </p>
      {!isAnnounced && <p className="sr-only">{said}</p>}
    </>
  );
}

interface PlaySignProps {
  isStop?: boolean;
  className: string;
}

function PlaySign({ isStop = false, className }: PlaySignProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="currentColor">
      {isStop ? (
        <rect x="6" y="6" width="12" height="12" rx="2.5" />
      ) : (
        <path
          d="M8 5.5v13l10.5-6.5z"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

interface PoliteSoundProps {
  voice: Voice;
}

function PoliteSound({ voice }: PoliteSoundProps) {
  return (
    <span className="font-sound font-semibold text-foreground">
      {politeWords[voice].syllable.soundSpelling}
    </span>
  );
}

const legalLinks = [
  { to: "/terms", label: "Terms" },
  { to: "/privacy", label: "Privacy" },
  { to: "/refund", label: "Refunds" },
] as const;

const switchOptions = politeOptions.map((option, index) => ({
  ...option,
  shortcut: String(index + 1),
}));

const politeWidth = Math.max(...voices.map((voice) => lineWidth([politeWords[voice].syllable])));

function widestLine({ lines }: TopicPhrase): number {
  return Math.max(...voices.map((voice) => lineWidth(lines[voice].syllables)));
}

interface LineWords {
  readonly words: readonly (readonly Syllable[])[];
  readonly polite: readonly Syllable[];
}

function spelled(words: LineWords["words"]): string {
  return words.map((word) => word.map(({ soundSpelling }) => soundSpelling).join("-")).join(" ");
}

/** The words of a line, and its polite word, which is the last one. */
function wordsOf({ syllables }: Pick<PhraseLine, "syllables">): LineWords {
  const words = wordsOfLine(syllables);
  return { words: words.slice(0, -1), polite: words.at(-1) ?? [] };
}
