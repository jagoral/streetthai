import { voices, type Dish, type Voice } from "@streetthai/content";
import { Link, linkOptions, useNavigate } from "@tanstack/react-router";
import { useEffect, useLayoutEffect, useState } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useSlower, type SlowerStore } from "../../audio/slower-store.ts";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import { Chevron } from "../../components/chevron.tsx";
import { useVoiced } from "../../components/device-marks.tsx";
import { PlayButton } from "../../components/play-button.tsx";
import { slowerRate } from "../../components/slower-toggle.tsx";
import { useShownInHistory } from "../../lib/shown-in-history.ts";
import { cn } from "../../lib/utils.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { useBallRide } from "../../ride/use-ball-ride.ts";
import { ListPane, ListRow, ListStage, useRowSteps } from "../../stage/list-stage.tsx";
import { KeyHint, StageChoice, StagePlayer, StageSlower } from "../../stage/stage-controls.tsx";
import {
  StageFrame,
  StageHeading,
  headingTop,
  largestWords,
  stageWidth,
} from "../../stage/stage-frame.tsx";
import { useStageKeys } from "../../stage/stage-keys.ts";
import type { StageMemory } from "../../stage/stage-memory.ts";
import { useStageWindow, type StageWindow } from "../../stage/stage-window.ts";
import { StageWords } from "../../stage/stage-words.tsx";
import { ThaiWindow, thaiRowSize } from "../../stage/thai-window.tsx";
import { StageClipError, type StagePlayback } from "../phrases/phrase-stage.tsx";
import { dishWayBack, type DishSearch } from "./dish-way-back.ts";
import { DishPicture } from "./dish-picture.tsx";
import { notEverything } from "./dish-words.ts";
import { orderParts } from "./order-parts.ts";

export interface DishDesktopProps {
  dishes: readonly Dish[];
  dish: Dish;
  audio: AudioPlayer;
  slower: SlowerStore;
  voice: Voice;
  onVoiceChange: (voice: Voice) => void;
  memory: StageMemory;
  motion?: RideMotion | undefined;
  /** Where the dish was opened. Back leads there, also from the next dish. */
  search?: DishSearch;
}

/** What the scroll and the open row of the dishes are remembered under. */
export const dishListName = "Food";

/**
 * An open dish on a desktop: the dishes, and the order on the stage. A click on a dish opens it and
 * plays it, Up and Down open the next one silently, and Escape goes back to the menu, or to the search that
 * found the dish.
 */
export function DishDesktop({ dishes, dish, memory, search = {}, ...stage }: DishDesktopProps) {
  const back = dishWayBack(search);
  const navigate = useNavigate();
  const [playback, setPlayback] = useState<StagePlayback | undefined>(undefined);
  const { slug } = dish;
  useEffect(() => void memory.lastOpen.set(dishListName, slug), [memory, slug]);
  const step = useRowSteps(
    dishes,
    dishes.findIndex((candidate) => candidate.slug === slug),
    (next) => void navigate({ ...linkTo(next, search), replace: true, resetScroll: false }),
  );
  useStageKeys({
    ArrowDown: () => step(1),
    ArrowUp: () => step(-1),
    Escape: () => void navigate(back.link),
  });

  return (
    <ListStage
      list={
        <ListPane
          title={dishListName}
          back={
            <Link
              {...back.link}
              aria-label={`Back to ${back.name}`}
              aria-keyshortcuts="Escape"
              className="flex size-11 items-center justify-center rounded-full transition-colors duration-120 hover:bg-muted"
            >
              <Chevron direction="back" className="size-5.5" />
            </Link>
          }
          hint={<KeyHint>Esc</KeyHint>}
          openId={slug}
          memory={memory}
        >
          {dishes.map((candidate) => {
            const open = candidate.slug === slug;
            return (
              <ListRow
                key={candidate.slug}
                link={linkTo(candidate, search)}
                title={candidate.name}
                open={open}
                playsThai
                playing={open && playback?.playing === true}
                onOpen={(event) => {
                  if (!open) return memory.playNext(candidate.slug);
                  event.preventDefault();
                  playback?.toggle();
                }}
              />
            );
          })}
        </ListPane>
      }
    >
      <DishStage key={slug} dish={dish} memory={memory} onPlayback={setPlayback} {...stage} />
    </ListStage>
  );
}

function linkTo({ slug }: Dish, search: DishSearch) {
  return linkOptions({ to: "/food/$slug", params: { slug }, search });
}

interface DishStageProps extends Omit<DishDesktopProps, "dishes" | "search"> {
  /** Hears whether the order plays, and how to play or stop it. */
  onPlayback: (playback: StagePlayback) => void;
}

/** The order as large as the window allows, the same order in Thai for the vendor, and Play. */
function DishStage({
  dish,
  audio,
  slower,
  voice,
  onVoiceChange,
  memory,
  onPlayback,
  motion,
}: DishStageProps) {
  const window = useStageWindow();
  const isSlower = useSlower(slower);
  const sentence = dish.sentences[voice];
  const { firstRow, thaiRows } = orderParts(sentence);
  const url = sentence.clip?.url;
  const [startUrl, setStartUrl] = useState(() => (memory.takePlay(dish.slug) ? url : undefined));
  const playback = useClipPlayback({
    audio,
    url,
    autoPlay: url !== undefined && url === startUrl,
    playbackRate: isSlower ? slowerRate : 1,
  });
  const ride = useBallRide({ playback, line: sentence, motion });
  const { playing, toggle } = { playing: playback.status === "playing", toggle: playback.toggle };
  useLayoutEffect(() => onPlayback({ playing, toggle }), [onPlayback, playing, toggle]);
  useStageKeys({ " ": url === undefined ? undefined : toggle });

  const fromButton = useShownInHistory("vendor");
  const fromCard = useShownInHistory("vendor-card");
  const isWide = window.width >= 1200;
  const isGrand = window.width >= 1800;
  const note = sentence.clip?.source === "preview" ? "Preview Audio" : undefined;
  const vendor = {
    label: vendorLabel,
    thai: sentence.thai,
    rows: thaiRows,
    nameLabel: "Your order (for you)",
    name: dish.name,
    detail: dish.description,
    remark: notEverything,
    playback: sentence.clip && playback,
    note,
  };

  return (
    <StageFrame
      controls={
        <>
          <ThaiWindow
            {...vendor}
            {...fromButton}
            trigger={
              <button
                type="button"
                className="h-11 shrink-0 rounded-full bg-card px-4.5 text-ui-md font-medium text-card-foreground transition-[scale,background-color] duration-120 ease-settle hover:bg-muted active:scale-96 motion-reduce:active:scale-100"
              >
                Show the vendor
              </button>
            }
          />
          <div className="flex w-61.5 shrink-0 items-center justify-end gap-2.5 grand:w-64">
            <span
              aria-hidden="true"
              className="text-ui-sm whitespace-nowrap text-muted-foreground grand:text-ui-md"
            >
              {politeLabel}
            </span>
            <StageChoice
              label={politeLabel}
              options={voices.map((value) => ({ value, text: dish.sentences[value].particle }))}
              chosen={voice}
              onChoose={(next) => {
                setStartUrl(undefined);
                onVoiceChange(next);
              }}
              sound
            />
          </div>
        </>
      }
      foot={
        <div className="flex h-21 items-center gap-4 grand:h-25">
          <div className="flex flex-1 basis-0">
            <StagePlayer
              play={
                url !== undefined && (
                  <PlayButton
                    playback={playback}
                    label={`Play: ${dish.name}`}
                    ride={ride}
                    size="stage"
                  />
                )
              }
            >
              <StageSlower slower={isSlower} onSlowerChange={slower.set} />
              {!isWide && (
                <div className="max-w-69">
                  <StageClipError playback={playback} />
                </div>
              )}
            </StagePlayer>
          </div>
          {isWide && (
            <div className="flex-1 basis-0">
              <div className="px-5.5">
                <StageClipError playback={playback} />
              </div>
            </div>
          )}
        </div>
      }
    >
      <div
        style={{ height: `${(headingTop(window) - (isGrand ? grandLift : 0)) / 16}rem` }}
        className="shrink-0"
      />
      <div className="flex shrink-0 items-center gap-5">
        {window.height >= 780 && (
          <DishPicture slug={dish.slug} className="mb-4.5 size-[96px] grand:size-[128px]" />
        )}
        <div className="min-w-0 flex-1">
          <StageHeading
            label="You say"
            note={note}
            title={dish.name}
            detail={dish.description}
            remark={[dish.note, notEverything].filter((line) => line !== undefined).join("\n")}
          />
        </div>
      </div>
      <div className="flex flex-1 shrink-0 flex-col pb-5.25 grand:pb-13.5">
        <StageWords
          syllables={sentence.syllables}
          thai={sentence.thai}
          {...largestWords(window)}
          smallest={window.height <= 800 ? 40 : isGrand ? 76 : 52}
          firstRow={firstRow}
          ride={url === undefined ? undefined : ride}
        />
      </div>
      <ThaiWindow
        {...vendor}
        {...fromCard}
        trigger={<VendorCard thai={sentence.thai} window={window} />}
      />
    </StageFrame>
  );
}

const vendorLabel = "In Thai (for the vendor)";
const politeLabel = "Polite word";
const grandLift = 34;

interface VendorCardProps {
  thai: string;
  window: StageWindow;
}

/** The order as the vendor reads it. The whole card opens Show the vendor. A low window has a low card. */
function VendorCard({ thai, window, ...trigger }: VendorCardProps) {
  const voiced = useVoiced();
  const isLow = window.height < 700;
  const largest = window.width >= 1800 ? 84 : 56;
  const size = isLow
    ? 34
    : Math.max(28, Math.min(largest, thaiRowSize(thai, stageWidth(window) - 56)));
  const label = (
    <span className="text-ui-sm whitespace-nowrap text-muted-foreground grand:text-ui-md grand:leading-5">
      {vendorLabel}
    </span>
  );
  const chevron = <Chevron direction="forward" className="size-5 text-muted-foreground" />;
  const words = (
    <span
      {...voiced}
      lang="th"
      className="min-w-0 font-thai leading-[1.7] wrap-anywhere"
      style={{ fontSize: `${size / 16}rem` }}
    >
      {thai}
    </span>
  );
  return (
    <button
      type="button"
      {...trigger}
      className={cn(
        "flex shrink-0 rounded-[1.625rem] bg-card pr-5 pl-7 text-left text-card-foreground transition-colors duration-120 ease-settle hover:bg-muted/70",
        isLow
          ? "min-h-19.5 items-center justify-between gap-6 py-2.5"
          : "flex-col gap-1.5 pt-4.5 pb-3.5",
      )}
      style={{ minHeight: isLow ? undefined : `${(Math.round(size * 1.7) + 62) / 16}rem` }}
    >
      {isLow ? (
        <>
          {words}
          <span className="flex items-center gap-2">
            {label}
            {chevron}
          </span>
        </>
      ) : (
        <>
          <span className="flex w-full items-center justify-between">
            {label}
            {chevron}
          </span>
          {words}
        </>
      )}
    </button>
  );
}
