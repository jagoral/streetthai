import { politeWords, type SpokenLine, type Syllable, type Voice } from "@streetthai/content";
import { Link, useHydrated } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useSlower, type SlowerStore } from "../../audio/slower-store.ts";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import type { Clock } from "../../billing/clock.ts";
import { Chevron } from "../../components/chevron.tsx";
import { hiddenForPlace } from "../../components/device-marks.tsx";
import { ClipError, PlayButton } from "../../components/play-button.tsx";
import { slowerRate } from "../../components/slower-toggle.tsx";
import { cn } from "../../lib/utils.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { useBallRide } from "../../ride/use-ball-ride.ts";
import {
  StageChoice,
  StagePlayer,
  StageSlower,
  politeOptions,
} from "../../stage/stage-controls.tsx";
import { keepFocus, useStageKeys } from "../../stage/stage-keys.ts";
import { useStageWindow } from "../../stage/stage-window.ts";
import { StageWords } from "../../stage/stage-words.tsx";
import { TuneStrokes } from "../../stage/tune-strokes.tsx";
import { useCardPlayback } from "../phrases/use-card-playback.ts";
import { usePhraseCards } from "../phrases/use-phrase-cards.ts";
import { openerIn } from "../../lib/focus-return.ts";
import { SoundsLink, soundsTitle } from "../sounds/sounds-link.tsx";
import { TopicPicture } from "../topics/topic-picture.tsx";
import type { HomeContent } from "./home-content.ts";
import { SceneMark } from "./scene-mark.tsx";
import { useNextOnHome, type HomeSource } from "./use-next-on-home.ts";

export interface HomeStageProps extends HomeSource, HomeContent {
  clock: Pick<Clock, "sleep">;
  audio: AudioPlayer;
  slower: SlowerStore;
  voice: Voice;
  onVoiceChange: (voice: Voice) => void;
  motion?: RideMotion | undefined;
}

/**
 * Home on a desktop: the next phrase of the Learner's Scene as large as the window allows, ready to play.
 * It counts as opened once it plays. Next phrase opens the one after it and plays it, on into the next
 * Scene and Topic. The polite word is the learner's saved one. Beside the player stand the two other ways
 * in: food and prices.
 */
export function HomeStage({
  content,
  places,
  hasPaidAccess,
  isWaiting,
  clock,
  first,
  dish,
  price,
  audio,
  slower,
  voice,
  onVoiceChange,
  motion,
}: HomeStageProps) {
  const { next, following, open, goOn } = useNextOnHome({
    content,
    places,
    hasPaidAccess,
    isWaiting,
  });
  const phrase = next?.phrase;
  const [startId, setStartId] = useState<string | undefined>(undefined);
  const isSlower = useSlower(slower);
  const window = useStageWindow();
  const ids = [phrase?.id, following?.phrase.id].filter((id) => id !== undefined);
  const cards = usePhraseCards(content, ids, clock);
  const loaded = phrase && cards.cardOf(phrase.id);
  const card = loaded ?? (first?.id === phrase?.id ? first : undefined);
  const line: SpokenLine = card?.lines[voice] ?? noLine;
  const url = line.clip?.url;
  const playback = useClipPlayback({
    audio,
    url,
    autoPlay: url !== undefined && phrase?.id === startId,
    playbackRate: isSlower ? slowerRate : 1,
  });
  const ride = useBallRide({ playback, line, motion });
  const openAndPlay = useCardPlayback({
    playback: {
      ...playback,
      toggle() {
        open();
        playback.toggle();
      },
    },
    id: phrase?.id,
    isMissing: card === undefined,
    cards: {
      isWaiting: cards.isWaiting,
      retry() {
        setStartId(undefined);
        cards.retry();
      },
    },
  });
  const player = isWaiting ? { ...openAndPlay, toggle() {} } : openAndPlay;
  const isSilent = card !== undefined && url === undefined;
  useStageKeys({ " ": isSilent ? undefined : player.toggle });
  const settled = useHydrated() && !isWaiting;

  function openNext() {
    if (isWaiting) return;
    goOn();
    setStartId(following?.phrase.id);
  }

  return (
    <main
      data-ride-scroller=""
      className="flex h-dvh flex-col overflow-y-auto bg-background px-10 pt-5 pb-9 text-foreground snug:px-14 grand:px-22"
    >
      <header className="flex min-h-11 shrink-0 items-center gap-3.5">
        <div className="flex flex-1 items-baseline gap-3.5">
          <h1 tabIndex={-1} className="text-ui-xl font-medium outline-none">
            StreetThai
          </h1>
          <p className="text-ui-md text-muted-foreground">Say it in Thai</p>
        </div>
        <p className="text-ui-sm text-muted-foreground grand:text-ui-md">
          Men usually say <PoliteSound voice="male" />, women usually say{" "}
          <PoliteSound voice="female" />.
        </p>
        <StageChoice
          label="Polite word"
          options={politeOptions}
          chosen={voice}
          onChoose={(chosen) => {
            setStartId(undefined);
            onVoiceChange(chosen);
          }}
          sound
        />
      </header>
      {next !== undefined && (
        <>
          <div
            data-settled={settled}
            className={cn("mt-[7.5vh] mb-5 flex shrink-0 items-center gap-4", hiddenForPlace)}
          >
            <TopicPicture
              topic={next.topic.id}
              drawing="small"
              className="size-[56px] rounded-[16px]"
            />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <p className="flex flex-wrap items-center gap-x-3.5 text-ui-sm grand:text-ui-md">
                <span className="text-muted-foreground">{next.topic.title}</span>
                <span>{next.scene.title}</span>
                <SceneMark scene={next.scene} voice={voice} next={next.index} />
                <span className="sr-only">{`${next.index + 1} of ${next.scene.phrases.length}`}</span>
                {line.clip?.source === "preview" && (
                  <span className="ml-auto text-muted-foreground">Preview Audio</span>
                )}
              </p>
              <h2 className="text-ui-title grand:text-ui-title-wide">{next.phrase.meaning}</h2>
            </div>
          </div>
          <div
            data-settled={settled}
            className={cn("flex w-full max-w-375 shrink-0 grow flex-col", hiddenForPlace)}
          >
            {card !== undefined && (
              <StageWords
                key={card.id}
                syllables={line.syllables}
                thai={card.lines[voice].thai}
                largest={Math.min(170, Math.floor(window.height * 0.17))}
                largestInTwoRows={window.height > 800 ? 60 : 46}
                look="home"
                ride={line.clip === undefined ? undefined : ride}
              />
            )}
          </div>
        </>
      )}
      <p className="mb-7 shrink-0 text-ui-md text-muted-foreground tall:mb-10 grand:text-ui-lead-lg">
        Each line shows how your voice moves. Each colour is one of the five tones.{" "}
        <SoundsLink name={openerIn("home", "sounds")} className={soundsClassName}>
          {soundsTitle}
          <Chevron direction="forward" className="size-4" />
        </SoundsLink>
      </p>
      <div className="flex shrink-0 items-end justify-between">
        {next !== undefined && (
          <StagePlayer
            play={
              <PlayButton
                playback={player}
                label={`Play: ${next.phrase.meaning}`}
                ride={ride}
                size="stage"
              />
            }
          >
            <StageSlower slower={isSlower} onSlowerChange={slower.set} />
            <button
              type="button"
              data-practice=""
              onMouseDown={keepFocus}
              onClick={openNext}
              className="flex h-13 shrink-0 items-center gap-2 rounded-full bg-card pr-4 pl-5 text-ui-md font-medium text-card-foreground transition-[scale,background-color] duration-120 ease-settle hover:bg-muted active:scale-96 motion-reduce:active:scale-100"
            >
              Next phrase
              <Chevron direction="forward" className="size-4.5" />
            </button>
            <ClipError playback={openAndPlay} className="max-w-60 text-left" />
          </StagePlayer>
        )}
        <div className="ml-auto flex shrink-0 items-center gap-6 snug:gap-10">
          <WayOn
            to="/food"
            label="Order street food"
            sample={dish?.name}
            syllables={dish?.sentences[voice].syllables}
          />
          <WayOn
            to="/prices"
            label="Practise prices"
            sample={price && `฿${price.amount}`}
            syllables={(price?.lines.male ?? price?.lines.female)?.syllables}
          />
        </div>
      </div>
    </main>
  );
}

const soundsClassName =
  "group/way ml-2 inline-flex min-h-6 items-center gap-1 rounded-full font-medium whitespace-nowrap text-foreground hover:underline underline-offset-4";
const noLine: SpokenLine = { syllables: [] };

interface PoliteSoundProps {
  voice: Voice;
}

function PoliteSound({ voice }: PoliteSoundProps): ReactNode {
  return (
    <span className="font-sound font-semibold text-foreground">
      {politeWords[voice].syllable.soundSpelling}
    </span>
  );
}

interface WayOnProps {
  to: "/food" | "/prices";
  label: string;
  /** A real dish or price, with the strokes of how it sounds. */
  sample: string | undefined;
  syllables: readonly Syllable[] | undefined;
}

function WayOn({ to, label, sample, syllables }: WayOnProps) {
  const { width } = useStageWindow();
  const tune =
    width < 1200
      ? { step: 13, height: 18, line: 5 }
      : width < 1400
        ? { step: 19, height: 24, line: 6.5 }
        : { step: 24, height: 28, line: 8 };
  return (
    <Link to={to} aria-label={label} className="group/way flex flex-col gap-3 rounded-2xl py-1">
      {sample !== undefined && (
        <span aria-hidden="true" className="flex h-11 items-center gap-4">
          <span className="text-ui-heading snug:text-ui-sample">{sample}</span>
          {syllables !== undefined && <TuneStrokes syllables={syllables} {...tune} />}
        </span>
      )}
      <span className="flex items-center gap-1 text-ui-lead font-medium">
        {label}
        <Chevron
          direction="forward"
          className="size-4.5 text-muted-foreground transition-[translate] duration-150 ease-settle group-hover/way:translate-x-0.5"
        />
      </span>
    </Link>
  );
}
