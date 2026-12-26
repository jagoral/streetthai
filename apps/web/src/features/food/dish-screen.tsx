import { voices, type Dish, type Voice } from "@streetthai/content";
import { Link } from "@tanstack/react-router";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import { iconButtonClassName } from "../../components/action-class.ts";
import { Chevron } from "../../components/chevron.tsx";
import { ClipError, PlayButton } from "../../components/play-button.tsx";
import { ScreenFrame } from "../../components/screen-frame.tsx";
import { ToneSyllables } from "../../components/tone-syllables.tsx";
import { cn } from "../../lib/utils.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { useBallRide } from "../../ride/use-ball-ride.ts";
import { isPlainClick } from "../../stage/list-stage.tsx";
import { StageChoice } from "../../stage/stage-controls.tsx";
import { dishWayBack, type DishSearch } from "./dish-way-back.ts";
import { DishPicture } from "./dish-picture.tsx";
import { notEverything } from "./dish-words.ts";
import { ShowTheVendor } from "./show-the-vendor.tsx";

export interface DishScreenProps {
  dish: Dish;
  audio: AudioPlayer;
  voice: Voice;
  onVoiceChange: (voice: Voice) => void;
  motion?: RideMotion | undefined;
  /** Where the dish was opened. Back leads there. */
  search?: DishSearch;
  /** Hears that Back leads away. */
  onBack?: () => void;
}

/**
 * The core dish page, a pushed screen: the picture and the name of the dish with what it is, the order as tone syllables, the polite word
 * choice (kráp or kâ), which is saved for the whole app, and at the bottom Show the vendor, the main
 * button, with a quiet Play beside it, whose ball rides the strokes.
 * Each polite word has its own stored sentence and clip; the page never splices a particle onto a
 * shared stem. The Thai script is only in Show the vendor.
 */
export function DishScreen({
  dish,
  audio,
  voice,
  onVoiceChange,
  motion,
  search = {},
  onBack,
}: DishScreenProps) {
  const back = dishWayBack(search);
  const sentence = dish.sentences[voice];
  const playback = useClipPlayback({ audio, url: sentence.clip?.url });
  const ride = useBallRide({ playback, line: sentence, motion, carry: audio });

  return (
    <ScreenFrame
      slot="dish-page"
      headerClassName="px-3 compact:relative compact:z-1"
      header={
        <Link
          {...back.link}
          onClick={(event) => {
            if (isPlainClick(event)) onBack?.();
          }}
          aria-label={`Back to ${back.name}`}
          className={iconButtonClassName}
        >
          <Chevron direction="back" className="size-5.5" />
        </Link>
      }
      footerClassName="bg-background pt-3.5 pb-[max(34px,env(safe-area-inset-bottom,0px))] compact:pt-2.5 compact:pb-[max(16px,env(safe-area-inset-bottom,0px))]"
      footer={
        <div className="@container mx-auto max-w-[390px]">
          <div className="flex flex-col gap-3 px-3 @min-[320px]:px-6">
            <ClipError playback={playback} />
            <div className="flex items-center gap-2 @min-[320px]:gap-3">
              <ShowTheVendor
                name={dish.name}
                description={dish.description}
                sentence={sentence}
                playback={playback}
              />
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
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 pt-4 compact:-mt-13 compact:gap-x-3 compact:gap-y-1 compact:pt-0">
          <DishPicture slug={dish.slug} className="size-[112px] compact:order-1 compact:size-14" />
          <div className="flex min-w-[min(100%,10rem)] flex-1 flex-col gap-1 compact:contents">
            <h1
              tabIndex={-1}
              className="text-ui-xl font-medium wrap-anywhere outline-none compact:ml-9 compact:flex compact:min-h-13 compact:min-w-0 compact:flex-1 compact:items-center"
            >
              {dish.name}
            </h1>
            <p
              data-slot="dish-description"
              className="text-ui-lead text-pretty wrap-anywhere compact:order-2 compact:basis-full compact:text-ui-md"
            >
              {dish.description}
            </p>
          </div>
        </div>
        {dish.note !== undefined && (
          <p className="pt-3 text-ui-md text-pretty compact:pt-1 short:text-ui-sm">{dish.note}</p>
        )}
        <p
          className={cn(
            "pt-3 text-ui-md text-pretty compact:pt-1",
            dish.note !== undefined && "short:order-1 short:pb-3",
          )}
        >
          {notEverything}
        </p>
        <div className="flex flex-1 flex-col justify-center py-6 compact:py-3 short:pt-1">
          <ToneSyllables
            syllables={sentence.syllables}
            tune={`food/${dish.slug}`}
            ride={sentence.clip === undefined ? undefined : ride}
          />
          {sentence.clip?.source === "preview" && (
            <p className="pt-3 text-ui-sm text-muted-foreground compact:pt-2">Preview Audio</p>
          )}
        </div>
        <div className="@container short:order-2">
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
