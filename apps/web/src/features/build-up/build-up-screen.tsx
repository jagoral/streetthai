import type { LoadedBuildUp, TopicSummary } from "@streetthai/content";
import { Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import type { SlowerStore } from "../../audio/slower-store.ts";
import { soundStarts as appSoundStarts, type SoundStart } from "../../audio/sound-start.ts";
import { iconButtonClassName } from "../../components/action-class.ts";
import { Chevron } from "../../components/chevron.tsx";
import { ClipError } from "../../components/play-button.tsx";
import { SaidAfterSound } from "../../components/said-after-sound.tsx";
import { ScreenFrame } from "../../components/screen-frame.tsx";
import { TextRuler } from "../../components/text-ruler.tsx";
import { slowerThatPlays } from "../../components/slower-that-plays.ts";
import { asTitle } from "../../lib/as-title.ts";
import { useWayBack, type WayBack } from "../../lib/came-from.tsx";
import { cn } from "../../lib/utils.ts";
import { browserMotion, type RideMotion } from "../../ride/ride-motion.ts";
import { isPlainClick } from "../../stage/list-stage.tsx";
import { CardBody } from "../phrases/card-body.tsx";
import { useLargeLine } from "../phrases/use-large-line.ts";
import { PhraseMoreSheet } from "../phrases/phrase-more-sheet.tsx";
import type { StageMemory } from "../../stage/stage-memory.ts";
import type { PhraseVoices } from "../phrases/phrase-voices.tsx";
import { saidLine } from "../phrases/stage-cards.tsx";
import { SaveButton, SaveMessage } from "../saved/save-button.tsx";
import type { PhraseSave } from "../saved/use-saved.tsx";
import { SentenceEnds } from "./sentence-ends.tsx";
import { nextAct } from "../steps/step-buttons.ts";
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
  /** The English of the phrase that Next on the last step opens, or `undefined` when it is Done. */
  following: string | undefined;
  /** Whether its phrase opened it. Back then leads there, and not to the Topic. */
  isFromPhrase?: boolean;
  audio: AudioPlayer;
  slower: SlowerStore;
  voices: PhraseVoices;
  save: PhraseSave;
  motion?: RideMotion | undefined;
  soundStarts?: SoundStart;
  /** Keeps whether Hear each word is open. */
  memory?: StageMemory | undefined;
  /** The step to open, and whether it was heard before. */
  opensAt?: OpenStep;
  /** Whether it opens with the first reply to the finished sentence large, as the address of the replies asks. */
  opensWithReply?: boolean;
  /** Hears every step that is shown. */
  onStep?: (step: number) => void;
  /** Hears Next on the last step. */
  onDone: () => void;
  /** Whether the app knows which step the address asks for. The page from the server does not. */
  isSettled?: boolean;
  onBack?: () => void;
}

/**
 * A Build-up on a phone: one verb becomes a whole sentence, a word or two at a time. Next brings the new
 * word and plays the step. Before the sound was heard Next goes on in silence, as a swipe does. The strokes
 * at the top lead back. The last step is the Phrase Card of the sentence, with Save, More and the replies. A tap on a reply makes it
 * large in the place of the sentence, and the way on stays the same.
 */
export function BuildUpScreen({
  buildUp: loaded,
  topic,
  following,
  isFromPhrase = false,
  audio,
  slower,
  voices,
  save,
  motion = browserMotion,
  soundStarts = appSoundStarts,
  memory,
  opensAt = fromTheStart,
  opensWithReply = false,
  onStep,
  onDone,
  isSettled = true,
  onBack,
}: BuildUpScreenProps) {
  const { card } = loaded;
  const { voice } = voices;
  const back = useWayBack(isFromPhrase ? wayToPhrase(card) : wayToTopic(topic));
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
  const large = useLargeLine({
    card,
    voices,
    audio,
    slower,
    motion,
    opensWithReply,
    playsRepliesOnly: true,
  });
  const { reply } = large;
  const isReply = isLast && reply !== undefined;
  const said = isReply ? card.replyVariants[reply] : undefined;
  const hand = useRef<SwipeHand>(null);
  const page = useRef<HTMLDivElement>(null);
  const { layouts, tops, lowered, isSmall, meanings } = useStepLayouts(page, words, card.firstRow);
  const meaningClassName = isSmall ? "text-ui-sm" : "text-[0.9375rem] leading-5";
  const swipe = useSwipe({
    hand,
    step,
    steps: loaded.steps.length,
    reduced: () => motion.reduced(),
    onHold: buildUp.hold,
    onStep: buildUp.swipeTo,
  });
  const trail = useMemo(() => trailSteps(loaded, voice), [loaded, voice]);
  const buttons = isReply
    ? ({ main: large.playback.status === "playing" ? "stop" : "play", isReady: true } as const)
    : buildUp.buttons;
  const isEnd = isLast && following === undefined;
  const onward = isLast ? "Next phrase" : "Next";
  const names = buttonNames(buttons, !isLast ? "step" : isEnd ? "topic" : "phrase");
  const choose = (next: number | undefined, at: number) => {
    if (next === undefined) {
      large.close();
      buildUp.play();
      return;
    }
    if (!isReply) buildUp.stop();
    large.choose(next, at);
  };

  useEffect(() => onStep?.(step), [onStep, step]);

  return (
    <div ref={page}>
      <ScreenFrame
        slot="build-up"
        headerClassName="relative px-3"
        header={
          <>
            <Link
              {...back.link}
              onClick={(event) => {
                if (isPlainClick(event)) onBack?.();
              }}
              aria-label={`Back to ${back.name}`}
              className={iconButtonClassName}
            >
              <Chevron direction="back" className="size-5.5" />
            </Link>
            <TrailBar
              steps={trail}
              step={step}
              isHeard={isLast || run.heard.has(step)}
              onStep={(earlier) => {
                large.close();
                buildUp.backTo(earlier);
              }}
              isSettled={isSettled}
              isAway={isLast && save.message !== undefined}
              className={cn(
                "absolute left-1/2 -translate-x-1/2 max-[359px]:left-[calc(50%-10px)] max-[279px]:hidden transition-opacity duration-120 ease-settle",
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
              <SaveButton save={save} isAway={isReply} />
              <PhraseMoreSheet
                card={card}
                audio={audio}
                memory={memory}
                playback={playback}
                voice={voice}
                onVoiceChange={voices.onVoiceChange}
                {...(card.replyVariants.length > 0 && {
                  reply: { voice: voices.replyVoice, onVoiceChange: voices.onReplyVoiceChange },
                  explained: {
                    line: isReply ? large.line : card.lines[voice],
                    who: isReply ? "They may say" : "You say",
                    meaning: asTitle((said ?? card).meaning),
                  },
                })}
              />
            </div>
          </>
        }
        footerClassName="bg-background pt-3.5 pb-[max(34px,env(safe-area-inset-bottom,0px))]"
        footer={
          <>
            {isLast && (
              <ClipError playback={isReply ? large.playback : playback} className="pb-3" />
            )}
            <StepPlayer
              buttons={buttons}
              names={names}
              isEnd={isEnd}
              ride={isReply ? large.ride : ride}
              onMain={isReply ? large.playback.toggle : buildUp.pressMain}
              onNext={isReply ? onDone : buildUp.pressNext}
              slower={slowerThatPlays(slower, {
                audio,
                isSounding: buttons.main === "stop",
                play: isReply ? large.playback.toggle : buildUp.pressMain,
              })}
              onward={onward}
            />
          </>
        }
      >
        <div
          data-settled={isSettled}
          className={cn("relative flex flex-1 touch-pan-y flex-col overflow-x-clip", hiddenForStep)}
          {...(isReply ? {} : swipe)}
        >
          <CardBody
            card={card}
            voices={voices}
            showsMeanings
            reply={isReply ? reply : undefined}
            isSaved={save.isSaved}
            isPlaying={large.playback.status === "playing"}
            ride={large.ride}
            onChoose={choose}
            foot={
              playback.status !== "failed" && (
                <SentenceEnds buildUp={loaded.summary.id} following={following} />
              )
            }
            steps={{
              last,
              isLast,
              content: (
                <>
                  <div className="relative pt-3">
                    {loaded.steps.map(({ meaning, lines }, index) => {
                      const Title = index === step ? "h1" : "p";
                      return (
                        <div
                          key={index}
                          data-title={index}
                          aria-hidden={index !== step}
                          className={cn(
                            "flex flex-col gap-1",
                            index !== step && "absolute inset-x-0 top-3",
                          )}
                          style={{ visibility: index === step ? undefined : "hidden" }}
                        >
                          <p className="flex flex-wrap items-baseline gap-x-3.5 text-ui-sm text-muted-foreground">
                            {index === last && (
                              <span className="text-ui-md font-medium text-foreground">
                                You say{" "}
                              </span>
                            )}
                            {lines[voice].clip?.source === "preview" && <span>AI voice</span>}
                          </p>
                          <Title
                            tabIndex={-1}
                            className="text-ui-xl text-balance outline-none short:text-ui-lg"
                          >
                            {stepTitle(meaning)}
                          </Title>
                        </div>
                      );
                    })}
                  </div>
                  <div
                    data-slot="step-area"
                    className="relative flex flex-1 flex-col justify-center py-3 short:py-1"
                  >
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
                    {!isLast && (
                      <ClipError
                        playback={playback}
                        className="pointer-events-none absolute inset-x-0 -bottom-5 z-10"
                      />
                    )}
                  </div>
                </>
              ),
            }}
          />
          <TextRuler
            texts={meanings.texts}
            className={`${meaningClassName} font-medium`}
            onWidths={meanings.onWidths}
          />
        </div>
        <SaidAfterSound
          text={said && saidLine({ who: "They may say", meaning: said.meaning })}
          hasSound={large.line.clip !== undefined}
          isSounding={large.playback.status === "playing"}
        />
        <StepVoice
          text={`${spokenStep(words, step)} ${nextAct(buttons, names)}.`}
          step={step}
          isSilent={
            !isReply &&
            playback.status !== "playing" &&
            run.waits === undefined &&
            run.words === "still"
          }
          hasFailed={playback.status === "failed"}
          isHeard={run.heard.has(step)}
        />
      </ScreenFrame>
    </div>
  );
}

function wayToPhrase({ id, meaning }: LoadedBuildUp["card"]): WayBack {
  return { name: asTitle(meaning), link: { to: "/phrases/$id", params: { id } } };
}

function wayToTopic({ id, title }: BuildUpScreenProps["topic"]): WayBack {
  return { name: title, link: { to: "/topics/$id", params: { id }, resetScroll: false } };
}
