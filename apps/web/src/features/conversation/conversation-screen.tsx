import type { ConversationCard, SpokenLine, StallPrice, Voice } from "@streetthai/content";
import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import { browserHasShown } from "../../lib/screen-change.ts";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { soundStarts as appSoundStarts, type SoundStart } from "../../audio/sound-start.ts";
import { iconButtonClassName } from "../../components/action-class.ts";
import { Chevron } from "../../components/chevron.tsx";
import { useVoiced } from "../../components/device-marks.tsx";
import { cn } from "../../lib/utils.ts";
import { browserMotion, type RideMotion } from "../../ride/ride-motion.ts";
import { KeyHint } from "../../stage/stage-controls.tsx";
import { useStageKeys } from "../../stage/stage-keys.ts";
import { useStageWindow } from "../../stage/stage-window.ts";
import { browserLandingMotion, type LandingMotion } from "../landing/landing-motion.ts";
import { hiddenForStep } from "../steps/place-mark.tsx";
import { StepPlayer } from "../steps/step-player.tsx";
import { StepStagePlayer } from "../steps/step-stage-player.tsx";
import { TrailBar } from "../steps/trail-bar.tsx";
import type { TrailSize } from "../steps/trail.ts";
import { Answers } from "./answers.tsx";
import { ballBox, type BallGoal } from "./conversation-ball.ts";
import { isSamePlace, noChoices, type Choices, type Place } from "./conversation-places.ts";
import {
  type LetterHelp,
  type Note,
  failedText,
  gapHint,
  gapWord,
  ownWord,
  hiddenLine,
  hintsOf,
  noteId,
  noteOf,
  spokenLineTones,
  statusOf,
  titleOfStep,
  turnLabel,
} from "./conversation-copy.ts";
import { ConversationLine } from "./conversation-line.tsx";
import { conversationLayout } from "./conversation-layout.ts";
import {
  canHideWords,
  hasHeardPrice,
  hidesLetters,
  hidesWords,
  isAsking,
  isAskingPrice,
  isFromMemory,
  isListening,
  isSlowed,
  type ConversationRun,
} from "./conversation-run.ts";
import { stopsAtGap, talkParts, type TalkLines } from "./conversation-steps.ts";
import { fitConversationLine, plainConversationLine } from "./line-fit.ts";
import { OwnWordButtons, OwnWordField } from "./own-word-field.tsx";
import { writtenCountry } from "./written-country.ts";
import { footerClassName, OwnLines } from "./own-lines.tsx";
import { PriceChoices } from "./price-choices.tsx";
import { SmallLine } from "./small-line.tsx";
import { SmallPlayer } from "./small-player.tsx";
import { useConversationFocus } from "./use-conversation-focus.ts";
import { useConversationMotion } from "./use-conversation-motion.ts";
import { useConversation } from "./use-conversation.ts";
import { useNoteInSight } from "./use-note-in-sight.ts";
import { usePageRoom } from "./use-page-room.ts";
import { useTextRuler } from "./use-text-ruler.ts";
import { nameWords } from "./word-names.ts";

export interface ConversationScreenProps {
  conversation: TalkLines;
  voice: Voice;
  audio: AudioPlayer;
  motion?: RideMotion | undefined;
  wordMotion?: LandingMotion | undefined;
  soundStarts?: SoundStart;
  firstPlace?: Place;
  firstChoices?: Choices;
  /** Which of the prices the seller names first. */
  firstRound?: number;
  /** Whether the curves of a price show before the Learner has picked it. */
  showsPriceCurves?: boolean;
  /** Whether the neighbour says the first line at once, because Start has just been pressed. */
  isGreeted?: boolean;
  /** Whether Back leaves from the page with the lines, because a row opened that page. */
  leavesFromLines?: boolean;
  /** Changes when the browser itself has gone to `firstPlace`. */
  visit?: string;
  /** Whether the app knows which line the address asks for. The page from the server does not. */
  isSettled?: boolean;
  /** Whether it stands in a window of 1024px or more. */
  isWide?: boolean;
  /** Hears the open place, and whether the Learner went on to it from another one. */
  onPlace?: ((place: Place, isNext: boolean) => void) | undefined;
  onChoices?: ((choices: Choices) => void) | undefined;
  /** Goes one line back in the history of the browser, and returns whether there is one. */
  onStepBack?: () => boolean;
  /** Hears Back on the first line. */
  onLeave: () => void;
  onSkip: () => void;
  /** Hears Go to Home. */
  onDone: () => void;
}

/**
 * The First Conversation, or the talk at the drinks stall. The Learner and the other one pass one ball to each
 * other, and whoever has it speaks. A phone shows it in a column, and a desktop over the whole window with the same parts.
 */
export function ConversationScreen({
  conversation,
  voice,
  audio,
  motion = browserMotion,
  wordMotion = browserLandingMotion,
  soundStarts = appSoundStarts,
  firstPlace = theStart,
  firstChoices = noChoices,
  firstRound = 0,
  showsPriceCurves = false,
  isGreeted = false,
  leavesFromLines = false,
  visit = "",
  isSettled = true,
  isWide = false,
  onPlace,
  onChoices = ignore,
  onStepBack = hasNoLine,
  onLeave,
  onSkip,
  onDone,
}: ConversationScreenProps) {
  const root = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const ball = useRef<HTMLSpanElement>(null);
  const main = useRef<HTMLButtonElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const noteBefore = useRef<() => void>(ignore);
  const talk = useConversation({
    conversation,
    voice,
    audio,
    motion,
    soundStarts,
    firstPlace,
    firstChoices,
    firstRound,
    isGreeted,
    leavesFromLines,
    onChoices,
    onStepBack,
    onLeave,
    onBefore: () => noteBefore.current(),
  });
  const { run, step, before, own, all, buttons, names, slower, send } = talk;
  const { place, saying, choices } = run;
  const voiced = useVoiced();
  const window = useStageWindow();
  const look = conversationLayout(usePageRoom(root, isWide), {
    isWide,
    scale: isWide ? window.scale : 1,
    run,
    step,
  });
  const openAt = all.findIndex(({ key }) => key === step?.key);
  const ruler = useTextRuler(look.meaningSize);
  const isPlain = isAskingPrice(run) && !showsPriceCurves;
  const fitted = useMemo(
    () =>
      step &&
      (isPlain
        ? plainConversationLine(step, look.line)
        : fitConversationLine(step, run, look.line, ruler)),
    [isPlain, look.line, ruler, run, step],
  );
  const wordNames = useMemo(() => {
    const greeting = place.part === "learn" ? own.slice(0, 1) : [];
    return nameWords([...greeting, ...all])[greeting.length + openAt];
  }, [all, openAt, own, place.part]);
  const saidRow = typeof saying?.what === "number" ? saying.what : undefined;
  const ownFits = useMemo(
    () =>
      step === undefined
        ? own.map((one, row) =>
            fitConversationLine(
              one,
              { choices, isOpen: row !== saidRow || stopsAtGap(one.key, choices) },
              look.ownLine,
              ruler,
            ),
          )
        : [],
    [choices, look.ownLine, own, ruler, saidRow, step],
  );

  /** The Learner's lines at the stall as large as the open one, so that each of them starts at the same place. */
  const steady = useMemo(
    () =>
      place.part === "stall"
        ? own.map((one) => fitConversationLine(one, run, look.line, ruler))
        : fitted === undefined
          ? []
          : [fitted],
    [fitted, look.line, own, place.part, ruler, run],
  );
  const ownWidth = Math.max(0, ...steady.map(({ width }) => width));
  const [tallest] = steady.toSorted((one, other) => other.height - one.height);

  const space = look.spaceAround(tallest);

  const goal = goalOf({ run, step, fitted, isPlain, own, ownFits });
  noteBefore.current = useConversationMotion({
    root,
    layer,
    ball,
    goal,
    clipTime: talk.clipTime,
    place,
    change: run.change,
    motion,
    wordMotion,
    onLanded: () => send({ type: "landed" }),
  });
  const { heading, words } = useConversationFocus({ root, main, next, run, isSettled });
  useNoteInSight(run, motion);

  const told = useRef<Place | undefined>(undefined);
  useEffect(() => {
    if (told.current !== undefined && isSamePlace(told.current, place)) return;
    const isNext = told.current !== undefined && run.change.way === "next";
    told.current = place;
    onPlace?.(place, isNext);
  }, [onPlace, place, run.change.way]);

  const visited = useRef(visit);
  useLayoutEffect(() => {
    if (visited.current === visit) return;
    visited.current = visit;
    send({ type: "returned", place: firstPlace, isShown: browserHasShown() });
  }, [firstPlace, send, visit]);

  const asks = isAsking(run);
  const ownWordOf = {
    written: step === undefined ? "" : ownWord(step.key, choices),
    onDone(text: string) {
      const known =
        step?.key === "own-country" && "countries" in conversation
          ? writtenCountry(conversation, text)
          : undefined;
      send({ type: "wrote", text, country: known?.id });
    },
    onCancel: () => send({ type: "cancelled" }),
  };
  useStageKeys(
    !isWide || step === undefined || run.isWriting
      ? {}
      : {
          " ": talk.toggle,
          Enter: talk.goOn,
          ArrowRight: talk.goOn,
          ArrowLeft: () => send({ type: "back" }),
          Escape: onSkip,
          ...(isAskingPrice(run) &&
            hasHeardPrice(run) &&
            Object.fromEntries(
              pricesOf(conversation).map(({ baht }, at) => [
                `${at + 1}`,
                () => send({ type: "picked-price", baht }),
              ]),
            )),
          ...(step.key === "ask-work" &&
            asks &&
            Object.fromEntries(
              occupationsOf(conversation).map(({ id }, at) => [
                `${at + 1}`,
                () => send({ type: "chose-occupation", occupation: id }),
              ]),
            )),
        },
    takesKey,
  );

  const status = saying === undefined ? statusNow({ run, step, voice }) : "";
  const tune = place.part === "learn" && place.key === "hello" ? "hello" : undefined;
  const placeName = "key" in place ? `${place.part}-${place.key}` : place.part;

  const hides = hidesWords(run);
  const isHelpOver = !isWide && look.isLow && hides;
  const noteNow = step && noteOf(run, step, voice);
  const note = <NoteText run={run} note={noteNow} name={placeName} isWide={isWide} />;
  const letterHelp = noteNow?.letter && (
    <LetterHelpText
      help={noteNow.letter}
      name={`${placeName}-letter`}
      isWide={isWide}
      isOwn={step?.speaker === "you"}
    />
  );
  const hintsFirst = place.part === "stall" && !run.showsFirstWord && (step?.words.length ?? 0) > 2;
  const showWords = hides ? (
    <TextButton
      key={hintsFirst ? "first" : "all"}
      name={`${placeName}-show${hintsFirst ? "-first" : ""}`}
      onClick={() => send({ type: hintsFirst ? "showed-first-word" : "showed-words" })}
    >
      {hintsFirst
        ? "Show the first word"
        : run.showsFirstWord
          ? "Show all the words"
          : "Show the words"}
    </TextButton>
  ) : (
    canHideWords(run) && (
      <TextButton name={`${placeName}-hide`} onClick={() => send({ type: "hid-words" })}>
        Hide the words
      </TextButton>
    )
  );

  return (
    <div
      ref={root}
      {...voiced}
      data-slot="conversation"
      data-settled={isSettled}
      className={cn(
        "relative isolate mx-auto w-full text-foreground",
        isWide ? "max-w-354" : "max-w-120",
      )}
    >
      <main
        className={cn(
          "flex min-h-dvh flex-col pt-[env(safe-area-inset-top,0px)] pb-[max(8px,env(safe-area-inset-bottom,0px))]",
          hiddenForStep,
        )}
        style={{ paddingInline: look.pad }}
      >
        <header
          className={cn(
            "grid shrink-0 grid-cols-[1fr_auto_1fr] items-center",
            "-mx-3",
            isWide ? (look.isLow ? "min-h-16" : "min-h-22") : "min-h-13",
            place.part === "stall" &&
              !isWide &&
              "sticky top-[env(safe-area-inset-top,0px)] z-3 bg-background",
          )}
        >
          <button
            type="button"
            aria-label="Back"
            aria-keyshortcuts={isWide ? "ArrowLeft" : undefined}
            onClick={() => send({ type: "back" })}
            className={cn(iconButtonClassName, "relative z-2")}
          >
            <Chevron direction="back" className="size-5.5" />
          </button>
          {step === undefined || look.trail === undefined ? (
            <span />
          ) : (
            <Trail run={run} all={all} at={openAt} size={look.trail} isSettled={isSettled} />
          )}
          {step !== undefined && (
            <button
              type="button"
              aria-keyshortcuts={isWide ? "Escape" : undefined}
              onClick={onSkip}
              className="relative z-2 flex min-h-11 touch-control items-center gap-3 justify-self-end px-3 text-ui-md text-muted-foreground transition-colors duration-120 hover:text-foreground max-lg:active:opacity-60"
            >
              Skip
              {isWide && <KeyHint>Esc</KeyHint>}
            </button>
          )}
        </header>
        {step === undefined || fitted === undefined ? (
          <OwnLines
            page={"key" in place ? talkParts[place.part].end : place.part}
            steps={own}
            fits={ownFits}
            run={run}
            heading={heading}
            isWide={isWide}
            hasFixedButtons={look.hasFixedButtons}
            onSay={(row) => send({ type: "tapped", what: row })}
            onTalk={() => send({ type: "talks" })}
            onDone={onDone}
          />
        ) : (
          <>
            <span className="shrink-0" style={{ height: space.above }} />
            <SmallLine
              key={`before-${placeName}`}
              run={run}
              before={before}
              names={wordNames?.before ?? []}
              isWide={isWide}
              isLow={look.isLow}
              clipTime={talk.clipTime}
              motion={motion}
              onSay={() => send({ type: "tapped", what: "before" })}
            />
            <span className="shrink-0" style={{ height: space.between }} />
            <section
              key={placeName}
              data-leaves=""
              data-question={asks || undefined}
              className={cn(
                "flex shrink-0 flex-col",
                step.speaker === "you" && (isWide ? "max-w-full self-end" : "items-end text-right"),
              )}
              style={
                isWide && step.speaker === "you"
                  ? { width: Math.max(ownWidth, Math.min(460, look.line.width)) }
                  : undefined
              }
            >
              <Text
                name={`${placeName}-who${isListening(run) ? "-waits" : ""}`}
                className={cn(
                  "font-medium",
                  isWide ? "text-ui-lead-lg" : "text-ui-md",
                  isListening(run) && "invisible",
                )}
              >
                {turnLabel(run, step.speaker)}
              </Text>
              <div
                className={cn(
                  "flex w-full flex-wrap items-center gap-3",
                  isWide ? "gap-5" : "min-h-9 justify-between",
                  step.speaker === "you" && !isWide && "justify-end",
                )}
              >
                <h1
                  ref={heading}
                  tabIndex={-1}
                  data-glide={`${placeName}-${titleOfStep(run, step)}`}
                  data-enters=""
                  key={titleOfStep(run, step)}
                  className={cn(
                    "relative z-2 wrap-anywhere outline-none",
                    asks && !isWide && "min-w-0 flex-[1_1_7.5rem]",
                    isWide
                      ? "text-[2.25rem] leading-11 font-medium tracking-[-0.02em]"
                      : asks
                        ? "text-ui-heading"
                        : "text-ui-xl",
                  )}
                >
                  {titleOfStep(run, step)}
                </h1>
                {asks && (
                  <SmallPlayer
                    isPlaying={saying?.what === "line"}
                    isSlower={isSlowed(run)}
                    onSlowerChange={slower.set}
                    onPress={talk.toggle}
                  />
                )}
              </div>
              {!run.isWriting && step.line.clip?.source === "preview" && (
                <Text
                  name={`${placeName}-audio`}
                  className="pt-0.5 text-ui-sm text-muted-foreground"
                >
                  AI voice
                </Text>
              )}
              {isHelpOver && note}
              {isHelpOver && showWords}
              {run.isWriting ? (
                <OwnWordField of={step.key === "own-name" ? "name" : "country"} {...ownWordOf} />
              ) : (
                <>
                  <p ref={words} tabIndex={-1} className="sr-only">
                    {hidesLetters(run) ? hiddenLine(run, step) : spokenLineTones(run, step)}
                  </p>
                  <div
                    onClick={talk.toggle}
                    className={cn(
                      "relative cursor-pointer",
                      isWide ? "mt-3" : look.isLow ? "mt-2" : "mt-5.5",
                    )}
                  >
                    <ConversationLine
                      tune={tune}
                      line={fitted}
                      name={placeName}
                      names={(wordNames?.line ?? []).map((name, index) =>
                        run.isOpen && step.words[index]?.isGap === true
                          ? `${name}-${gapWord(step.key, choices)}`
                          : name,
                      )}
                      isFilling={saying?.what === "line" && saying.part === "sounds"}
                      shown={hidesLetters(run) ? hintsOf(step.key, run) : undefined}
                      hasMeanings={!isListening(run)}
                      meaningClassName={isWide ? "text-[1.25rem] leading-6.75" : "text-ui-note"}
                    />
                    {isWide && letterHelp}
                  </div>
                </>
              )}
              <div
                className={
                  isWide && look.isLow ? "flex flex-wrap items-baseline gap-x-6" : "contents"
                }
              >
                {!isWide && !run.isOpen && letterHelp}
                {!isHelpOver && note}
                {!isHelpOver && showWords}
                {run.pickedPrice !== undefined && run.pickedPrice !== step.baht && (
                  <TextButton
                    name={`${placeName}-another`}
                    onClick={() => send({ type: "tried-another-price" })}
                  >
                    Try another price
                  </TextButton>
                )}
                {step.words.some(({ isGap }) => isGap) &&
                  run.isOpen &&
                  !run.isWriting &&
                  place.part === "learn" && (
                    <TextButton
                      name={`${placeName}-write`}
                      onClick={() => send({ type: "writes" })}
                      slot="write-name"
                    >
                      {ownWordOf.written === "" ? "Write" : "Change"} {gapHint(step.key)}
                    </TextButton>
                  )}
                {!isWide && run.isOpen && letterHelp}
              </div>
            </section>
            <span className="min-h-3 flex-1" />
            {isAskingPrice(run) && "prices" in conversation ? (
              <PriceChoices
                prices={conversation.prices}
                isOpen={hasHeardPrice(run)}
                isWide={isWide}
                onPick={(baht) => send({ type: "picked-price", baht })}
              />
            ) : asks && "countries" in conversation ? (
              <Answers
                key={run.showsMoreCountries ? "more-countries" : step.key}
                asksCountry={step.key === "ask-country"}
                ownCountry={choices.ownCountry}
                chosen={step.key === "ask-country" ? choices.country : undefined}
                showsMore={run.showsMoreCountries}
                conversation={conversation}
                isWide={isWide}
                motion={motion}
                onCountry={(country) => send({ type: "chose-country", country })}
                onMore={() => send({ type: "showed-countries" })}
                onOccupation={(occupation) => send({ type: "chose-occupation", occupation })}
              />
            ) : run.isWriting ? (
              <OwnWordButtons isWide={isWide} {...ownWordOf} />
            ) : (
              <div
                data-slot="conversation-player"
                data-guarded={talk.isGuarded}
                className={cn(
                  "relative grid shrink-0 items-center",
                  look.isLow ? "min-h-25" : "min-h-30",
                  look.isLow && !isWide && "pb-3",
                  "z-3",
                  footerClassName,
                  isWide && "justify-center",
                  look.hasFixedButtons && "sticky bottom-0",
                )}
                style={{ marginInline: -look.pad }}
              >
                {isWide ? (
                  <StepStagePlayer
                    buttons={buttons}
                    names={names}
                    ride={{ ballIsOut: false, home: main }}
                    onMain={talk.pressMain}
                    onNext={talk.pressNext}
                    slower={slower}
                    main={main}
                    next={next}
                  />
                ) : (
                  <div>
                    <StepPlayer
                      buttons={buttons}
                      names={names}
                      ride={{ ballIsOut: false, home: main }}
                      onMain={talk.pressMain}
                      onNext={talk.pressNext}
                      slower={slower}
                      next={next}
                    />
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </main>
      <Ball ball={ball} tune={tune} />
      <div
        ref={layer}
        aria-hidden="true"
        inert
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      />
      <p role="status" data-slot="conversation-voice" className="sr-only">
        {status}
      </p>
    </div>
  );
}

const theStart: Place = { part: "learn", key: "hello" };
const ignore = () => {};

/** What the Learner can answer about their work, when the talk asks for it. */
function occupationsOf(talk: TalkLines): readonly ConversationCard[] {
  return "countries" in talk ? talk.occupations : [];
}

/** What the tea at the stall can cost. */
function pricesOf(talk: TalkLines): readonly StallPrice[] {
  return "prices" in talk ? talk.prices : [];
}

const hasNoLine = () => false;

interface StatusOptions extends Pick<ReturnType<typeof useConversation>, "run" | "step"> {
  readonly voice: Voice;
}

function statusNow({ run, step, voice }: StatusOptions): string {
  if (step === undefined) return run.hasFailed ? failedText : "";
  return statusOf(run, step, voice);
}

/** The numbers choose an answer only while the focus is in the question. */
function takesKey(key: string): boolean {
  return !/^\d$/u.test(key) || Boolean(document.activeElement?.closest("[data-question]"));
}

interface GoalOptions extends Pick<ReturnType<typeof useConversation>, "run" | "step" | "own"> {
  readonly fitted: BallGoal["fitted"] | undefined;
  /** Whether the line shows as one plain stroke. */
  readonly isPlain: boolean;
  readonly ownFits: readonly BallGoal["fitted"][];
}

/** Where the ball belongs: at the start of a line that nobody has said yet, and at its end after that. */
function goalOf({ run, step, fitted, isPlain, own, ownFits }: GoalOptions): BallGoal | undefined {
  const { saying, place } = run;
  if (run.isWriting) return undefined;
  if (step === undefined || fitted === undefined) {
    const row = typeof saying?.what === "number" ? saying.what : 0;
    const [spoken, line] = [own[row], ownFits[row]];
    if (spoken === undefined || line === undefined) return undefined;
    return {
      line: `own-${spoken.key}`,
      fitted: line,
      spoken: spoken.line,
      stroke: 0,
      progress: 0,
      isRing: saying === undefined,
      isRiding: saying?.part === "sounds",
      isWaiting: saying?.part === "waits",
      holder: "the page of lines",
      isBack: false,
    };
  }
  const isSaid = saying?.what === "line";
  const isAtGap = run.isOpen && !isSaid && (run.isHeard || isFromMemory(run));
  const gap = isAtGap ? fitted.strokes.findIndex(({ tone }) => tone === undefined) : -1;
  const isOver = run.isHeard && gap === -1 && !isSaid;
  return {
    line: "key" in place ? `${place.part}-${place.key}` : place.part,
    fitted,
    spoken: isPlain ? asOneSound(step.line) : step.line,
    stroke: isOver ? fitted.strokes.length - 1 : Math.max(0, gap),
    progress: isOver ? 1 : 0,
    isRing: step.speaker === "you" && !isOver && !isSaid,
    isRiding: isSaid && saying.part === "sounds",
    isWaiting: isSaid && saying.part === "waits",
    holder: step.speaker,
    isBack: run.change.way === "back",
  };
}

/** The ball crosses the plain stroke of a price at an even speed, however many syllables it has. */
function asOneSound(line: SpokenLine): SpokenLine {
  const syllables = line.syllables.slice(0, 1);
  const { clip } = line;
  if (clip?.timing === undefined) return { ...line, syllables };
  const { starts, ends, length } = clip.timing;
  const timing = { starts: starts.slice(0, 1), ends: ends.slice(-1), length };
  return { ...line, syllables, clip: { ...clip, timing } };
}

interface TrailProps extends Pick<ReturnType<typeof useConversation>, "run" | "all"> {
  at: number;
  size: TrailSize;
  isSettled: boolean;
}

/** The strokes of the lines. The one of the price is always flat, because its tone would give the price away. */
function Trail({ run, all, at, size, isSettled }: TrailProps) {
  const steps = useMemo(
    () =>
      all.map(({ words, card, baht }, index) => ({
        name: `Line ${index + 1}, ${baht === undefined ? card.meaning : "The price"}`,
        tone: baht === undefined ? (words[0]?.syllables[0]?.tone ?? "mid") : "mid",
      })),
    [all],
  );
  return (
    <TrailBar
      label={`Line ${at + 1} of ${all.length}`}
      steps={steps}
      size={size}
      step={at}
      isHeard={run.isHeard}
      isSettled={isSettled}
      className="relative z-2 shrink-0"
    />
  );
}

interface TextProps {
  name: string;
  className: string;
  children: ReactNode;
}

function Text({ name, className, children }: TextProps) {
  return (
    <p data-glide={name} data-enters="" className={cn("relative z-2", className)}>
      {children}
    </p>
  );
}

interface NoteTextProps {
  run: ConversationRun;
  note: Note | undefined;
  name: string;
  isWide: boolean;
}

function NoteText({ run, note, name, isWide }: NoteTextProps) {
  if (note === undefined) return null;
  const { now, text, sound, after } = note;
  return (
    <p
      key={`${now}${text}`}
      id={noteId}
      data-glide={`${name}-${now}${text}`}
      data-enters="last"
      className={cn(
        "relative z-2 pt-3.5 text-balance",
        isWide ? "max-w-[44em] text-ui-lead-lg" : "max-w-[34em] text-ui-md",
        run.hasFailed ? "text-destructive" : "text-muted-foreground",
      )}
    >
      {now !== undefined && <span className="font-medium text-foreground">{now} </span>}
      {text}
      {sound !== undefined && (
        <>
          {" "}
          <span className="font-sound whitespace-nowrap">{sound}</span>
        </>
      )}
      {after}
    </p>
  );
}

interface LetterHelpTextProps {
  help: LetterHelp;
  name: string;
  isWide: boolean;
  /** Whether it belongs to a line of the Learner, which stands at the right edge of a phone. */
  isOwn: boolean;
}

/**
 * A new letter, large and alone, beside how to say it. It stays while the Learner says the line. A phone shows
 * it under the line, on the side of the one who speaks. A desktop shows it left of the line, where
 * `conversation-layout.ts` keeps `letterHelpWidth` free.
 */
function LetterHelpText({ help, name, isWide, isOwn }: LetterHelpTextProps) {
  return (
    <p
      data-slot="letter-help"
      data-glide={name}
      data-enters="last"
      className={cn(
        "z-2 flex items-center text-muted-foreground",
        isWide
          ? "absolute top-0 right-full mr-12 w-88 gap-5 text-left text-ui-lead-lg"
          : "relative gap-3.5 pt-5 text-ui-md",
        !isWide && isOwn && "flex-row-reverse",
      )}
    >
      <span
        className={cn(
          "-mt-[0.12em] shrink-0 font-sound leading-none font-semibold",
          isWide ? "text-[3.5rem]" : "text-[2.75rem]",
        )}
      >
        {help.letter}
      </span>
      <span>{help.text}</span>
    </p>
  );
}

interface TextButtonProps {
  name: string;
  slot?: string;
  onClick: () => void;
  children: ReactNode;
}

function TextButton({ name, slot, onClick, children }: TextButtonProps) {
  return (
    <button
      type="button"
      data-glide={name}
      data-enters="last"
      data-slot={slot}
      onClick={onClick}
      className="relative z-2 flex min-h-11 w-fit touch-control items-center text-ui-md font-medium underline decoration-1 underline-offset-4"
    >
      {children}
    </button>
  );
}

interface BallProps {
  ball: React.Ref<HTMLSpanElement>;
  /** The tune with which it comes from the landing page. */
  tune: string | undefined;
}

/** The one ball. Its hole opens into the ring on the Learner's turn. */
function Ball({ ball, tune }: BallProps) {
  return (
    <span
      ref={ball}
      aria-hidden="true"
      data-slot="ball"
      data-tune-ball={tune}
      className="conversation-ball pointer-events-none absolute top-0 left-0 z-1 rounded-full bg-foreground forced-colors:bg-[CanvasText]"
      style={{ width: ballBox, height: ballBox, visibility: "hidden" }}
    />
  );
}
