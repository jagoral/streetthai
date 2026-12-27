import {
  politeWords,
  voices,
  type PhraseCard,
  type SpokenLine,
  type Voice,
} from "@streetthai/content";
import { useId } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import { ClipError } from "../../components/play-button.tsx";
import { ToneSyllables } from "../../components/tone-syllables.tsx";
import { cn } from "../../lib/utils.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { useBallRide } from "../../ride/use-ball-ride.ts";

export interface PoliteWordChoiceProps {
  audio: AudioPlayer;
  /** The voice of the polite word, or `undefined` before the learner picks one. */
  chosen: Voice | undefined;
  onChoose: (voice: Voice) => void;
  /** The phrase that both choices say. Without one each choice shows its polite word alone. */
  sample: Pick<PhraseCard, "meaning" | "lines"> | undefined;
  motion?: RideMotion | undefined;
}

/**
 * The same phrase with both polite words. A tap on a line picks its word for the whole app and plays the line
 * once in that voice, while the ball rides its strokes.
 */
export function PoliteWordChoice({
  audio,
  chosen,
  onChoose,
  sample,
  motion,
}: PoliteWordChoiceProps) {
  return (
    <>
      {sample !== undefined && (
        <div className="flex flex-col gap-0.5 px-6 pb-2.5">
          <p className="text-ui-lead">{sample.meaning}</p>
          {voices.some((voice) => sample.lines[voice].clip?.source === "preview") && (
            <p className="text-ui-sm text-muted-foreground">AI voice</p>
          )}
        </div>
      )}
      <div role="radiogroup" aria-label="Polite word" className="flex flex-col gap-1.5 px-3">
        {voices.map((voice, index) => (
          <PoliteWordCard
            key={voice}
            voice={voice}
            sample={sample}
            audio={audio}
            motion={motion}
            checked={chosen === voice}
            holdsRing={chosen === undefined ? index === 0 : chosen === voice}
            onPick={onChoose}
          />
        ))}
      </div>
    </>
  );
}

/** Who usually says which polite word. */
export function WhoSaysWhich() {
  return (
    <>
      Men usually say <PoliteSound voice="male" />, women usually say <PoliteSound voice="female" />
      .
    </>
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

interface PoliteWordCardProps {
  voice: Voice;
  sample: PoliteWordChoiceProps["sample"];
  audio: AudioPlayer;
  motion: RideMotion | undefined;
  checked: boolean;
  holdsRing: boolean;
  onPick: (voice: Voice) => void;
}

function PoliteWordCard({
  voice,
  sample,
  audio,
  motion,
  checked,
  holdsRing,
  onPick,
}: PoliteWordCardProps) {
  const thaiId = useId();
  const word = politeWords[voice];
  const line: SpokenLine = sample?.lines[voice] ?? wordAlone[voice];
  const playback = useClipPlayback({ audio, url: line.clip?.url });
  const ride = useBallRide({ playback, line, motion });
  const playable = line.clip !== undefined;

  return (
    <div>
      <label
        className={cn(
          "relative flex cursor-pointer items-center gap-3 rounded-3xl py-2.5 pr-4 pl-3 touch-control transition-colors duration-120 ease-settle active:bg-muted has-focus-visible:outline-2 has-focus-visible:outline-ring",
          checked && "bg-secondary",
        )}
      >
        <input
          type="radio"
          name="polite-word"
          aria-labelledby={thaiId}
          checked={checked}
          onChange={() => onPick(voice)}
          onClick={() => {
            if (playable && playback.status !== "playing") playback.toggle();
          }}
          className="absolute inset-0 z-10 size-full cursor-pointer opacity-0"
        />
        <span aria-hidden="true" className="min-w-0 flex-1">
          <ToneSyllables
            syllables={line.syllables}
            size="long"
            ride={playable && holdsRing ? ride : undefined}
          />
        </span>
        <span className="flex shrink-0 flex-col items-end gap-2">
          <span
            aria-hidden="true"
            className={cn(
              "flex size-6.5 items-center justify-center rounded-full",
              checked
                ? "bg-primary text-primary-foreground"
                : "shadow-[inset_0_0_0_2px_var(--input)]",
            )}
          >
            {checked && (
              <svg
                viewBox="0 0 24 24"
                className="size-4"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            )}
          </span>
          <span id={thaiId} lang="th" className="font-thai text-thai-lg text-muted-foreground">
            {word.thai}
          </span>
        </span>
      </label>
      <ClipError playback={playback} className="px-3 pt-1 text-left" />
    </div>
  );
}
