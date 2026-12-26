import type { ContentCatalog, PhraseSummary, SpokenLine, Voice } from "@streetthai/content";
import { useLayoutEffect, useRef, useState } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useSlower, type SlowerStore } from "../../audio/slower-store.ts";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import { useHeard } from "../../audio/use-heard.ts";
import type { Clock } from "../../billing/clock.ts";
import { Chevron } from "../../components/chevron.tsx";
import { ClipError, PlayButton } from "../../components/play-button.tsx";
import { slowerRate } from "../../components/slower-toggle.tsx";
import { asTitle } from "../../lib/as-title.ts";
import { useGlide } from "../../lib/glide.ts";
import { cn } from "../../lib/utils.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { useBallRide } from "../../ride/use-ball-ride.ts";
import { StagePlayer, StageSlower } from "../../stage/stage-controls.tsx";
import { ignoreHeldKey, keepFocus, useStageKeys } from "../../stage/stage-keys.ts";
import type { StageMemory } from "../../stage/stage-memory.ts";
import { useStageWindow } from "../../stage/stage-window.ts";
import { StageWords } from "../../stage/stage-words.tsx";
import { HomeHeader } from "../home/home-header.tsx";
import { useCardPlayback } from "../phrases/use-card-playback.ts";
import { usePhraseCards } from "../phrases/use-phrase-cards.ts";
import { useWordMeanings } from "../phrases/word-meanings.ts";
import { WordSwitch, useWordSwitch } from "../phrases/word-switch.tsx";
import { TrailBar } from "../steps/trail-bar.tsx";
import { TopicPicture } from "../topics/topic-picture.tsx";
import {
  MissedKey,
  WhatToDo,
  earlierTitle,
  hiddenWordsClassName,
  placeText,
  useTrail,
} from "./old-phrase-parts.tsx";
import type { OldPhrases } from "./use-old-phrases.ts";

export interface OldPhraseStageProps {
  old: OldPhrases;
  content: ContentCatalog;
  clock: Pick<Clock, "sleep">;
  audio: AudioPlayer;
  slower: SlowerStore;
  voice: Voice;
  onVoiceChange: (voice: Voice) => void;
  memory: Pick<StageMemory, "wordByWord">;
  /** What comes after them, such as “New phrases”. */
  after: string;
  /** Goes there. */
  onEnd: () => void;
  motion?: RideMotion | undefined;
}

/**
 * Home on a desktop while phrases from earlier days are left for today: each stands where the next phrase will,
 * with its words hidden until Play. The row of strokes over it is the phrases of today. After the last one,
 * the same button leads to the new phrases.
 */
export function OldPhraseStage(props: OldPhraseStageProps) {
  const { old, voice, onVoiceChange } = props;
  const phrase = old.at === undefined ? undefined : old.phrases[old.at];
  const goesOn = useRef(false);
  return (
    <main
      data-slot="old-phrase-stage"
      data-ride-scroller=""
      className="flex h-dvh flex-col overflow-y-auto bg-background px-10 pt-5 pb-9 text-foreground snug:px-14 grand:px-22"
    >
      <HomeHeader voice={voice} onVoiceChange={onVoiceChange} />
      {phrase !== undefined && (
        <OpenPhrase key={phrase.id} {...props} phrase={phrase} goesOn={goesOn} />
      )}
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
  memory,
  after,
  onEnd,
  motion,
  phrase,
  goesOn,
}: OpenPhraseProps) {
  const { phrases, at = 0, isLast } = old;
  const [isHeard, setHeard] = useState(false);
  const isSlower = useSlower(slower);
  const window = useStageWindow();
  const next = useRef<HTMLButtonElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const cards = usePhraseCards(
    content,
    phrases.map(({ id }) => id),
    clock,
  );
  const card = cards.cardOf(phrase.id);
  const line: SpokenLine = card?.lines[voice] ?? noLine;
  const words = useWordSwitch(memory, useGlide(stage, '[data-slot="stage-syllable"]'));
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
  const switchWords = isHeard && meanings !== undefined ? words.onSwitch : undefined;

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

  useStageKeys({ " ": playback.toggle, w: switchWords, W: switchWords, ArrowRight: goOn });

  return (
    <>
      <div className="mt-[7.5vh] mb-5 flex shrink-0 items-center gap-4">
        {topic !== undefined && (
          <TopicPicture topic={topic.id} drawing="small" className="size-[56px] rounded-[16px]" />
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-x-3.5 text-ui-sm grand:text-ui-md">
            <span>{earlierTitle}</span>
            <TrailBar
              label={`${earlierTitle}, ${at + 1} of ${phrases.length}`}
              steps={steps}
              size={stageTrail}
              step={at}
              isHeard={isHeard}
              className="relative -my-3 shrink-0"
            />
            {line.clip?.source === "preview" && (
              <span className="ml-auto text-muted-foreground">AI voice</span>
            )}
          </div>
          <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
            <h2 className="min-w-0 text-ui-title grand:text-ui-title-wide">{phrase.meaning}</h2>
            <WhatToDo isHeard={isHeard} className="text-ui-lead" />
          </div>
        </div>
      </div>
      <div
        ref={stage}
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
            meanings={words.isOn ? meanings : undefined}
            ride={line.clip === undefined ? undefined : ride}
          />
        )}
      </div>
      <div className="flex shrink-0 items-center justify-between gap-4 pt-7">
        <StagePlayer
          play={
            <PlayButton
              playback={playback}
              label={`Play: ${asTitle(phrase.meaning)}`}
              ride={ride}
              size="stage"
            />
          }
        >
          <StageSlower slower={isSlower} onSlowerChange={slower.set} />
          {isHeard && meanings !== undefined && <WordSwitch {...words} />}
          <MissedKey isHeard={isHeard} onMiss={old.miss} className="min-h-13" />
          <ClipError playback={playback} className="max-w-60 text-left" />
        </StagePlayer>
        <div className="flex shrink-0 gap-2">
          {!isLast && (
            <button
              type="button"
              data-practice=""
              onMouseDown={keepFocus}
              onClick={onEnd}
              className={cn(wayClassName, "px-5")}
            >
              {after}
            </button>
          )}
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
const wayClassName =
  "flex h-13 shrink-0 items-center gap-2 rounded-full text-ui-md font-medium transition-[scale,background-color] duration-120 ease-settle hover:bg-muted active:scale-96 motion-reduce:active:scale-100";
