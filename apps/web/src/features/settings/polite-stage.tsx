import {
  politeWords,
  voices,
  type PhraseCard,
  type SpokenLine,
  type Voice,
} from "@streetthai/content";
import { largestFitting, lineSize } from "@streetthai/ui";
import { useId, useState } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import { ClipError } from "../../components/clip-error.tsx";
import { PlayButton } from "../../components/play-button.tsx";
import { RidingBall } from "../../components/tone-syllables.tsx";
import { cn } from "../../lib/utils.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { useBallRide, type BallRide } from "../../ride/use-ball-ride.ts";
import { StagePlayer } from "../../stage/stage-controls.tsx";
import { headingTop, stageWidth } from "../../stage/stage-frame.tsx";
import { useStageKeys } from "../../stage/stage-keys.ts";
import { useStageWindow, type StageWindow } from "../../stage/stage-window.ts";
import { WordRow } from "../../stage/stage-words.tsx";
import { useLearner, useLearnerVoiceChoice } from "../learner/use-learner-voice.ts";
import { SettingsDesktop, type SettingsListProps } from "./settings-desktop.tsx";
import { SettingsTitle, settingsLabelClassName } from "./settings-stage.tsx";

export interface PoliteStageProps extends SettingsListProps {
  audio: AudioPlayer;
  /** The phrase that both choices say. Without one each choice shows its polite word alone. */
  sample: PhraseCard | undefined;
  motion?: RideMotion | undefined;
}

/**
 * The polite word on a desktop: the same phrase as a man and as a woman says it, one of them chosen for
 * the whole app. A click on a card picks it and plays it, and Play and Space play the chosen one. Until a
 * choice both cards have an empty ring, and Play says the line for men, as the rest of the app does.
 */
export function PoliteStage({ audio, sample, motion, ...list }: PoliteStageProps) {
  const window = useStageWindow();
  const { voice, choose } = useLearnerVoiceChoice(list.connection);
  const { voice: chosen } = useLearner(list.connection);
  const [startUrl, setStartUrl] = useState<string | undefined>(undefined);
  const lines = sample?.lines ?? wordAlone;
  const line: SpokenLine = lines[voice];
  const url = line.clip?.url;
  const playback = useClipPlayback({ audio, url, autoPlay: url !== undefined && url === startUrl });
  const ride = useBallRide({ playback, line, motion });
  const word = wordSize(lines, window) * window.scale;

  useStageKeys({ " ": url === undefined ? undefined : playback.toggle });

  function pick(next: Voice) {
    const picked: SpokenLine = lines[next];
    setStartUrl(picked.clip?.url);
    choose(next);
  }

  return (
    <SettingsDesktop
      open="polite"
      foot={
        url !== undefined && (
          <StagePlayer
            play={
              <PlayButton
                playback={playback}
                label={`Play: ${sample?.meaning ?? politeWords[voice].syllable.soundSpelling}`}
                ride={ride}
                size="stage"
              />
            }
          >
            <ClipError playback={playback} className="max-w-80 text-left" />
          </StagePlayer>
        )
      }
      {...list}
    >
      <SettingsTitle>Polite word</SettingsTitle>
      <p className="shrink-0 pt-1 text-[1.25rem] leading-7">
        Men usually say <PoliteSound voice="male" />, women usually say{" "}
        <PoliteSound voice="female" />.
      </p>
      {sample !== undefined && (
        <p className="flex shrink-0 items-center gap-3.5 pt-5 roomy:pt-7 grand:pt-9 [@media(height<43.75rem)]:pt-3.5">
          <span className="text-ui-lead font-medium">{sample.meaning}</span>{" "}
          {voices.some((option) => sample.lines[option].clip?.source === "preview") && (
            <span className={cn(settingsLabelClassName, "text-muted-foreground")}>AI voice</span>
          )}
        </p>
      )}
      <div
        role="radiogroup"
        aria-label="Polite word"
        className="flex shrink-0 flex-col gap-3 pt-2.5"
      >
        {voices.map((option) => (
          <PoliteCard
            key={option}
            voice={option}
            line={lines[option]}
            word={word}
            checked={option === chosen}
            isOpen={chosen === undefined}
            ride={option === voice && url !== undefined ? ride : undefined}
            onPick={() => pick(option)}
            onReplay={playback.toggle}
          />
        ))}
      </div>
    </SettingsDesktop>
  );
}

const wordAlone = {
  male: { syllables: [politeWords.male.syllable] },
  female: { syllables: [politeWords.female.syllable] },
} as const satisfies Readonly<Record<Voice, SpokenLine>>;

interface PoliteSoundProps {
  voice: Voice;
}

function PoliteSound({ voice }: PoliteSoundProps) {
  return (
    <span className="font-sound font-semibold">{politeWords[voice].syllable.soundSpelling}</span>
  );
}

interface PoliteCardProps {
  voice: Voice;
  line: SpokenLine;
  /** The word size in px, the same on both cards. */
  word: number;
  checked: boolean;
  /** Whether nothing is chosen yet. */
  isOpen: boolean;
  /** The ball, on the card that Play plays. */
  ride: BallRide | undefined;
  onPick: () => void;
  onReplay: () => void;
}

function PoliteCard({
  voice,
  line,
  word,
  checked,
  isOpen,
  ride,
  onPick,
  onReplay,
}: PoliteCardProps) {
  const thaiId = useId();
  const size = lineSize(word);
  return (
    <label
      data-option=""
      className={cn(
        "relative flex shrink-0 cursor-pointer gap-4 rounded-[1.625rem] bg-card pt-3.5 pr-6 pb-2.5 pl-8 text-card-foreground transition-colors duration-120 ease-settle select-none has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-foreground grand:pl-10",
        checked
          ? "bg-secondary [--background:var(--secondary)] forced-colors:outline-1"
          : "hover:bg-muted/70",
      )}
    >
      <input
        type="radio"
        name="polite-word"
        aria-labelledby={thaiId}
        checked={checked}
        onChange={onPick}
        onClick={() => {
          if (checked) onReplay();
        }}
        className="absolute inset-0 z-10 size-full cursor-pointer opacity-0"
      />
      <span
        ref={ride?.phrase}
        aria-hidden="true"
        data-slot="tone-syllables"
        data-ride={ride?.phase}
        className="relative block flex-1 transition-none **:transition-none"
      >
        <WordRow syllables={line.syllables} size={size} ride={ride} />
        {ride !== undefined && <RidingBall ride={ride} size={size} />}
      </span>
      <span className="flex shrink-0 flex-col items-end justify-between py-1.5">
        <span
          aria-hidden="true"
          className={cn(
            "flex size-6.5 items-center justify-center rounded-full",
            checked && "bg-primary text-primary-foreground",
            isOpen && "shadow-[inset_0_0_0_2px_var(--input)]",
          )}
        >
          <svg
            viewBox="0 0 24 24"
            className={cn("size-4", !checked && "invisible")}
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </span>
        <span
          id={thaiId}
          lang="th"
          className={cn(
            "font-thai text-[1.5rem] leading-10",
            checked ? "text-foreground/80" : "text-muted-foreground",
          )}
        >
          {politeWords[voice].thai}
        </span>
      </span>
    </label>
  );
}

/** The largest word, in frame px, at which both cards fit one row and stand whole over the player. */
function wordSize(lines: Readonly<Record<Voice, SpokenLine>>, window: StageWindow): number {
  const { width, height } = window;
  const largest = width < 1200 ? 48 : width < 1400 ? 60 : width < 1800 ? 72 : 88;
  const overCards =
    112 + (height < 700 ? 14 : width < 1400 ? 20 : width < 1800 ? 28 : 36) + headingTop(window);
  const player = 64 + (width < 1800 ? 84 : 100);
  const room = (height - 64 - overCards - player - 12) / 2 - 24;
  const sizes = voices.map(
    (voice) =>
      largestFitting(lines[voice].syllables, stageWidth(window) - besideWords, largest, 1) ??
      smallest,
  );
  let word = Math.min(...sizes);
  while (word > smallest && lineSize(word).rowHeight > room) word -= 1;
  return word;
}

const besideWords = 150;
const smallest = 28;
