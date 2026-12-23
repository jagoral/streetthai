import type { Dish, Voice } from "@streetthai/content";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import { Chevron } from "../../components/chevron.tsx";
import { ClipError, PlayButton } from "../../components/play-button.tsx";
import { ScreenFrame } from "../../components/screen-frame.tsx";
import { ToneSyllables } from "../../components/tone-syllables.tsx";
import { VoiceChoice } from "../../components/voice-choice.tsx";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { useBallRide } from "../../ride/use-ball-ride.ts";
import { DEFAULT_LEARNER_VOICE } from "../learner/use-learner-voice.ts";
import { ShowTheVendor } from "./show-the-vendor.tsx";

export interface DishScreenProps {
  dish: Dish;
  audio: AudioPlayer;
  initialVoice?: Voice;
  motion?: RideMotion | undefined;
}

/**
 * The core dish page, a pushed screen: the dish name, the order as tone syllables, the polite word
 * choice (kráp or kâ), and at the bottom Show the vendor and Play, the ball that rides the strokes.
 * Each polite word has its own stored sentence and clip; the page never splices a particle onto a
 * shared stem. The Thai script is only in Show the vendor.
 */
export function DishScreen({
  dish,
  audio,
  initialVoice = DEFAULT_LEARNER_VOICE,
  motion,
}: DishScreenProps) {
  const [overrideVoice, setOverrideVoice] = useState<Voice | undefined>(undefined);
  const voice = overrideVoice ?? initialVoice;
  const sentence = dish.sentences[voice];
  const playback = useClipPlayback({ audio, url: sentence.clip?.url });
  const ride = useBallRide({ playback, line: sentence, motion });
  const particleLabels = {
    male: dish.sentences.male.particle,
    female: dish.sentences.female.particle,
  } satisfies Record<Voice, string>;

  return (
    <ScreenFrame
      slot="dish-page"
      headerClassName="px-3"
      header={
        <Link
          to="/food"
          aria-label="Back to Food"
          className="flex size-11 items-center justify-center rounded-full"
        >
          <Chevron direction="back" className="size-5.5" />
        </Link>
      }
      footerClassName="bg-background pt-3.5 pb-[max(34px,env(safe-area-inset-bottom,0px))]"
      footer={
        <div className="@container mx-auto max-w-[390px]">
          <div className="flex flex-col gap-3 px-3 @min-[320px]:px-6">
            <ClipError playback={playback} />
            <div className="flex items-center gap-2 @min-[320px]:gap-3">
              <ShowTheVendor name={dish.name} sentence={sentence} playback={playback} />
              {sentence.clip && (
                <PlayButton
                  playback={playback}
                  label="Play your order"
                  ride={ride}
                  size="compact"
                />
              )}
            </div>
          </div>
        </div>
      }
    >
      <div className="flex flex-1 flex-col px-6">
        <div className="flex flex-col gap-2 pt-4">
          <h1 className="text-ui-xl font-medium">{dish.name}</h1>
          {sentence.clip?.source === "preview" && (
            <p className="text-ui-sm text-muted-foreground">Preview Audio</p>
          )}
        </div>
        <div className="flex flex-1 flex-col justify-center py-6">
          <ToneSyllables
            syllables={sentence.syllables}
            ride={sentence.clip === undefined ? undefined : ride}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <p className="text-ui-md">Your polite word</p>
          <VoiceChoice
            voice={voice}
            onVoiceChange={setOverrideVoice}
            label="Your polite word"
            soundSpellings={particleLabels}
          />
        </div>
      </div>
    </ScreenFrame>
  );
}
