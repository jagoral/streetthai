import type { LoadedBuildUp, TopicSummary } from "@streetthai/content";
import { Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import type { SlowerStore } from "../../audio/slower-store.ts";
import { soundStarts as appSoundStarts, type SoundStart } from "../../audio/sound-start.ts";
import { iconButtonClassName } from "../../components/action-class.ts";
import { Chevron } from "../../components/chevron.tsx";
import { ClipError } from "../../components/play-button.tsx";
import { ScreenFrame } from "../../components/screen-frame.tsx";
import { TextRuler } from "../../components/text-ruler.tsx";
import { asTitle } from "../../lib/as-title.ts";
import { cn } from "../../lib/utils.ts";
import { browserMotion, type RideMotion } from "../../ride/ride-motion.ts";
import { isPlainClick } from "../../stage/list-stage.tsx";
import { PhraseMoreSheet } from "../phrases/phrase-more-sheet.tsx";
import type { PhraseVoices } from "../phrases/phrase-voices.tsx";
import { SaveButton, SaveMessage } from "../saved/save-button.tsx";
import type { PhraseSave } from "../saved/use-saved.tsx";
import { StepPlayer } from "../steps/step-player.tsx";
import { buttonNames } from "./build-up-run.ts";
import { fromTheStart, type OpenStep } from "../steps/use-open-step.ts";
import { useSwipe, type SwipeHand } from "../steps/use-swipe.ts";
import { StepLine } from "./step-line.tsx";
import { hiddenForStep } from "../steps/place-mark.tsx";
import { StepVoice } from "../steps/step-voice.tsx";
import { spokenStep, stepTitle, trailSteps } from "./step-words.ts";
import { TrailBar } from "../steps/trail-bar.tsx";
import { useBuildUp } from "./use-build-up.ts";
import { useStepLayouts } from "./use-step-layouts.ts";

export interface BuildUpScreenProps {
  buildUp: LoadedBuildUp;
  topic: Pick<TopicSummary, "id" | "title">;
  audio: AudioPlayer;
  slower: SlowerStore;
  voices: PhraseVoices;
  save: PhraseSave;
  motion?: RideMotion | undefined;
  soundStarts?: SoundStart;
  /** The step to open, and whether it was heard before. */
  opensAt?: OpenStep;
  /** Hears every step that is shown. */
  onStep?: (step: number) => void;
  /** Hears Next on the last step, which opens the Scene. */
  onDone: () => void;
  /** Whether the app knows which step the address asks for. The page from the server does not. */
  isSettled?: boolean;
  onBack?: () => void;
}

/**
 * A Build-up on a phone: one verb becomes a whole sentence, a word or two at a time. Next brings the new
 * word and plays the step. The white arrow and a swipe go on in silence. The strokes at the top lead back.
 * The last step is the Phrase Card of the sentence, with Save, More and the replies.
 */
export function BuildUpScreen({
  buildUp: loaded,
  topic,
  audio,
  slower,
  voices,
  save,
  motion = browserMotion,
  soundStarts = appSoundStarts,
  opensAt = fromTheStart,
  onStep,
  onDone,
  isSettled = true,
  onBack,
}: BuildUpScreenProps) {
  const { card, summary } = loaded;
  const { voice } = voices;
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
  const { run, words, ride, line, playback, frames } = buildUp;
  const { step } = run;
  const last = loaded.steps.length - 1;
  const isLast = step === last;
  const names = buttonNames(buildUp.buttons, isLast);
  const [reply] = card.replyVariants;
  const hand = useRef<SwipeHand>(null);
  const page = useRef<HTMLDivElement>(null);
  const { layouts, tops, lowered, under, isSmall, meanings } = useStepLayouts(
    page,
    words,
    card.firstRow,
  );
  const meaningClassName = isSmall ? "text-ui-sm" : "text-[0.9375rem] leading-5";
  const swipe = useSwipe({
    hand,
    step,
    steps: loaded.steps.length,
    reduced: () => motion.reduced(),
    onHold: buildUp.hold,
    onStep: buildUp.swipeTo,
  });
  const hasReplies = isLast && reply !== undefined;
  const takesReplies =
    hasReplies && playback.status === "failed" && (under[step] ?? 0) < errorSpace;
  const trail = useMemo(() => trailSteps(loaded, voice), [loaded, voice]);
  const isQuiet = playback.status !== "playing" && !ride.ballIsOut;

  useEffect(() => onStep?.(step), [onStep, step]);

  return (
    <div ref={page}>
      <ScreenFrame
        slot="build-up"
        headerClassName="relative px-3"
        header={
          <>
            <Link
              to="/topics/$id"
              params={{ id: topic.id }}
              resetScroll={false}
              onClick={(event) => {
                if (isPlainClick(event)) onBack?.();
              }}
              aria-label={`Back to ${topic.title}`}
              className={iconButtonClassName}
            >
              <Chevron direction="back" className="size-5.5" />
            </Link>
            <TrailBar
              steps={trail}
              step={step}
              isHeard={run.heard.has(step)}
              onStep={buildUp.backTo}
              isSettled={isSettled}
              isAway={isLast && save.message !== undefined}
              className={cn(
                "absolute left-1/2 -translate-x-1/2 transition-opacity duration-120 ease-settle",
                isLast && save.message !== undefined && "pointer-events-none opacity-0",
              )}
            />
            <div
              data-arrives={last}
              inert={!isLast}
              className="flex min-w-0 items-center"
              style={{ visibility: isLast ? undefined : "hidden" }}
            >
              <SaveMessage save={save} className="mr-0.5 min-w-0 text-right text-ui-sm" />
              <SaveButton save={save} />
              <PhraseMoreSheet
                card={card}
                audio={audio}
                playback={playback}
                voice={voice}
                onVoiceChange={voices.onVoiceChange}
              />
            </div>
          </>
        }
        footerClassName="bg-background pt-3.5 pb-[max(24px,env(safe-area-inset-bottom,0px))]"
        footer={
          <StepPlayer
            buttons={buildUp.buttons}
            names={names}
            home={run.player}
            ride={ride}
            onMain={buildUp.pressMain}
            onSide={buildUp.pressSide}
            slower={slower}
          />
        }
      >
        <div
          data-settled={isSettled}
          className={cn(
            "group/step relative flex flex-1 touch-pan-y flex-col overflow-x-clip px-6",
            hiddenForStep,
          )}
          {...swipe}
        >
          <div className="relative pt-4">
            {loaded.steps.map(({ meaning, lines }, index) => {
              const Title = index === step ? "h1" : "p";
              return (
                <div
                  key={index}
                  data-title={index}
                  aria-hidden={index !== step}
                  className={cn(
                    "flex flex-col gap-2",
                    index !== step && "absolute inset-x-0 top-4",
                  )}
                  style={{ visibility: index === step ? undefined : "hidden" }}
                >
                  <Title className="text-ui-xl font-medium text-balance">
                    {stepTitle(meaning)}
                  </Title>
                  {lines[voice].clip?.source === "preview" && (
                    <p className="text-ui-sm text-muted-foreground">Preview Audio</p>
                  )}
                </div>
              );
            })}
          </div>
          <div data-slot="step-area" className="relative flex flex-1 flex-col justify-center py-3">
            <div className="relative" style={{ top: lowered[step] }}>
              <StepLine
                words={words}
                layouts={layouts}
                tops={tops}
                root={page}
                run={run}
                ride={line.clip === undefined ? undefined : ride}
                frames={frames}
                hand={hand}
                onStill={buildUp.settle}
                meaningClassOf={() => meaningClassName}
              />
            </div>
            <ClipError
              playback={playback}
              className={cn(
                "pointer-events-none absolute inset-x-0 z-10",
                hasReplies ? (takesReplies ? "top-full" : "bottom-0") : "-bottom-5",
                takesReplies && "group-has-[a:focus-visible]/step:opacity-0",
              )}
            />
          </div>
          {reply !== undefined && (
            <div
              data-slot="step-replies"
              data-arrives={last}
              inert={!isLast}
              className={cn("-mx-3", !isLast && "pointer-events-none absolute inset-x-6 bottom-0")}
              style={{ visibility: isLast ? undefined : "hidden" }}
            >
              <Link
                to="/phrases/build/$id/replies"
                params={{ id: summary.id }}
                className={cn(
                  "flex min-h-13 items-center gap-3 rounded-3xl px-3 py-2 transition-[opacity,background-color] duration-120 ease-settle touch-control active:bg-muted",
                  (!isQuiet || takesReplies) &&
                    "pointer-events-none opacity-0 focus-visible:opacity-100",
                )}
              >
                <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3">
                  <span className="text-ui-sm text-muted-foreground">They may say</span>{" "}
                  <span className="min-w-0 text-ui-md">{asTitle(reply.meaning)}</span>
                </span>
                <Chevron direction="forward" className="size-4.5 shrink-0 text-muted-foreground" />
              </Link>
            </div>
          )}
          <TextRuler
            texts={meanings.texts}
            className={`${meaningClassName} font-medium`}
            onWidths={meanings.onWidths}
          />
        </div>
        <StepVoice
          text={`${spokenStep(words, step)} ${names.main}.`}
          step={step}
          isSilent={
            playback.status !== "playing" && run.waits === undefined && run.words === "still"
          }
          hasFailed={playback.status === "failed"}
          isHeard={run.heard.has(step)}
        />
      </ScreenFrame>
    </div>
  );
}

/** The height that the line about a failed clip needs under the words, in px. */
const errorSpace = 44;
