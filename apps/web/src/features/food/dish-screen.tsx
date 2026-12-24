import { voices, type Dish, type Voice } from "@streetthai/content";
import { Link } from "@tanstack/react-router";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import { iconButtonClassName } from "../../components/action-class.ts";
import { Chevron } from "../../components/chevron.tsx";
import { ClipError, PlayButton } from "../../components/play-button.tsx";
import { ScreenFrame } from "../../components/screen-frame.tsx";
import { ToneSyllables } from "../../components/tone-syllables.tsx";
import { fadeChange } from "../../lib/screen-change.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { useBallRide } from "../../ride/use-ball-ride.ts";
import { StageChoice } from "../../stage/stage-controls.tsx";
import { ShowTheVendor } from "./show-the-vendor.tsx";

export interface DishScreenProps {
  dish: Dish;
  audio: AudioPlayer;
  voice: Voice;
  onVoiceChange: (voice: Voice) => void;
  motion?: RideMotion | undefined;
}

/**
 * The core dish page, a pushed screen: the dish name, the order as tone syllables, the polite word
 * choice (kráp or kâ), which is saved for the whole app, and at the bottom Show the vendor, the main
 * button, with a quiet Play beside it, whose ball rides the strokes.
 * Each polite word has its own stored sentence and clip; the page never splices a particle onto a
 * shared stem. The Thai script is only in Show the vendor.
 */
export function DishScreen({ dish, audio, voice, onVoiceChange, motion }: DishScreenProps) {
  const sentence = dish.sentences[voice];
  const playback = useClipPlayback({ audio, url: sentence.clip?.url });
  const ride = useBallRide({ playback, line: sentence, motion, carry: audio });

  return (
    <ScreenFrame
      slot="dish-page"
      headerClassName="px-3"
      header={
        <Link
          to="/food"
          viewTransition={fadeChange}
          aria-label="Back to Food"
          className={iconButtonClassName}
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
                  quiet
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
        <div className="@container">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
            <p className="text-ui-md">Your polite word</p>
            <StageChoice
              label="Your polite word"
              options={voices.map((value) => ({ value, text: dish.sentences[value].particle }))}
              chosen={voice}
              onChoose={onVoiceChange}
              sound
            />
          </div>
        </div>
      </div>
    </ScreenFrame>
  );
}
