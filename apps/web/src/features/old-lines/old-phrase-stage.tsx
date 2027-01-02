import type { ContentCatalog, PhraseSummary, SpokenLine, Voice } from "@streetthai/content";
import { useLayoutEffect, useRef, useState } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useSlower, type SlowerStore } from "../../audio/slower-store.ts";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import { useHeard } from "../../audio/use-heard.ts";
import type { Clock } from "../../billing/clock.ts";
import { Chevron } from "../../components/chevron.tsx";
import { ClipError } from "../../components/clip-error.tsx";
import { PlayButton } from "../../components/play-button.tsx";
import { slowerRate } from "../../components/slower-toggle.tsx";
import { slowerThatPlays } from "../../components/slower-that-plays.ts";
import { asTitle } from "../../lib/as-title.ts";
import { cn } from "../../lib/utils.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { useBallRide } from "../../ride/use-ball-ride.ts";
import { StagePlayer, StageSlower } from "../../stage/stage-controls.tsx";
import { ignoreHeldKey, keepFocus, useStageKeys } from "../../stage/stage-keys.ts";
import { useStageWindow } from "../../stage/stage-window.ts";
import { StageWords } from "../../stage/stage-words.tsx";
import { useHighPoliteNote } from "../learner/high-polite-note.ts";
import type { DayStep } from "../home/day-step.ts";
import type { LearnWays } from "../home/learn-ways.ts";
import { ChosenNote } from "../home/chosen-note.tsx";
import { HomeHeader } from "../home/home-header.tsx";
import { useCardPlayback } from "../phrases/use-card-playback.ts";
import { PhraseWarning } from "../phrases/phrase-warning.tsx";
import { usePhraseCards } from "../phrases/use-phrase-cards.ts";
import { useWordMeanings } from "../phrases/word-meanings.ts";
import { HomeSave } from "../saved/save-button.tsx";
import { SavedProvider, useSavedHere, type Saving } from "../saved/use-saved.tsx";
import { TrailBar } from "../steps/trail-bar.tsx";
import { TopicPicture } from "../topics/topic-picture.tsx";
import { earlierTitle, newPhrasesName, skipName } from "./names.ts";
import {
  MissedKey,
  WhatToDo,
  hiddenWordsClassName,
  isLongTrail,
  placeText,
  useTrail,
} from "./old-phrase-parts.tsx";
import type { OldPhrases } from "./use-old-phrases.ts";
import { openerIn } from "../../lib/focus-return.ts";
import { LettersHelp } from "../sounds/letters-help.tsx";

export interface OldPhraseStageProps {
  old: OldPhrases;
  content: ContentCatalog;
  clock: Clock;
  audio: AudioPlayer;
  slower: SlowerStore;
  voice: Voice;
  /** Whether the Learner has never chosen a polite word, so that Home asks for it. */
  asksVoice: boolean;
  onVoiceChange: (voice: Voice) => void;
  /** Lets the Learner save the phrase here, as on its page. */
  saving: Saving;
  /** The program of today. */
  steps: readonly DayStep[];
  ways: LearnWays;
  /** What Learn says right after the Learner has chosen another Topic. */
  chosen: string | undefined;
  /** What comes after them, such as “New phrases”. */
  after: string;
  /** Goes there. */
  onEnd: () => void;
  motion?: RideMotion | undefined;
}

/**
 * Home on a desktop while phrases from earlier days are left for today: each stands where the next phrase will,
 * with its words and their meanings hidden until Play. The row of strokes over it is the phrases of today, and
 * the way beside it leaves them. After the last one, Next leads to the new phrases.
 */
export function OldPhraseStage(props: OldPhraseStageProps) {
  const { old, content, clock, saving, steps, ways, chosen, asksVoice, onVoiceChange } = props;
  const phrase = old.at === undefined ? undefined : old.phrases[old.at];
  const goesOn = useRef(false);
  return (
    <main
      data-slot="old-phrase-stage"
      data-ride-scroller=""
      className="flex h-dvh flex-col overflow-y-auto bg-background px-10 pt-5 pb-9 text-foreground snug:px-14 grand:px-22"
    >
      <HomeHeader
        steps={steps}
        chooseTopic={ways.chooseTopic}
        asksVoice={asksVoice}
        onVoiceChange={onVoiceChange}
      />
      {chosen !== undefined && <ChosenNote text={chosen} />}
      {phrase !== undefined && (
        <SavedProvider
          {...saving}
          clock={clock}
          items={content.phrases}
          list={undefined}
          phraseId={phrase.id}
        >
          <OpenPhrase key={phrase.id} {...props} phrase={phrase} goesOn={goesOn} />
        </SavedProvider>
      )}
      {ways.practice}
      <p aria-live="polite" className="sr-only">
        {placeText(old)}
      </p>
    </main>
  );
}

interface OpenPhraseProps extends OldPhraseStageProps {
  phrase: PhraseSummary;
  /** Whether Next has just opened another phrase, whose Next then has the focus. */
  goesOn: { current: boolean };
}

function OpenPhrase({
  old,
  content,
  clock,
  audio,
  slower,
  voice,
  after,
  onEnd,
  motion,
  phrase,
  goesOn,
}: OpenPhraseProps) {
  const { phrases, at = 0, isLast, comesTomorrow } = old;
  const [isHeard, setHeard] = useState(false);
  const isSlower = useSlower(slower);
  const window = useStageWindow();
  const next = useRef<HTMLButtonElement>(null);
  const { save } = useSavedHere();
  const cards = usePhraseCards(
    content,
    phrases.map(({ id }) => id),
    clock,
  );
  const card = cards.cardOf(phrase.id);
  const whyHigh = useHighPoliteNote(isHeard ? card : undefined);
  const line: SpokenLine = card?.lines[voice] ?? noLine;
  const meanings = useWordMeanings(card?.lines[voice]);
  const clip = useClipPlayback({
    audio,
    url: line.clip?.url,
    playbackRate: isSlower ? slowerRate : 1,
  });
  const ride = useBallRide({ playback: clip, line, motion });
  useHeard(clip, old.hear);
  const playback = useCardPlayback({
    playback: clip,
    id: phrase.id,
    isMissing: card === undefined,
    cards,
  });
  if (playback.status === "playing" && !isHeard) setHeard(true);
  const steps = useTrail(phrases, voice);
  const topic = content.topics.find(({ scenes }) =>
    scenes.some((scene) => scene.phrases.some(({ id }) => id === phrase.id)),
  );

  useLayoutEffect(() => {
    if (goesOn.current) next.current?.focus({ preventScroll: true });
    goesOn.current = false;
  }, [goesOn]);

  function goOn() {
    if (isLast) {
      onEnd();
      return;
    }
    goesOn.current = document.activeElement === next.current;
    old.goOn();
  }

  useStageKeys({ " ": playback.toggle, ArrowRight: goOn });

  return (
    <>
      <div className="mt-[3vh] mb-5 flex shrink-0 items-center gap-4">
        {topic !== undefined && (
          <TopicPicture topic={topic.id} drawing="small" className="size-[56px] rounded-[16px]" />
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-x-3.5 text-ui-sm grand:text-ui-md">
            <span>{earlierTitle}</span>
            <TrailBar
              label={`${earlierTitle}, ${at + 1} of ${phrases.length}`}
              steps={steps}
              size={isLongTrail(phrases) ? longStageTrail : stageTrail}
              step={at}
              isHeard={isHeard}
              className="relative -my-3 shrink-0"
            />
            <span aria-hidden="true">{`${at + 1} of ${phrases.length}`}</span>
            {!isLast && (
              <button
                type="button"
                data-practice=""
                onMouseDown={keepFocus}
                onClick={onEnd}
                className="-my-3 flex min-h-11 items-center gap-1 rounded-full px-2.5 font-medium underline-offset-4 hover:underline"
              >
                {after === newPhrasesName ? skipName : after}
                <Chevron direction="forward" className="size-4" />
              </button>
            )}
            {line.clip?.source === "preview" && (
              <span className="ml-auto text-muted-foreground">AI voice</span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <h2 className="min-w-0 text-ui-title grand:text-ui-title-wide">
              {asTitle(phrase.meaning)}
            </h2>
            <HomeSave save={save} />
            <WhatToDo isHeard={isHeard} note={whyHigh(card)} className="pt-1 text-ui-lead" />
          </div>
          <PhraseWarning phrase={phrase} />
        </div>
      </div>
      <div
        className={cn(
          "flex w-full max-w-375 shrink-0 grow flex-col pb-5",
          !isHeard && hiddenWordsClassName,
        )}
      >
        {card !== undefined && (
          <StageWords
            syllables={line.syllables}
            thai={card.lines[voice].thai}
            largest={Math.min(170, Math.floor(window.height * 0.17))}
            largestInTwoRows={window.height > 800 ? 60 : 46}
            look="home"
            meanings={meanings}
            ride={line.clip === undefined ? undefined : ride}
          />
        )}
      </div>
      <div className="mb-3 flex shrink-0 items-center gap-x-4 *:shrink-0">
        {isHeard ? (
          <>
            <MissedKey
              isHeard
              comesTomorrow={comesTomorrow}
              onMiss={old.miss}
              className="text-left text-ui-lead"
            />
            <LettersHelp
              name={openerIn("home", "letters")}
              syllables={line.syllables}
              onOpen={old.keep}
            />
          </>
        ) : (
          <p className="flex min-h-11 items-center text-ui-md text-muted-foreground">
            Each line shows how your voice moves. Each colour is one of the five tones.
          </p>
        )}
      </div>
      <div className="flex shrink-0 items-center justify-between gap-4">
        <StagePlayer
          isCalm
          play={
            <PlayButton
              playback={playback}
              label={`Play: ${asTitle(phrase.meaning)}`}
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
                isSounding: playback.status === "playing",
                play: playback.toggle,
              }).set
            }
          />
          <ClipError playback={playback} className="max-w-60 text-left" />
        </StagePlayer>
        <div className="flex shrink-0 gap-2">
          <button
            ref={next}
            type="button"
            data-practice=""
            aria-keyshortcuts="ArrowRight"
            onKeyDown={ignoreHeldKey}
            onMouseDown={keepFocus}
            onClick={goOn}
            className={cn(
              wayClassName,
              "pr-4 pl-5",
              isLast && isHeard
                ? "bg-primary text-primary-foreground hover:bg-primary"
                : "bg-card text-card-foreground",
            )}
          >
            {isLast ? after : "Next phrase"}
            <Chevron direction="forward" className="size-4.5" />
          </button>
        </div>
      </div>
    </>
  );
}

const noLine: SpokenLine = { syllables: [] };
const stageTrail = { stroke: 30, gap: 8, high: 12 };
const longStageTrail = { stroke: 16, gap: 6, high: 10 };
const wayClassName =
  "flex h-13 shrink-0 items-center gap-2 rounded-full text-ui-md font-medium transition-[scale,background-color] duration-120 ease-settle hover:bg-muted active:scale-96 motion-reduce:active:scale-100";
