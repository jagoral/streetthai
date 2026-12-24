import {
  politeWords,
  voices,
  type Dish,
  type PhraseCard,
  type PriceItem,
  type SpokenLine,
  type Syllable,
  type Voice,
} from "@streetthai/content";
import { Link } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useSlower, type SlowerStore } from "../../audio/slower-store.ts";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import { Chevron } from "../../components/chevron.tsx";
import { ClipError, PlayButton } from "../../components/play-button.tsx";
import { slowerRate } from "../../components/slower-toggle.tsx";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { useBallRide } from "../../ride/use-ball-ride.ts";
import { StageChoice, StagePlayer, StageSlower } from "../../stage/stage-controls.tsx";
import { useStageKeys } from "../../stage/stage-keys.ts";
import { useStageWindow } from "../../stage/stage-window.ts";
import { StageWords } from "../../stage/stage-words.tsx";
import { TuneStrokes } from "../../stage/tune-strokes.tsx";

export interface HomeContent {
  /** The free phrases in list order, the one that Home opens with first. */
  readonly phrases: readonly PhraseCard[];
  readonly dish: Dish | undefined;
  readonly price: PriceItem | undefined;
}

export interface HomeStageProps extends HomeContent {
  audio: AudioPlayer;
  slower: SlowerStore;
  voice: Voice;
  onVoiceChange: (voice: Voice) => void;
  motion?: RideMotion | undefined;
}

/**
 * Home on a desktop: one free phrase as large as the window allows, ready to play. Next phrase goes
 * through the free phrases in list order, plays each, and starts again after the last. The polite word
 * is the learner's saved one. Beside the player stand the two other ways in: food and prices.
 */
export function HomeStage({
  phrases,
  dish,
  price,
  audio,
  slower,
  voice,
  onVoiceChange,
  motion,
}: HomeStageProps) {
  const [index, setIndex] = useState(0);
  const [startUrl, setStartUrl] = useState<string | undefined>(undefined);
  const isSlower = useSlower(slower);
  const window = useStageWindow();
  const card = phrases[index];
  const line: SpokenLine = card?.lines[voice] ?? noLine;
  const url = line.clip?.url;
  const playback = useClipPlayback({
    audio,
    url,
    autoPlay: url !== undefined && url === startUrl,
    playbackRate: isSlower ? slowerRate : 1,
  });
  const ride = useBallRide({ playback, line, motion });
  useStageKeys({ " ": url === undefined ? undefined : playback.toggle });

  function openNext() {
    const next = (index + 1) % phrases.length;
    setIndex(next);
    setStartUrl(phrases[next]?.lines[voice].clip?.url);
  }

  return (
    <main
      data-ride-scroller=""
      className="flex h-dvh flex-col overflow-y-auto bg-background px-10 pt-5 pb-9 text-foreground snug:px-14 grand:px-22"
    >
      <header className="flex min-h-11 shrink-0 items-center gap-3.5">
        <div className="flex flex-1 items-baseline gap-3.5">
          <h1 className="text-ui-xl font-medium">StreetThai</h1>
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
          onChoose={(next) => {
            setStartUrl(undefined);
            onVoiceChange(next);
          }}
          sound
        />
      </header>
      {card !== undefined && (
        <>
          <div className="mt-[7.5vh] mb-5 flex shrink-0 flex-col gap-1">
            {line.clip?.source === "preview" && (
              <p className="text-ui-sm text-muted-foreground grand:text-ui-md">Preview Audio</p>
            )}
            <h2 className="text-ui-title grand:text-ui-title-wide">{card.meaning}</h2>
          </div>
          <div className="flex w-full max-w-375 shrink-0 grow flex-col">
            <StageWords
              key={card.id}
              syllables={line.syllables}
              thai={card.lines[voice].thai}
              largest={Math.min(170, Math.floor(window.height * 0.17))}
              largestInTwoRows={window.height > 800 ? 60 : 46}
              look="home"
              ride={line.clip === undefined ? undefined : ride}
            />
          </div>
        </>
      )}
      <p className="mb-7 shrink-0 text-ui-md text-muted-foreground tall:mb-10 grand:text-ui-lead-lg">
        Each line shows how your voice moves. Each colour is one of the five tones.
      </p>
      <div className="flex shrink-0 items-end justify-between">
        {card !== undefined && (
          <StagePlayer
            play={
              <PlayButton
                playback={playback}
                label={`Play: ${card.meaning}`}
                ride={ride}
                size="stage"
              />
            }
          >
            <StageSlower slower={isSlower} onSlowerChange={slower.set} />
            <button
              type="button"
              data-practice=""
              onClick={openNext}
              className="flex h-13 shrink-0 items-center gap-2 rounded-full bg-card pr-4 pl-5 text-ui-md font-medium text-card-foreground transition-[scale,background-color] duration-120 ease-settle hover:bg-muted active:scale-96 motion-reduce:active:scale-100"
            >
              Next phrase
              <Chevron direction="forward" className="size-4.5" />
            </button>
            <ClipError playback={playback} className="max-w-60 text-left" />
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

const noLine: SpokenLine = { syllables: [] };

const politeOptions = voices.map((value) => ({
  value,
  text: politeWords[value].syllable.soundSpelling,
}));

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
