import { voices, type Dish, type OrderChange, type Voice } from "@streetthai/content";
import { Link } from "@tanstack/react-router";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useSlower, type SlowerStore } from "../../audio/slower-store.ts";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import { iconButtonClassName } from "../../components/action-class.ts";
import { Chevron } from "../../components/chevron.tsx";
import { ClipError, PlayButton } from "../../components/play-button.tsx";
import { ScreenFrame } from "../../components/screen-frame.tsx";
import { slowerRate } from "../../components/slower-toggle.tsx";
import { cn } from "../../lib/utils.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { useBallRide } from "../../ride/use-ball-ride.ts";
import { isPlainClick } from "../../stage/list-stage.tsx";
import { StageChoice, StageSlower } from "../../stage/stage-controls.tsx";
import { useStageWindow } from "../../stage/stage-window.ts";
import { dishWayBack, type DishSearch } from "./dish-way-back.ts";
import { DishPlate } from "./dish-plate.tsx";
import { notEverything, whatTheLinesAre } from "./dish-words.ts";
import { OrderWords } from "./order-words.tsx";
import { OrderChanges, SaidAfter } from "./order-changes.tsx";
import { ShowTheVendor } from "./show-the-vendor.tsx";
import { adviceFor, TasteAdvice, TasteLine } from "./taste-line.tsx";
import { Caution } from "./taste-marks.tsx";
import { useDishOrder } from "./use-dish-order.ts";
import { useSpokenLines } from "./use-spoken-lines.ts";
import { WhoSaysWhich } from "./who-says-which.tsx";

export interface DishScreenProps {
  dish: Dish;
  /** What the Learner can ask for after the order. */
  changes?: readonly OrderChange[];
  audio: AudioPlayer;
  slower: SlowerStore;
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
 * choice (kráp or kâ), which is saved for the whole app, Slower, and at the bottom Show the vendor, the main
 * button, with a quiet Play beside it, whose ball rides the strokes.
 * Each polite word has its own stored sentence and clip; the page never splices a particle onto a
 * shared stem. The Thai script is only in Show the vendor.
 */
export function DishScreen({
  dish,
  changes = noChanges,
  audio,
  slower,
  voice,
  onVoiceChange,
  motion,
  search = {},
  onBack,
}: DishScreenProps) {
  const back = dishWayBack(search);
  const { change, choose, order, after, urls } = useDishOrder(dish, changes, voice);
  const sentence = after ?? order;
  const playbackRate = useSlower(slower) ? slowerRate : 1;
  const playback = useClipPlayback({
    audio,
    url: sentence.clip?.url,
    playbackRate,
  });
  const spokenLines = useSpokenLines({ audio, urls, playbackRate });
  const ride = useBallRide({ playback, line: sentence, motion, carry: audio });
  const { height } = useStageWindow();
  const advice = adviceFor(dish.slug);
  const near = changes.length === 0 ? 1 : 0;

  return (
    <ScreenFrame
      slot="dish-page"
      headerClassName="relative z-1 px-3 text-[#112d4e]"
      header={
        <Link
          {...back.link}
          onClick={(event) => {
            if (isPlainClick(event)) onBack?.();
          }}
          aria-label={`Back to ${back.name}`}
          className={cn(iconButtonClassName, "outline-[#112d4e]")}
        >
          <Chevron direction="back" className="size-5.5" />
        </Link>
      }
      footerClassName="bg-background before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-4 before:bg-linear-to-t before:from-background before:to-transparent pt-2 pb-[max(34px,env(safe-area-inset-bottom,0px))] compact:pt-2.5 compact:pb-[max(16px,env(safe-area-inset-bottom,0px))] short:pt-1.5 short:pb-[max(10px,env(safe-area-inset-bottom,0px))]"
      footer={
        <div className="@container mx-auto max-w-[390px]">
          <div className="flex flex-col gap-3 px-3 @min-[320px]:px-6">
            <ClipError playback={playback} />
            <div className="flex items-center gap-2 @min-[320px]:gap-3">
              <ShowTheVendor
                name={dish.name}
                description={dish.description}
                sentence={order}
                after={after}
                afterMeaning={change?.meaning}
                playback={after === undefined ? playback : spokenLines}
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
      <div className="dish-body flex flex-1 flex-col px-6 short:px-4">
        <div data-kind={dish.kind} className="dish-head rounded-b-4xl -mx-6 -mt-13 short:-mx-4">
          <div
            data-kind={dish.kind}
            data-cloth={dish.slug}
            className="tablecloth dish-band rounded-b-4xl"
          >
            <DishPlate dish={dish} className="dish-plate-phone" />
          </div>
          <h1
            tabIndex={-1}
            className="dish-title px-6 text-[2rem] leading-[1.1875] font-medium tracking-[-0.025em] text-balance wrap-anywhere outline-none short:px-4"
          >
            {dish.name}
          </h1>
        </div>
        <p
          data-slot="dish-description"
          className="pt-1.5 text-ui-lead text-pretty wrap-anywhere compact:text-ui-md short:pt-0.5"
        >
          {dish.description}
        </p>
        <TasteLine slug={dish.slug} className="pt-1 text-ui-lead compact:text-ui-md" />
        {dish.note !== undefined && (
          <p className="pt-2 text-ui-md text-pretty compact:pt-1 short:order-1 short:pb-3">
            {dish.note}
          </p>
        )}
        <Caution className="pt-2 text-ui-md text-pretty compact:pt-1">{notEverything}</Caution>
        <div className="flex flex-1 flex-col justify-center pt-4 short:pt-1">
          {change !== undefined && <SaidAfter order={order} change={change} />}
          <OrderWords
            sentence={sentence}
            isOneRow={after !== undefined}
            takenHeight={after === undefined ? undefined : saidAfterHeight}
            largest={largestWord(height)}
            ride={sentence.clip === undefined ? undefined : ride}
          />
          <OrderChanges
            changes={changes}
            chosen={change?.id}
            onChoose={choose}
            className="-mt-1 pb-1"
          />
          <TasteAdvice sentences={advice.slice(0, near)} className="pb-1.5 text-ui-md" />
        </div>
        <div className="@container flex flex-col gap-1 pb-1 short:order-2">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
            <StageChoice
              label="Your polite word"
              options={voices.map((value) => ({ value, text: dish.sentences[value].particle }))}
              chosen={voice}
              onChoose={onVoiceChange}
              sound
            />
            {sentence.clip !== undefined && (
              <StageSlower slower={playbackRate !== 1} onSlowerChange={slower.set} />
            )}
          </div>
          <WhoSaysWhich className="text-ui-md text-pretty" />
          <TasteAdvice sentences={advice.slice(near)} className="text-ui-md" />
          <p className="text-ui-md text-pretty">{whatTheLinesAre}</p>
          {sentence.clip?.source === "preview" && (
            <p className="text-ui-sm text-muted-foreground">AI voice</p>
          )}
        </div>
      </div>
    </ScreenFrame>
  );
}

const noChanges: readonly OrderChange[] = [];
/** The two rows of "First" and "Then" over a change, in px. */
const saidAfterHeight = 38;

/** The largest word in frame px, so that the whole order stands above the buttons on a phone of this height. */
function largestWord(height: number): number {
  return Math.max(24, Math.min(42, Math.round(height * 0.034)));
}
