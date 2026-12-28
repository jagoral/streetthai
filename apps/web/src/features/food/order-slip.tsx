import type { Dish, OrderChange, ShortOrder, Voice } from "@streetthai/content";
import { useEffect, useRef, useState, type Ref } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { ClipError, PlayButton } from "../../components/play-button.tsx";
import { prefersReducedMotion } from "../../lib/reduced-motion.ts";
import { cn } from "../../lib/utils.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { changeNote } from "./change-note.ts";
import { useBallRide } from "../../ride/use-ball-ride.ts";
import type { SlowerStore } from "../../audio/slower-store.ts";
import { slowerThatPlays } from "../../components/slower-that-plays.ts";
import { StageSlower } from "../../stage/stage-controls.tsx";
import { keepFocus } from "../../stage/stage-keys.ts";
import { useStageWindow, type StageWindow } from "../../stage/stage-window.ts";
import type { WordsBox } from "../../stage/stage-words.tsx";
import { everywhereWishes, type FoodMemoryStore } from "./food-memory.ts";
import { InEveryDishToo, NotInThisOrder, useHowItStays } from "./in-every-dish.tsx";
import { MeatChoice } from "./meat-choice.tsx";
import { OrderWords } from "./order-words.tsx";
import type { DishOrder } from "./use-dish-order.ts";
import { useLineInSight } from "./use-line-in-sight.ts";
import type { OrderSound } from "./use-order-sound.ts";

export interface OrderSlipProps {
  readonly dish: Dish;
  readonly said: DishOrder;
  readonly sound: OrderSound;
  readonly voice: Voice;
  readonly audio: AudioPlayer;
  readonly playbackRate: number;
  readonly slower: SlowerStore;
  readonly motion: RideMotion | undefined;
  /**
   * Where Food keeps orders. With it, the slip ends with the wishes for every dish that are not in this order. On a
   * phone each line that can be asked for in every dish has a tick box too.
   */
  readonly food?: FoodMemoryStore;
  readonly isPhone?: boolean;
  /** Opens the pages on which somebody learns to say it. Without it the button stands elsewhere. */
  readonly onLearn?: () => void;
  /** The button for that. */
  readonly learn?: Ref<HTMLButtonElement>;
}

/**
 * The order as a slip of paper: the dish large, and under it every change that was added, with its strokes and
 * meanings. Nothing on it ever leaves its place, so that somebody can read all of it while it sounds. Play says
 * the whole order and the ball goes from line to line. It fades at the end of a line, because a flight back to Play
 * would take it over the letters. The name of a line says that line, and a word itself. The
 * word for the meat opens what else the dish can be ordered with. A plain omelette has no such word, so there its
 * name stands under the line and opens the same list.
 */
export function OrderSlip({
  dish,
  said,
  sound,
  voice,
  audio,
  playbackRate,
  slower,
  motion,
  food,
  isPhone = false,
  onLearn,
  learn,
}: OrderSlipProps) {
  const { slug } = dish;
  const window = useStageWindow();
  const { order, lines, chosen, choices, choice, choose } = said;
  const current = lines[sound.at] ?? order;
  const ride = useBallRide({ playback: sound.clip, line: current, motion, carry: audio });
  const { play, at, rest } = sound;
  const isResting = at !== 0 && play.status === "idle" && ride.phase === "home";
  useEffect(() => {
    if (isResting) rest();
  }, [isResting, rest]);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const [count, setCount] = useState(lines.length);
  useEffect(() => {
    setCount(lines.length);
    if (isPhone || lines.length <= count) return;
    list.current?.lastElementChild?.scrollIntoView({
      block: "nearest",
      behavior: scrollBehavior(),
    });
  }, [count, isPhone, lines.length]);
  useLineInSight({ list, at, isSounding: isPhone && play.status === "playing" });
  const canPlay = order.clip !== undefined;
  const { large, extra } = isPhone ? phoneWords : largestWords(window);
  const isTwoRows = isPhone && !said.hasShortOrder;
  const says = [said.says, ...chosen.map(({ meaning }) => meaning)];
  const everyDishWish = (index: number) =>
    everywhereWishes.filter((id) => id === chosen[index - 1]?.id);
  const meats = (box: WordsBox | undefined) =>
    choice && (
      <MeatChoice
        box={box}
        choices={choices}
        choice={choice}
        voice={voice}
        isFlat={isPhone}
        onChoose={(next: ShortOrder) => {
          choose(next);
          sound.stop();
        }}
      />
    );
  return (
    <section
      aria-labelledby="your-order"
      className={cn(
        "order-slip relative shrink-0 text-card-foreground",
        isPhone
          ? "z-10 -mx-4 px-4.5 pt-3 pb-5 max-[359px]:-mx-2 max-[359px]:px-1.5"
          : "-mx-6 px-6 pt-[calc(0.5rem+4*var(--air))] pb-[calc(0.5rem+4*var(--air))]",
      )}
    >
      <div
        data-slot="order-head"
        className={cn(
          "scroll-mt-4 flex flex-wrap items-center gap-x-3.5 gap-y-2 border-b-2 border-dashed border-border",
          isPhone
            ? "mb-1 pb-2 tall:mb-3 tall:pb-3.5"
            : "mb-[calc(0.25rem+5*var(--air))] pb-[calc(0.5rem+4*var(--air))]",
        )}
      >
        {canPlay && (
          <PlayButton
            playback={play}
            label="Play your order"
            ride={{ home: button, ballIsOut: ride.ballIsOut }}
            size="small"
          />
        )}
        <div className={cn("min-w-0 flex-1 basis-32", isPhone && "min-h-16 max-[374px]:min-h-21")}>
          <div
            className={cn(
              "flex items-center gap-x-3.5",
              isPhone ? "flex-wrap" : "max-[1199px]:gap-x-2",
            )}
          >
            <div
              className={
                isPhone
                  ? "min-[375px]:flex min-[375px]:items-baseline min-[375px]:gap-2"
                  : "shrink-0"
              }
            >
              <h2 id="your-order" className="text-ui-lead-lg leading-6 font-medium">
                Your order
              </h2>
              {order.clip?.source === "preview" && (
                <p className="text-ui-sm leading-5 text-muted-foreground">AI voice</p>
              )}
            </div>
            {onLearn !== undefined && (
              <button
                ref={learn}
                type="button"
                onClick={onLearn}
                className="ml-auto min-h-11 shrink-0 rounded-full bg-primary px-5 text-ui-md font-medium text-primary-foreground transition-[scale] duration-120 ease-settle active:scale-97 max-[1199px]:px-3.5 motion-reduce:active:scale-100 forced-colors:border"
              >
                Learn to say it
              </button>
            )}
            {canPlay && (
              <div
                className={cn(onLearn === undefined && "ml-auto", isPhone ? "-my-1" : "-mr-4.5")}
              >
                <StageSlower
                  slower={playbackRate !== 1}
                  onSlowerChange={
                    slowerThatPlays(slower, {
                      audio,
                      isSounding: play.status === "playing",
                      play: sound.repeat,
                    }).set
                  }
                />
              </div>
            )}
          </div>
          {isPhone && food !== undefined && (
            <HowItStays key={slug} said={said} slug={slug} store={food} />
          )}
        </div>
      </div>
      <p role="status" aria-atomic="false" className="sr-only">
        <span>{said.says}.</span>
        {chosen.map(({ id, meaning }) => (
          <span key={id}> {meaning}</span>
        ))}
      </p>
      <ClipError playback={play} className="pb-2 text-left" />
      <ol
        ref={list}
        data-slot="order-lines"
        data-ride-still={isPhone ? "" : undefined}
        aria-label="Your order, line by line"
      >
        {lines.map((line, index) => (
          <li
            key={chosen[index - 1]?.id ?? "order"}
            data-slot="order-line"
            className={cn(
              "relative scroll-mb-8",
              index > 0 && "added-word",
              index > 0 && (isPhone ? "pt-1.5" : "pt-[calc(8*var(--air))]"),
              index === 1 &&
                choice !== undefined &&
                (isPhone ? "pt-4" : "pt-[calc(12*var(--air))]"),
            )}
          >
            <div
              className={cn(
                "transition-opacity duration-200",
                sound.saysAll && at !== index && "opacity-40",
              )}
            >
              <div
                data-slot="order-line-name"
                className={cn(
                  "flex flex-wrap items-center gap-x-3 max-[429px]:gap-x-1",
                  isPhone && "tall:mb-1",
                  !isPhone && index === 0 && "mb-1 max-[1199px]:mb-3",
                )}
              >
                <LineName
                  says={says[index] ?? ""}
                  canPlay={line.clip !== undefined}
                  isPhone={isPhone}
                  onPress={() => sound.sayOnce(index)}
                />
                {isPhone &&
                  food !== undefined &&
                  everyDishWish(index).map((id) => (
                    <InEveryDishToo key={id} slug={slug} id={id} store={food} />
                  ))}
              </div>
              <OrderWords
                sentence={line}
                isOneRow={index > 0 || !isTwoRows}
                largest={index > 0 ? extra : isTwoRows ? phoneWords.inTwoRows : large}
                ride={at === index && canPlay ? ride : undefined}
                over={
                  index === 0 && choice?.choice ? { ...choice.choice, render: meats } : undefined
                }
                onPart={(part) => {
                  sound.stop();
                  if (line.clip !== undefined) audio.playPart(line.clip.url, part);
                }}
              />
            </div>
            <ChangeNote slug={slug} change={chosen[index - 1]} />
          </li>
        ))}
      </ol>
      {food !== undefined && <NotInThisOrder key={slug} dish={dish} said={said} store={food} />}
    </section>
  );
}

function scrollBehavior(): ScrollBehavior {
  return prefersReducedMotion() ? "instant" : "smooth";
}

interface HowItStaysProps {
  readonly said: DishOrder;
  readonly slug: string;
  readonly store: FoodMemoryStore;
}

/** In the head of the slip: what the buttons do, and after a change that the dish stays like this. */
function HowItStays({ said, slug, store }: HowItStaysProps) {
  const says = useHowItStays(said, store, slug);
  if (says === undefined) return null;
  return <p className="text-ui-sm leading-5 text-pretty text-muted-foreground">{says}</p>;
}

interface ChangeNoteProps {
  readonly slug: string;
  readonly change: OrderChange | undefined;
}

function ChangeNote({ slug, change }: ChangeNoteProps) {
  const note = change && changeNote(slug, change.id);
  if (note === undefined) return null;
  return (
    <p data-slot="change-note" className="pt-1 pb-3 text-ui-md text-pretty">
      {note}
    </p>
  );
}

interface LineNameProps {
  readonly says: string;
  readonly canPlay: boolean;
  readonly isPhone: boolean;
  readonly onPress: () => void;
}

/** What a line means, with a small Play before it, because a press says this line alone. */
function LineName({ says, canPlay, isPhone, onPress }: LineNameProps) {
  const className = "text-left text-ui-md font-medium text-pretty grand:text-ui-lead-lg";
  if (!canPlay) return <p className={className}>{says}</p>;
  return (
    <button
      type="button"
      aria-label={`Play: ${says}`}
      data-practice=""
      onMouseDown={keepFocus}
      onClick={onPress}
      className={cn(
        className,
        "-ml-2.5 flex items-center gap-1.5 rounded-full pl-2.5 transition-colors duration-120 hover:bg-secondary",
        isPhone ? "-my-2 min-h-11 pr-1 max-[389px]:gap-0.5 max-[389px]:pr-0" : "min-h-7 pr-2.5",
      )}
    >
      <svg
        aria-hidden="true"
        data-slot="line-play"
        viewBox="0 0 12 12"
        className="size-3 shrink-0"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinejoin="round"
      >
        <path d="M3 2v8l6.5-4z" />
      </svg>
      {says}
    </button>
  );
}

interface LargestWords {
  readonly large: number;
  readonly extra: number;
}

/** The largest words on a phone, in frame px: the dish, a change, and a dish that stands over how many. */
const phoneWords = { large: 36, extra: 25, inTwoRows: 32 } as const;

/** The largest words on a desktop, so that a dish with two changes stands in the window without a scroll. */
function largestWords({ width, height }: StageWindow): LargestWords {
  if (width >= 1800 && height >= 900) return { large: 84, extra: 44 };
  return height > 800 ? { large: 60, extra: 26 } : { large: 48, extra: 22 };
}
