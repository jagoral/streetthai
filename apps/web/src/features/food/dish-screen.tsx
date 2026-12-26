import type { Dish, OrderChange, Voice } from "@streetthai/content";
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
import { useBallRide, type BallRideOptions } from "../../ride/use-ball-ride.ts";
import { isPlainClick } from "../../stage/list-stage.tsx";
import { StageSlower } from "../../stage/stage-controls.tsx";
import { dishWayBack, type DishSearch } from "./dish-way-back.ts";
import { DishPlate } from "./dish-plate.tsx";
import { notEverything, whatTheLinesAre } from "./dish-words.ts";
import { OrderWords } from "./order-words.tsx";
import { OrderCard } from "./order-card.tsx";
import { ShowTheVendor } from "./show-the-vendor.tsx";
import { adviceFor, TasteAdvice, TasteLine } from "./taste-line.tsx";
import { Caution } from "./taste-marks.tsx";
import { useDishOrder } from "./use-dish-order.ts";
import { useSpokenLines, type SpokenLines } from "./use-spoken-lines.ts";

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
 * The core dish page, a pushed screen, for somebody who is about to order and for somebody who learns. First the
 * dish with what it is and the warning, then the order in plain words with the polite word (kráp or kâ), which is
 * saved for the whole app, and the changes. One scroll below, all of it large as tone syllables, with Slower.
 * At the bottom always Show the vendor, the main button, with a quiet Play beside it, which says the order and every change, and whose ball rides the strokes of all.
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
  const { chosen, toggle, order, after, urls } = useDishOrder(dish, changes, voice);
  const playbackRate = useSlower(slower) ? slowerRate : 1;
  const alone = useClipPlayback({ audio, url: order.clip?.url, playbackRate });
  const all = useSpokenLines({ audio, urls, playbackRate });
  const playback = after.length === 0 ? alone : all;
  const orderRide = useBallRide({
    playback: after.length === 0 ? alone : whileOn(all, 0),
    line: order,
    motion,
    carry: audio,
  });
  const firstRide = useBallRide({
    playback: whileOn(all, 1),
    line: after[0] ?? order,
    motion,
    carry: audio,
  });
  const secondRide = useBallRide({
    playback: whileOn(all, 2),
    line: after[1] ?? order,
    motion,
    carry: audio,
  });
  const afterRides = [firstRide, secondRide];
  const ride = (all.at === undefined ? undefined : afterRides[all.at - 1]) ?? orderRide;
  const advice = adviceFor(dish.slug);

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
                afterMeanings={chosen.map(({ meaning }) => meaning)}
                playback={playback}
              />
              {order.clip && (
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
        {dish.note !== undefined && <p className="pt-1 text-ui-md text-pretty">{dish.note}</p>}
        <Caution className="pt-2.5 text-ui-md text-pretty compact:pt-1.5">{notEverything}</Caution>
        <OrderCard
          dish={dish}
          changes={changes}
          chosen={chosen}
          onToggle={toggle}
          voice={voice}
          onVoiceChange={onVoiceChange}
        />
        <TasteAdvice sentences={advice} className="pt-3 text-ui-md" />
        <section aria-labelledby="learn-to-say-it" className="flex flex-col pt-7 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-x-3">
            <h2 id="learn-to-say-it" className="text-[1.5rem] leading-7.5 tracking-[-0.02em]">
              Learn to say it
            </h2>
            {order.clip !== undefined && (
              <StageSlower slower={playbackRate !== 1} onSlowerChange={slower.set} />
            )}
          </div>
          <p className="pb-3 text-ui-md text-pretty text-muted-foreground">{whatTheLinesAre}</p>
          <OrderWords
            sentence={order}
            largest={largestWord}
            ride={order.clip === undefined ? undefined : orderRide}
          />
          {after.map((line, index) => (
            <div key={line.thai} className="pt-5">
              <OrderWords
                sentence={line}
                isOneRow
                largest={largestWord}
                ride={line.clip === undefined ? undefined : afterRides[index]}
              />
            </div>
          ))}
          {order.clip?.source === "preview" && (
            <p className="text-ui-sm text-muted-foreground">AI voice</p>
          )}
        </section>
      </div>
    </ScreenFrame>
  );
}

/** The playback of the line at `index`, for a ball that rides only that line. */
function whileOn({ at, clipTime }: SpokenLines, index: number): BallRideOptions["playback"] {
  return { status: at === index ? "playing" : "idle", clipTime };
}

const noChanges: readonly OrderChange[] = [];
/** The largest word of the lesson, in frame px. */
const largestWord = 42;
