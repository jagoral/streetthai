import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useSlower } from "../../audio/slower-store.ts";
import { soundStarts as appSoundStarts } from "../../audio/sound-start.ts";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import { ClipError } from "../../components/play-button.tsx";
import { slowerRate } from "../../components/slower-toggle.tsx";
import { TextRuler } from "../../components/text-ruler.tsx";
import { cn } from "../../lib/utils.ts";
import { browserMotion } from "../../ride/ride-motion.ts";
import { useBallRide } from "../../ride/use-ball-ride.ts";
import { StageFrame, headingTop, largestWords } from "../../stage/stage-frame.tsx";
import { SaidAfterSound } from "../../components/said-after-sound.tsx";
import { slowerThatPlays } from "../../components/slower-that-plays.ts";
import { useStageKeys } from "../../stage/stage-keys.ts";
import { useStageWindow } from "../../stage/stage-window.ts";
import { StageWords } from "../../stage/stage-words.tsx";
import { ThaiWindow } from "../../stage/thai-window.tsx";
import { StageClipError, type StagePlayback } from "../phrases/phrase-stage.tsx";
import {
  LineCard,
  cardWordSize,
  previewNote,
  saidLine,
  stageLines,
  useTrade,
} from "../phrases/stage-cards.tsx";
import { StageMore } from "../phrases/stage-more.tsx";
import { useWordMeanings } from "../phrases/word-meanings.ts";
import { SaveMessage, saveSlot, StageSaveWithMessage } from "../saved/save-button.tsx";
import { howToSayIt } from "./how-to-say-it.ts";
import { SentenceEnds } from "./sentence-ends.tsx";
import { fromTheStart } from "../steps/use-open-step.ts";
import type { BuildUpScreenProps } from "./build-up-screen.tsx";
import { nextAct, type StepButtons } from "../steps/step-buttons.ts";
import { StepStagePlayer } from "../steps/step-stage-player.tsx";
import { buttonNames } from "./build-up-run.ts";
import { StepLine } from "./step-line.tsx";
import { hiddenForStep } from "../steps/place-mark.tsx";
import { StepVoice } from "../steps/step-voice.tsx";
import { spokenStep, stepTitle, trailSteps } from "./step-words.ts";
import { TrailBar } from "../steps/trail-bar.tsx";
import { useBuildUp } from "./use-build-up.ts";
import { stageMeanings, useStageSteps } from "./use-stage-steps.ts";
import { asTitle } from "../../lib/as-title.ts";

export interface BuildUpStageProps extends Omit<
  BuildUpScreenProps,
  "topic" | "onBack" | "isFromPhrase"
> {
  /** Which Reply Variant stands in the large place first, on the last step. */
  startWithReply?: number | undefined;
  /** Hears whether a clip plays, and how to play or stop it. */
  onPlayback?: ((playback: StagePlayback) => void) | undefined;
}

/**
 * A Build-up on a desktop stage. Each step stands large in one row, and the last one is the stage of its
 * phrase with the two reply cards, which trade places with the sentence. Enter is Next, Space plays, and
 * Left and Right look at the other steps in silence.
 */
export function BuildUpStage({
  buildUp: loaded,
  audio,
  following,
  slower,
  voices,
  save,
  motion = browserMotion,
  soundStarts = appSoundStarts,
  opensAt = fromTheStart,
  onStep,
  onDone,
  isSettled = true,
  startWithReply,
  onPlayback,
}: BuildUpStageProps) {
  const { card, steps } = loaded;
  const { voice } = voices;
  const window = useStageWindow();
  const buildUp = useBuildUp({
    buildUp: loaded,
    voice,
    audio,
    slower,
    motion,
    soundStarts,
    firstStep: opensAt.step,
    isHeard: opensAt.isHeard,
    onDone,
  });
  const { run, words, buttons, frames } = buildUp;
  const { step } = run;
  const last = steps.length - 1;
  const isLast = step === last;
  const [chosen, setChosen] = useState(startWithReply);
  const [startUrl, setStartUrl] = useState<string | undefined>(undefined);
  const lines = stageLines(card, voices, isLast ? chosen : undefined);
  const { cards } = lines;
  const reply = lines.large.reply === undefined ? undefined : lines.large;
  const replyUrl = reply?.line.clip?.url;
  const replyLine = reply?.line;
  const replyMeanings = useWordMeanings(replyLine);
  const isSlower = useSlower(slower);
  const replyPlayback = useClipPlayback({
    audio,
    url: replyUrl,
    autoPlay: replyUrl !== undefined && replyUrl === startUrl,
    playbackRate: isSlower ? slowerRate : 1,
  });
  const replyRide = useBallRide({ playback: replyPlayback, line: reply?.line ?? noLine, motion });
  const page = useRef<HTMLDivElement>(null);
  const main = useRef<HTMLButtonElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const trade = useTrade(stage);
  const { layouts, tops, least, rulers } = useStageSteps(stage, words, card.firstRow);
  const trail = useMemo(() => trailSteps(loaded, voice), [loaded, voice]);
  const playback = reply === undefined ? buildUp.playback : replyPlayback;
  const sounds = reply === undefined ? buttons.main === "stop" : replyPlayback.status === "playing";
  const shownButtons: StepButtons =
    reply === undefined ? buttons : { main: sounds ? "stop" : "play", isReady: true };
  const isWide = window.width >= 1200;
  /** Whether there is room for a sentence of two or three lines between Next and Slower. */
  const hasRoom = window.width >= 1280;
  const isUnderSave = hasRoom && window.height >= 780;
  const cardWord = cardWordSize(lines, window, reply === undefined ? card.firstRow : undefined);

  function toggle() {
    if (reply !== undefined) replyPlayback.toggle();
    else if (sounds) buildUp.stop();
    else buildUp.play();
  }
  const toggleNow = useRef(toggle);
  useLayoutEffect(() => {
    toggleNow.current = toggle;
  });
  useLayoutEffect(
    () => onPlayback?.({ playing: sounds, toggle: () => toggleNow.current() }),
    [onPlayback, sounds],
  );
  useEffect(() => onStep?.(step), [onStep, step]);

  /** Puts the sentence back in the large place before the Learner goes to another step. */
  function showSentence() {
    setStartUrl(undefined);
    setChosen(undefined);
  }

  function lookAt(next: number) {
    if (next < 0 || next > last) return;
    if (page.current?.querySelector(':is([data-arrives], [data-slot="trail"]) :focus')) {
      main.current?.focus({ preventScroll: true });
    }
    showSentence();
    buildUp.lookAt(next);
  }

  function choose(index: number) {
    const picked = cards[index];
    if (!isLast || picked === undefined) return;
    if (reply === undefined && (sounds || run.waits !== undefined)) buildUp.stop();
    if (document.activeElement?.matches(`[data-slot="${saveSlot}"]`) === true) {
      const openStroke = '[data-slot="trail"] [aria-current="step"]';
      page.current?.querySelector<HTMLElement>(openStroke)?.focus({ preventScroll: true });
    }
    trade(index);
    setChosen(picked.reply);
    setStartUrl(picked.reply === undefined ? undefined : picked.line.clip?.url);
    if (picked.reply === undefined) buildUp.play();
  }

  function leaveReply() {
    if (run.words === "still") onDone();
  }

  useStageKeys({
    " ": toggle,
    Enter: reply === undefined ? buildUp.pressNext : leaveReply,
    ArrowLeft: () => lookAt(step - 1),
    ArrowRight: () => lookAt(step + 1),
    "1": isLast && cards[0] ? () => choose(0) : undefined,
    "2": isLast && cards[1] ? () => choose(1) : undefined,
  });

  const onwardTo = !isLast ? "step" : following === undefined ? "topic" : "phrase";
  const arrives = {
    "data-arrives": last,
    inert: !isLast,
    style: { visibility: isLast ? undefined : "hidden" },
  } as const;
  const note = previewNote(reply?.line ?? buildUp.line);
  /** Whether the last line is a longer one that, without room beside Next, stands beside the title. */
  const isBesideTitle = !hasRoom && howToSayIt[loaded.summary.id] !== undefined;
  const hasEndsRoom = hasRoom || save.message === undefined;
  const ends = isLast && hasEndsRoom && playback.status !== "failed" && (
    <SentenceEnds
      buildUp={loaded.summary.id}
      following={following}
      hasRoom={hasRoom}
      className={
        hasRoom
          ? "ml-2 min-w-0"
          : isBesideTitle
            ? "absolute inset-x-0 top-0 text-right text-foreground"
            : "-my-2.5 ml-auto min-w-0 text-right text-ui-sm text-foreground"
      }
    />
  );

  return (
    <div ref={page} className="contents">
      <StageFrame
        controls={
          <>
            <div {...arrives} className="flex gap-2">
              <ThaiWindow
                trigger={
                  <button type="button" className="stage-button px-4.5">
                    Show to a local
                  </button>
                }
                onOpen={showSentence}
                label="In Thai"
                thai={card.lines[voice].thai}
                nameLabel="What it says"
                name={card.meaning}
                playback={card.lines[voice].clip && { ...buildUp.playback, toggle }}
                note={previewNote(card.lines[voice])}
              />
              <StageSaveWithMessage
                save={save}
                isAway={reply !== undefined}
                isMessageElsewhere={!isUnderSave}
              />
            </div>
            <div
              inert={!isLast}
              className={cn("transition-opacity duration-300", !isLast && "invisible opacity-0")}
            >
              <StageMore
                audio={audio}
                card={card}
                voices={{
                  ...voices,
                  onReplyVoiceChange: (next) => {
                    setStartUrl(undefined);
                    voices.onReplyVoiceChange(next);
                  },
                }}
              />
            </div>
          </>
        }
        foot={
          <div className="flex h-21 items-center gap-4 grand:h-25">
            <SaidAfterSound
              text={reply && saidLine(reply)}
              hasSound={replyUrl !== undefined}
              isSounding={replyPlayback.status === "playing"}
            />
            <StepStagePlayer
              buttons={shownButtons}
              names={buttonNames(shownButtons, onwardTo)}
              onward={isLast ? "Next phrase" : "Next"}
              isEnd={onwardTo === "topic"}
              ride={reply === undefined ? buildUp.ride : replyRide}
              onMain={reply === undefined ? buildUp.pressMain : toggle}
              onNext={reply === undefined ? buildUp.pressNext : leaveReply}
              slower={slowerThatPlays(slower, {
                audio,
                isSounding: shownButtons.main === "stop",
                play: reply === undefined ? buildUp.pressMain : toggle,
              })}
              main={main}
              {...(isWide && {
                beside: (
                  <>
                    <StageClipError playback={playback} />
                    {hasRoom && ends}
                  </>
                ),
              })}
            />
          </div>
        }
      >
        <div style={{ height: `${headingTop(window) / 16}rem` }} className="shrink-0" />
        <div
          data-settled={isSettled}
          className={cn("mb-4.5 flex shrink-0 flex-col gap-1", hiddenForStep)}
        >
          <div className="flex items-center gap-3.5 text-ui-sm text-muted-foreground grand:text-ui-md">
            <span className="shrink-0 whitespace-nowrap">
              {reply === undefined ? "Build a sentence" : reply.who}
            </span>
            <TrailBar
              steps={trail}
              step={step}
              isHeard={isLast || run.heard.has(step)}
              onStep={(next) => {
                showSentence();
                buildUp.backTo(next);
              }}
              isSettled={isSettled}
              className="relative -my-3 shrink-0"
            />
            {!isWide && playback.status === "failed" ? (
              <ClipError playback={playback} className="text-left" />
            ) : (
              note !== undefined && <span className="shrink-0">{note}</span>
            )}
            {isBesideTitle && ends && (
              <div className="relative min-w-0 flex-1 self-stretch">{ends}</div>
            )}
            {!hasRoom && !isBesideTitle && ends}
            {!isUnderSave && (
              <SaveMessage
                save={save}
                className={cn("min-w-0 text-right", (hasRoom || !ends) && "ml-auto")}
              />
            )}
          </div>
          <div className="grid">
            {steps.map(({ meaning }, index) => {
              const Title = index === step ? "h2" : "p";
              return (
                <Title
                  key={index}
                  data-title={index}
                  aria-hidden={index !== step}
                  className={cn(
                    "col-start-1 row-start-1 text-ui-xl font-medium grand:text-ui-xl-wide",
                    isBesideTitle && index === last && "pr-66",
                  )}
                  style={{ visibility: index === step ? undefined : "hidden" }}
                >
                  {index === last && reply !== undefined
                    ? asTitle(reply.meaning)
                    : stepTitle(meaning)}
                </Title>
              );
            })}
          </div>
        </div>
        <div ref={stage} className="relative flex min-h-0 flex-1 shrink-0 flex-col gap-5.5">
          <div
            data-slot="step-area"
            data-trade="large"
            className="flex flex-1 origin-top-left flex-col"
            style={{ minHeight: least }}
          >
            {layouts !== undefined && (
              <div
                className={cn("absolute inset-x-0", reply !== undefined && "hidden")}
                style={{ top: tops[step] ?? 0 }}
              >
                <StepLine
                  words={words}
                  layouts={layouts}
                  tops={tops}
                  root={page}
                  run={run}
                  ride={buildUp.line.clip === undefined ? undefined : buildUp.ride}
                  frames={frames}
                  onStill={buildUp.settle}
                  meaningClassOf={(index) =>
                    index === last ? stageMeanings.sentence : stageMeanings.step
                  }
                />
              </div>
            )}
            {reply !== undefined && (
              <StageWords
                key={reply.reply}
                syllables={reply.line.syllables}
                thai={reply.line.thai}
                {...largestWords(window)}
                meanings={replyMeanings}
                ride={replyUrl === undefined ? undefined : replyRide}
              />
            )}
          </div>
          {cards.length > 0 && (
            <div {...arrives} className="flex shrink-0 flex-col gap-2.5 snug:flex-row snug:gap-4">
              {cards.map((line, index) => (
                <LineCard
                  key={index}
                  line={line}
                  number={index + 1}
                  isSaved={save.isSaved}
                  word={cardWord && cardWord * window.scale}
                  onChoose={() => choose(index)}
                />
              ))}
            </div>
          )}
          {rulers.map((ruler, index) => (
            <TextRuler key={index} {...ruler} />
          ))}
        </div>
      </StageFrame>
      <StepVoice
        text={`${spokenStep(words, step)} ${nextAct(buttons, buttonNames(buttons, onwardTo))}.`}
        step={step}
        isSilent={
          reply === undefined && !sounds && run.waits === undefined && run.words === "still"
        }
        hasFailed={playback.status === "failed"}
        isHeard={run.heard.has(step)}
      />
    </div>
  );
}

const noLine = { syllables: [] };
