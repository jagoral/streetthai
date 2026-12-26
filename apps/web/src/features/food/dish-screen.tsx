import type { Dish, OrderChange, OrderChangeId, Voice } from "@streetthai/content";
import { Link } from "@tanstack/react-router";
import { Fragment, useRef } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useSlower, type SlowerStore } from "../../audio/slower-store.ts";
import { iconButtonClassName } from "../../components/action-class.ts";
import { Chevron } from "../../components/chevron.tsx";
import { ScreenFrame } from "../../components/screen-frame.tsx";
import { slowerRate } from "../../components/slower-toggle.tsx";
import { cn } from "../../lib/utils.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { isPlainClick } from "../../stage/list-stage.tsx";
import { politeOptions, StageChoice } from "../../stage/stage-controls.tsx";
import { dishWayBack, type DishSearch } from "./dish-way-back.ts";
import { notEverything } from "./dish-words.ts";
import { goToLesson, LearnSection, useIsInLesson } from "./learn-section.tsx";
import { LivingPlate } from "./living-plate.tsx";
import { ShowTheVendor, wayOnClassName } from "./show-the-vendor.tsx";
import { adviceFor, TasteLine } from "./taste-line.tsx";
import { Caution } from "./taste-marks.tsx";
import { useDishOrder } from "./use-dish-order.ts";
import { useSpokenLines } from "./use-spoken-lines.ts";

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
 * The dish page on a phone, a pushed screen. The plate is the order: a button under it adds what somebody asks
 * for, and the plate shows it. Below stand what the dish is and is like, the note and the warning, and one scroll
 * further the lesson. At the bottom always Show the vendor, the main button, and until the lesson is in sight a
 * way to it. The polite word is saved for the whole app, and each one has its own stored sentence and clip.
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
  const { chosen, toggle, order, urls } = useDishOrder(dish, changes, voice);
  const playbackRate = useSlower(slower) ? slowerRate : 1;
  const spoken = useSpokenLines({ audio, urls, playbackRate });
  const running = useRef<(() => void) | undefined>(undefined);
  const isInLesson = useIsInLesson();
  const open = changes.filter((change) => !chosen.includes(change));

  return (
    <ScreenFrame
      slot="dish-page"
      headerClassName="dish-cloth block pr-0 pl-0"
      header={
        <div
          data-kind={dish.kind}
          data-cloth={dish.slug}
          className="tablecloth @container flex flex-col items-center rounded-b-4xl pt-2 pb-3 compact:pt-1.5 short:pb-2"
        >
          <div className="flex w-full flex-wrap items-center gap-y-1 pr-2.5 pl-1">
            <Link
              {...back.link}
              onClick={(event) => {
                if (isPlainClick(event)) onBack?.();
              }}
              aria-label={`Back to ${back.name}`}
              className={cn(iconButtonClassName, "text-[#112d4e] outline-[#112d4e]")}
            >
              <Chevron direction="back" className="size-5.5" />
            </Link>
            <div className="min-w-0 flex-1 @max-[18rem]:order-last @max-[18rem]:basis-full @max-[18rem]:px-2.5">
              <h1
                tabIndex={-1}
                className={cn(
                  "text-[1.5rem] leading-7 font-medium tracking-[-0.02em] text-balance wrap-anywhere outline-none transition-[translate] duration-200 ease-settle compact:text-[1.375rem] short:text-[1.25rem] motion-reduce:transition-none",
                  chosen.length === 0 && "@min-[18rem]:translate-y-2.5",
                )}
              >
                {dish.name}
              </h1>
              <p
                aria-live="polite"
                data-slot="added"
                className="min-h-5 text-ui-md leading-5 font-medium compact:text-ui-sm compact:leading-5 compact:tracking-[-0.01em]"
              >
                {chosen.map(({ id, name }, index) => (
                  <Fragment key={id}>
                    <span className="added-word inline-block">
                      {name.charAt(0).toLowerCase() + name.slice(1)}
                      {index < chosen.length - 1 && ","}
                    </span>{" "}
                  </Fragment>
                ))}
              </p>
            </div>
            <div className="polite-on-cloth @container ml-auto w-28 shrink-0 self-start rounded-full">
              <StageChoice
                label="Your polite word"
                options={politeOptions}
                chosen={voice}
                onChoose={onVoiceChange}
                sound
              />
            </div>
          </div>
          <LivingPlate dish={dish} chosen={chosen} className="dish-plate-phone" />
          <AddToOrder changes={changes} chosen={chosen} onToggle={toggle} />
        </div>
      }
      footerClassName="bg-background before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-4 before:bg-linear-to-t before:from-background before:to-transparent pt-2 pb-[max(20px,env(safe-area-inset-bottom,0px))] compact:pb-[max(12px,env(safe-area-inset-bottom,0px))] short:pt-1.5 short:pb-[max(8px,env(safe-area-inset-bottom,0px))]"
      footer={
        <div className="@container mx-auto max-w-[390px]">
          <div className="flex flex-wrap gap-2.5 px-3 @min-[320px]:px-4">
            <ShowTheVendor
              dish={dish}
              order={order}
              chosen={chosen}
              voice={voice}
              onVoiceChange={onVoiceChange}
              playback={spoken}
              onOpen={() => {
                running.current?.();
                running.current = undefined;
              }}
            />
            {!isInLesson && (
              <button
                type="button"
                onClick={goToLesson}
                className={cn(
                  wayOnClassName,
                  "border-2 border-primary bg-card text-card-foreground @max-[17rem]:hidden",
                )}
              >
                Say it yourself
              </button>
            )}
          </div>
        </div>
      }
    >
      <div className="dish-body flex flex-1 flex-col px-6 pt-3 max-[359px]:px-4 compact:pt-2">
        <p data-slot="dish-description" className="text-ui-md text-pretty">
          {dish.description}
        </p>
        <TasteLine slug={dish.slug} className="text-ui-md" />
        {dish.note !== undefined && <p className="pt-1 text-ui-md text-pretty">{dish.note}</p>}
        <Caution className="pt-2.5 text-ui-md text-pretty compact:pt-1.5">{notEverything}</Caution>
        <LearnSection
          dish={dish}
          changes={[...chosen, ...open]}
          voice={voice}
          onVoiceChange={onVoiceChange}
          slower={slower}
          audio={audio}
          running={running}
          motion={motion}
          advice={adviceFor(dish.slug)}
        />
      </div>
    </ScreenFrame>
  );
}

interface AddToOrderProps {
  readonly changes: readonly OrderChange[];
  readonly chosen: readonly OrderChange[];
  readonly onToggle: (id: OrderChangeId) => void;
}

/** What somebody can ask for. A press adds it to the plate, and a second press takes the same thing back. */
function AddToOrder({ changes, chosen, onToggle }: AddToOrderProps) {
  if (changes.length === 0) return null;
  return (
    <div
      role="group"
      aria-label="Change your order"
      className="flex w-full flex-wrap justify-center gap-2 px-3 pt-3 compact:pt-2 short:pt-1.5"
    >
      {changes.map((change) => {
        const isOn = chosen.includes(change);
        return (
          <button
            key={change.id}
            type="button"
            aria-pressed={isOn}
            onClick={() => onToggle(change.id)}
            className="flex min-h-12 items-center gap-2 rounded-full bg-[#fff] px-4.5 text-ui-lead font-medium text-[#112d4e] shadow-[0_2px_6px_rgb(20_30_50/0.18)] outline-[#112d4e] transition-[scale,background-color,color] duration-120 ease-settle active:scale-97 aria-pressed:bg-[#112d4e] aria-pressed:text-[#fff] compact:gap-1.5 compact:px-3.5 compact:text-ui-md motion-reduce:active:scale-100 forced-colors:border forced-colors:aria-pressed:bg-[Highlight] forced-colors:aria-pressed:text-[HighlightText]"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="size-5 shrink-0"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d={isOn ? "M5 12.5l4.5 4.5L19 7.5" : "M12 5v14M5 12h14"} />
            </svg>
            {change.name}
          </button>
        );
      })}
    </div>
  );
}

const noChanges: readonly OrderChange[] = [];
