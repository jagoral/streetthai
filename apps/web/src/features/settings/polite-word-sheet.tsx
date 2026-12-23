import {
  politeWords,
  voices,
  type PhraseCard,
  type SpokenLine,
  type Voice,
} from "@streetthai/content";
import type { StreetThaiDb } from "@streetthai/db";
import { useId, useOptimistic, useTransition } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import { CloseIcon } from "../../components/close-icon.tsx";
import { ClipError } from "../../components/play-button.tsx";
import { ToneSyllables } from "../../components/tone-syllables.tsx";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "../../components/ui/sheet.tsx";
import { Chevron } from "../../components/chevron.tsx";
import { cn } from "../../lib/utils.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { useBallRide } from "../../ride/use-ball-ride.ts";
import { politeParticleForVoice } from "../learner/use-learner-voice.ts";
import { settingsRowClassName } from "./settings-row.tsx";

export interface PoliteWordRowProps {
  db: StreetThaiDb;
  audio: AudioPlayer;
  /** The voice of the saved polite word, or `undefined` before the learner picks one. */
  saved: Voice | undefined;
  /** The phrase that both choices say. Without one each choice shows its polite word alone. */
  sample: PhraseCard | undefined;
  motion?: RideMotion | undefined;
}

/**
 * The polite word in Settings, and the sheet that changes it. A tap on a line picks it and plays the
 * sample once in that voice, while the ball rides its strokes.
 */
export function PoliteWordRow({ db, audio, saved, sample, motion }: PoliteWordRowProps) {
  const [picked, showPicked] = useOptimistic(saved);
  const [saving, startSaving] = useTransition();
  const word = picked === undefined ? undefined : politeWords[picked];

  function pick(voice: Voice) {
    startSaving(async () => {
      showPicked(voice);
      await db.savePoliteParticle(politeParticleForVoice(voice));
    });
  }

  return (
    <Sheet>
      <SheetTrigger
        className={cn(settingsRowClassName, word !== undefined && "min-h-19 items-start py-1.5")}
      >
        <span
          className={cn(
            "flex min-w-0 flex-1 flex-wrap justify-between gap-x-3.5",
            word === undefined && "items-center",
          )}
        >
          <span className={cn("text-ui-md", word !== undefined && "pt-1.75")}>Polite word</span>{" "}
          {word === undefined ? (
            <span className="text-muted-foreground">Not set</span>
          ) : (
            <>
              <span lang="th" className="sr-only">
                {word.thai}
              </span>
              <span aria-hidden="true">
                <ToneSyllables syllables={[word.syllable]} size="list" />
              </span>
            </>
          )}
        </span>
        <Chevron
          direction="forward"
          className={cn("size-4.5 shrink-0 text-muted-foreground", word !== undefined && "mt-2.5")}
        />
      </SheetTrigger>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        className="mx-auto max-h-full w-full max-w-140 gap-0 overflow-y-auto overscroll-contain rounded-t-4xl pb-[max(40px,env(safe-area-inset-bottom,0px))] wrap-anywhere data-[side=bottom]:border-t-0"
      >
        <div aria-hidden="true" className="flex h-7 shrink-0 items-center justify-center">
          <div className="h-1.25 w-10 rounded-full bg-input" />
        </div>
        <div className="flex items-center justify-between gap-3 pt-1 pr-3 pb-2 pl-6">
          <SheetTitle className="text-ui-lg">Polite word</SheetTitle>
          <SheetClose
            aria-label="Close"
            className="flex size-11 shrink-0 items-center justify-center rounded-full"
          >
            <CloseIcon className="size-5.5" />
          </SheetClose>
        </div>
        <SheetDescription className="px-6 pb-5 text-ui-md">
          Men usually say <PoliteSound voice="male" />, women usually say{" "}
          <PoliteSound voice="female" />.
        </SheetDescription>
        {sample !== undefined && (
          <div className="flex flex-col gap-0.5 px-6 pb-2.5">
            <p className="text-ui-md">{sample.meaning}</p>
            {voices.some((voice) => sample.lines[voice].clip?.source === "preview") && (
              <p className="text-ui-sm text-muted-foreground">Preview Audio</p>
            )}
          </div>
        )}
        <div
          role="radiogroup"
          aria-label="Polite word"
          aria-busy={saving}
          className="flex flex-col gap-1.5 px-3"
        >
          {voices.map((voice, index) => (
            <PoliteWordChoice
              key={voice}
              voice={voice}
              sample={sample}
              audio={audio}
              motion={motion}
              checked={picked === voice}
              holdsRing={picked === undefined ? index === 0 : picked === voice}
              onPick={pick}
            />
          ))}
        </div>
      </SheetContent>
    </Sheet>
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

interface PoliteWordChoiceProps {
  voice: Voice;
  sample: PhraseCard | undefined;
  audio: AudioPlayer;
  motion: RideMotion | undefined;
  checked: boolean;
  holdsRing: boolean;
  onPick: (voice: Voice) => void;
}

function PoliteWordChoice({
  voice,
  sample,
  audio,
  motion,
  checked,
  holdsRing,
  onPick,
}: PoliteWordChoiceProps) {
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
          "relative flex cursor-pointer items-center gap-3 rounded-3xl py-2.5 pr-4 pl-3 select-none has-focus-visible:outline-2 has-focus-visible:outline-ring",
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
