import type { SpokenLine, Voice } from "@streetthai/content";
import { useHydrated } from "@tanstack/react-router";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useSlower, type SlowerStore } from "../../audio/slower-store.ts";
import { useRepliesAhead } from "../../audio/use-clips-ahead.ts";
import { useHasFailed, useHeard } from "../../audio/use-heard.ts";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import type { Clock } from "../../billing/clock.ts";
import { Chevron } from "../../components/chevron.tsx";
import { hiddenForPlace } from "../../components/device-marks.tsx";
import { ClipError } from "../../components/clip-error.tsx";
import { PlayButton } from "../../components/play-button.tsx";
import { SaidAfterSound } from "../../components/said-after-sound.tsx";
import { asTitle } from "../../lib/as-title.ts";
import { useGlide } from "../../lib/glide.ts";
import { slowerRate } from "../../components/slower-toggle.tsx";
import { slowerThatPlays } from "../../components/slower-that-plays.ts";
import { cn } from "../../lib/utils.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { useBallRide } from "../../ride/use-ball-ride.ts";
import { StagePlayer, StageSlower } from "../../stage/stage-controls.tsx";
import { ignoreHeldKey, keepFocus, useStageKeys } from "../../stage/stage-keys.ts";
import type { StageMemory } from "../../stage/stage-memory.ts";
import { useStageWindow } from "../../stage/stage-window.ts";
import { StageWords } from "../../stage/stage-words.tsx";
import { DEFAULT_REPLY_VOICE } from "../phrases/phrase-voices.tsx";
import { useCardPlayback } from "../phrases/use-card-playback.ts";
import { useWordMeanings } from "../phrases/word-meanings.ts";
import { usePhraseCards } from "../phrases/use-phrase-cards.ts";
import type { FocusReturn } from "../../lib/focus-return.ts";
import { SkippedNote } from "../conversation/skipped-note.tsx";
import { finishName } from "../old-lines/names.ts";
import type { DayEnd } from "../met-days/met-days.ts";
import { HomeSave } from "../saved/save-button.tsx";
import { SavedProvider, useSavedHere, type Saving } from "../saved/use-saved.tsx";
import { FinishedNote } from "../topics/finished-note.tsx";
import { PhraseWarning } from "../phrases/phrase-warning.tsx";
import { TopicPicture } from "../topics/topic-picture.tsx";
import type { HomeContent } from "./home-content.ts";
import { HomeHeader } from "./home-header.tsx";
import { useHighPoliteNote } from "../learner/high-polite-note.ts";
import { HomeRow } from "./home-row.tsx";
import { firstSteps, type DayStep } from "./day-step.ts";
import { ChosenNote } from "./chosen-note.tsx";
import { KnownNote } from "./known-note.tsx";
import type { LearnWays } from "./learn-ways.ts";
import { PageLink } from "./page-link.tsx";
import { SceneMark } from "./scene-mark.tsx";
import { TopicFinishedNote } from "./topic-finished-note.tsx";
import { useNextOnHome, type HomeSource } from "./use-next-on-home.ts";

export interface HomeStageProps extends HomeSource, HomeContent {
  clock: Clock;
  audio: AudioPlayer;
  slower: SlowerStore;
  voice: Voice;
  /** Whether the Learner has never chosen a polite word, so that Home asks for it. */
  asksVoice?: boolean;
  onVoiceChange: (voice: Voice) => void;
  focusReturn: FocusReturn;
  /** Keeps whether the meanings show, the voice of the replies, and the phrase that the Learner leaves for its page. */
  memory: Pick<StageMemory, "homeMeanings" | "homeVisit" | "replyVoice">;
  /** Whether the Learner has just skipped the first conversation. */
  hasSkipped?: boolean;
  /** Whether the Learner has come to the end of the first conversation. */
  hasSaidLines?: boolean;
  motion?: RideMotion | undefined;
  /** What ends the day after the last phrase of its Scene: phrases from earlier days, or that it is done. `onOpen` shows it here. */
  endOfDay?: (DayEnd & { readonly onOpen: () => void }) | undefined;
  /** The program of today. Without it only the new phrases are known. */
  steps?: readonly DayStep[] | undefined;
  /** Lets the Learner save the phrase here, as on its page. */
  saving?: Saving | undefined;
  ways: LearnWays;
  /** Says that the Topic changed, right after the Learner chose another one. */
  chosen?: string | undefined;
  /** The offer to repeat more old phrases, while everything is finished and some are left. */
  more?: ReactNode;
  /** Hears whether a clip sounds here, or a press on Play still waits for its sound or has just failed. */
  onSound?: ((isSounding: boolean) => void) | undefined;
  /** Whether the program of today is still to come. It builds this page again, which then goes on with the same visit. */
  isBeforeProgram?: boolean;
}

/**
 * Home on a desktop: the next phrase of the Learner's Scene as large as the window allows, ready to play.
 * It is done once it was heard, or once the Learner goes on from it. Next phrase opens the one after it
 * and plays it, on into the next Scene and Topic. Previous phrase goes back through the phrases of this visit and
 * plays them, and the way on then leads through the same ones. The top line is the program of today, and it
 * says how many of the Scene are done. One that only stands here is not done yet. The polite word is the learner's
 * saved one, and Home asks for it only while there is none. Once the phrase was heard to its end, one answer to it stands over the player and waits to be
 * played. The bookmark beside the title saves the phrase, as on its page. The link there leads to the page of the phrase, with its Tip and replies, and Home
 * stands at the same phrase when the Learner comes back. The meaning of each word stands under it, and the
 * key W hides and shows them. Play and Slower stand on the left, and Next phrase keeps its place on the right margin, also while a sound error shows.
 */
export function HomeStage({
  content,
  places,
  hasPaidAccess,
  isWaiting,
  clock,
  first,
  audio,
  slower,
  voice,
  asksVoice = false,
  onVoiceChange,
  focusReturn,
  memory,
  hasSkipped = false,
  hasSaidLines = false,
  motion,
  endOfDay,
  steps,
  saving,
  isBeforeProgram = false,
  onSound,
  ways,
  chosen,
  more,
}: HomeStageProps) {
  const [from] = useState(memory.homeVisit);
  useEffect(() => {
    memory.homeVisit = undefined;
  }, [memory]);
  const {
    next,
    visit,
    isFinished,
    finishedTopic,
    following,
    previous,
    done,
    heardOut,
    keep,
    meet,
    hearOut,
    goOn,
    goBack,
  } = useNextOnHome({
    content,
    places,
    hasPaidAccess,
    isWaiting,
    from,
    keeper: isBeforeProgram ? memory : undefined,
  });
  const phrase = next?.phrase;
  const endsDay = endOfDay?.until === phrase?.id ? endOfDay : undefined;
  const [startId, setStartId] = useState<string | undefined>(undefined);
  /** The phrase that Next or Previous brought. */
  const [arrivedId, setArrivedId] = useState<string | undefined>(undefined);
  /** The phrase whose answer has just come, which a screen reader says once. */
  const [heardHere, setHeardHere] = useState<string | undefined>(from?.said);
  useEffect(() => {
    if (isBeforeProgram && memory.homeVisit !== undefined) {
      memory.homeVisit = { ...memory.homeVisit, said: heardHere };
    }
  });
  const isSlower = useSlower(slower);
  const window = useStageWindow();
  const nextKey = useRef<HTMLButtonElement>(null);
  const ids = [phrase?.id, following?.phrase.id, previous?.phrase.id].filter(
    (id) => id !== undefined,
  );
  const cards = usePhraseCards(content, ids, clock);
  const loaded = phrase && cards.cardOf(phrase.id);
  const card = loaded ?? (first?.id === phrase?.id ? first : undefined);
  const whyHigh = useHighPoliteNote(next?.isRepeat === true ? undefined : card);
  const line: SpokenLine = card?.lines[voice] ?? noLine;
  const url = line.clip?.url;
  const stage = useRef<HTMLDivElement>(null);
  const glide = useGlide(stage, '[data-slot="stage-syllable"]');
  const [showsMeanings, setShowsMeanings] = useState(memory.homeMeanings);
  const meanings = useWordMeanings(card?.lines[voice]);
  const hasMeanings = meanings !== undefined;
  const replyVoice = memory.replyVoice ?? DEFAULT_REPLY_VOICE;
  const answers = card?.replyVariants.filter(({ lines }) => lines[replyVoice].clip) ?? [];
  const playback = useClipPlayback({
    audio,
    url,
    autoPlay: url !== undefined && phrase?.id === startId,
    playbackRate: isSlower ? slowerRate : 1,
    onEnd() {
      if (heardOut === undefined) setHeardHere(phrase?.id);
      hearOut(answers.map(({ meaning }) => meaning));
    },
  });
  const answer =
    next?.isRepeat === true
      ? undefined
      : answers.find(({ meaning }) => meaning === heardOut?.answer);
  const answerPlayback = useClipPlayback({
    audio,
    url: answer?.lines[replyVoice].clip?.url,
    playbackRate: isSlower ? slowerRate : 1,
  });
  /** The phrase whose card was missing when the Learner pressed Play, until it plays. */
  const [askedId, setAskedId] = useState<string | undefined>(undefined);
  const isSounding =
    (askedId !== undefined && askedId === phrase?.id) ||
    playback.status !== "idle" ||
    answerPlayback.status !== "idle";
  useEffect(() => onSound?.(isSounding), [isSounding, onSound]);
  const ride = useBallRide({ playback, line, motion });
  useHeard(playback, meet);
  const hasFailed = useHasFailed(playback, url);
  useRepliesAhead(
    audio,
    card,
    { voice, replyVoice },
    following && cards.cardOf(following.phrase.id),
  );
  const openAndPlay = useCardPlayback({
    playback: {
      ...playback,
      toggle() {
        setAskedId(undefined);
        keep();
        playback.toggle();
      },
    },
    id: phrase?.id,
    isMissing: card === undefined,
    cards: {
      isWaiting: cards.isWaiting,
      retry() {
        setStartId(undefined);
        setAskedId(phrase?.id);
        cards.retry();
      },
    },
  });
  const player = isWaiting ? { ...openAndPlay, toggle() {} } : openAndPlay;
  const isSilent = card !== undefined && url === undefined;
  useStageKeys({
    " ": isSilent ? undefined : player.toggle,
    w: hasMeanings ? switchMeanings : undefined,
    W: hasMeanings ? switchMeanings : undefined,
    ArrowLeft: previous && openPrevious,
    ArrowRight: endsDay === undefined ? following && openNext : endDay,
  });
  const settled = useHydrated() && !isWaiting;

  function endDay() {
    if (isWaiting) return;
    meet();
    endsDay?.onOpen();
  }

  function switchMeanings() {
    glide();
    memory.homeMeanings = !showsMeanings;
    setShowsMeanings(!showsMeanings);
  }

  function openNext() {
    if (isWaiting) return;
    goOn(hasFailed);
    setHeardHere(undefined);
    setStartId(following?.phrase.id);
    setArrivedId(following?.phrase.id);
  }

  function openPrevious() {
    if (isWaiting) return;
    goBack();
    setHeardHere(undefined);
    setStartId(previous?.phrase.id);
    setArrivedId(previous?.phrase.id);
  }

  const arrived =
    next !== undefined && next.phrase.id === arrivedId
      ? `Phrase ${next.index + 1} of ${next.scene.phrases.length}: ${asTitle(next.phrase.meaning)}`
      : undefined;

  return (
    <main
      data-ride-scroller=""
      className="flex h-dvh flex-col overflow-y-auto bg-background px-10 pt-5 pb-9 text-foreground snug:px-14 grand:px-22"
    >
      <HomeHeader
        steps={steps ?? firstSteps(next, done)}
        chooseTopic={ways.chooseTopic}
        asksVoice={asksVoice}
        onVoiceChange={(picked) => {
          setStartId(undefined);
          onVoiceChange(picked);
        }}
      >
        {hasSkipped ? (
          <SkippedNote nextId={next?.phrase.id} />
        ) : (
          <KnownNote next={next} done={done} hasSaidLines={hasSaidLines} />
        )}
      </HomeHeader>
      {chosen !== undefined && visit.before.length === 0 && <ChosenNote text={chosen} />}
      {isFinished && (
        <div data-settled={settled} className={cn("shrink-0 pt-6", hiddenForPlace)}>
          <FinishedNote
            topics={content.topics}
            hasPaidAccess={hasPaidAccess}
            wayToTopics={{ from: "home", focusReturn }}
            title="h2"
            {...noteLook}
          />
          {more && <div className="flex pt-4">{more}</div>}
        </div>
      )}
      {finishedTopic !== undefined && (
        <div
          data-settled={settled}
          className={cn(
            "mt-5 flex w-fit max-w-full shrink-0 items-center gap-4 rounded-[1.25rem] bg-card py-4 pr-7 pl-4 text-card-foreground",
            hiddenForPlace,
          )}
        >
          <TopicPicture
            topic={finishedTopic.id}
            drawing="small"
            className="size-[56px] rounded-[16px]"
          />
          <TopicFinishedNote topic={finishedTopic} {...noteLook} className="min-w-0 shrink" />
        </div>
      )}
      {next !== undefined && (
        <>
          <div
            data-settled={settled}
            className={cn(
              "mb-5 flex shrink-0 items-center gap-4",
              isFinished ? "mt-[4vh]" : "mt-[3vh]",
              finishedTopic !== undefined && "mt-[4.5vh]",
              hiddenForPlace,
            )}
          >
            <TopicPicture
              topic={next.topic.id}
              drawing="small"
              className="size-[56px] rounded-[16px]"
            />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <p className="flex flex-wrap items-center gap-x-3.5 text-ui-sm grand:text-ui-md">
                {finishedTopic === undefined ? (
                  <>
                    <span className="text-muted-foreground">{next.topic.title}</span>
                    <span>{next.scene.title}</span>
                  </>
                ) : (
                  <span className="text-ui-lead font-medium">New Topic: {next.topic.title}</span>
                )}
                <SceneMark scene={next.scene} voice={voice} next={next.index} done={done} />
                <span className="text-muted-foreground tabular-nums">{`${next.index + 1} of ${next.scene.phrases.length}`}</span>
                {line.clip?.source === "preview" && (
                  <span className="ml-auto text-muted-foreground">AI voice</span>
                )}
              </p>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
                <h2 className="min-w-0 text-ui-title grand:text-ui-title-wide">
                  {asTitle(next.phrase.meaning)}
                </h2>
                {saving !== undefined && (
                  <SavedProvider
                    {...saving}
                    clock={clock}
                    items={content.phrases}
                    list={undefined}
                    phraseId={next.phrase.id}
                  >
                    <SaveHere />
                  </SavedProvider>
                )}
                {card !== undefined && (
                  <PageLink
                    card={card}
                    focusReturn={focusReturn}
                    onLeave={() => {
                      memory.homeVisit = visit;
                    }}
                  />
                )}
              </div>
              <PhraseWarning phrase={next.phrase} />
            </div>
          </div>
          <div
            data-settled={settled}
            ref={stage}
            className={cn(
              "flex w-full max-w-375 shrink-0 grow flex-col",
              showsMeanings && hasMeanings ? "pb-10" : "pb-3",
              hiddenForPlace,
            )}
          >
            {card !== undefined && (
              <StageWords
                key={card.id}
                syllables={line.syllables}
                thai={card.lines[voice].thai}
                largest={Math.min(
                  170,
                  Math.floor(window.height * (finishedTopic === undefined ? 0.17 : 0.14)),
                )}
                largestInTwoRows={window.height > 800 ? 60 : 46}
                look="home"
                meanings={showsMeanings ? meanings : undefined}
                ride={line.clip === undefined ? undefined : ride}
              />
            )}
          </div>
        </>
      )}
      {next?.isRepeat === true ? (
        <div className="h-7 shrink-0" />
      ) : (
        <div data-settled={settled} className={cn("shrink-0", hiddenForPlace)}>
          <HomeRow
            answer={answer}
            voice={replyVoice}
            playback={answerPlayback}
            note={whyHigh(card)}
            onLeave={() => {
              memory.homeVisit = visit;
            }}
          />
        </div>
      )}
      <p aria-live="polite" data-slot="said-answer" className="sr-only">
        {answer !== undefined && phrase?.id === heardHere && `They may say: ${answer.meaning}`}
      </p>
      {next !== undefined && (
        <div className="flex shrink-0 items-center justify-between gap-4">
          <StagePlayer
            isCalm
            play={
              <PlayButton
                playback={player}
                label={`Play: ${next.phrase.meaning}`}
                ride={ride}
                size="stage"
              />
            }
          >
            <StageSlower
              slower={isSlower}
              onSlowerChange={
                slowerThatPlays(slower, {
                  audio,
                  isSounding: playback.status === "playing" || answerPlayback.status === "playing",
                  play: player.toggle,
                }).set
              }
            />
            <ClipError
              playback={answerPlayback.status === "failed" ? answerPlayback : openAndPlay}
              className="max-w-60 text-left"
            />
          </StagePlayer>
          <div className="flex shrink-0 gap-2">
            {previous !== undefined && (
              <PreviousKey
                onPress={openPrevious}
                onLeave={() => nextKey.current?.focus({ preventScroll: true })}
              />
            )}
            <button
              ref={nextKey}
              type="button"
              data-practice=""
              aria-keyshortcuts="ArrowRight"
              onKeyDown={ignoreHeldKey}
              onMouseDown={keepFocus}
              onClick={endsDay === undefined ? openNext : endDay}
              className={cn(wayClassName, "bg-card pr-4 pl-5 text-card-foreground")}
            >
              {endsDay === undefined ? "Next phrase" : finishName}
              <Chevron direction="forward" className="size-4.5" />
            </button>
          </div>
        </div>
      )}
      {ways.practice}
      <SaidAfterSound
        text={arrived}
        hasSound={card === undefined ? cards.isWaiting : !isSilent}
        isSounding={playback.status === "playing"}
      />
    </main>
  );
}

function SaveHere() {
  return <HomeSave save={useSavedHere().save} />;
}

const noteLook = {
  titleClassName: "text-ui-xl font-normal grand:text-ui-xl-wide grand:font-normal",
  textClassName: "pt-1 text-ui-lead",
};
const wayClassName =
  "flex h-13 shrink-0 items-center gap-2 rounded-full text-ui-md font-medium transition-[scale,background-color] duration-120 ease-settle hover:bg-muted active:scale-96 motion-reduce:active:scale-100";
const noLine: SpokenLine = { syllables: [] };

interface PreviousKeyProps {
  onPress: () => void;
  /** Takes the focus when the button goes away with it. */
  onLeave: () => void;
}

/** The way back, quieter than Next phrase beside it. */
function PreviousKey({ onPress, onLeave }: PreviousKeyProps) {
  const button = useRef<HTMLButtonElement>(null);
  const leave = useRef(onLeave);
  useLayoutEffect(() => {
    leave.current = onLeave;
  });
  useLayoutEffect(() => {
    const key = button.current;
    return () => {
      if (key !== null && document.activeElement === key) leave.current();
    };
  }, []);
  return (
    <button
      ref={button}
      type="button"
      data-practice=""
      aria-label="Previous phrase"
      aria-keyshortcuts="ArrowLeft"
      onKeyDown={ignoreHeldKey}
      onMouseDown={keepFocus}
      onClick={onPress}
      title="Previous phrase"
      className={cn(wayClassName, "w-13 justify-center text-foreground")}
    >
      <Chevron direction="back" className="size-4.5" />
    </button>
  );
}
