import { Dialog } from "@base-ui/react/dialog";
import type { Voice } from "@streetthai/content";
import { lineWidth, phraseSizes } from "@streetthai/ui";
import { useRef, useState, type ComponentType, type KeyboardEvent } from "react";
import type { AudioPlayer } from "../../../audio/audio-player.ts";
import { useClipPlayback } from "../../../audio/use-clip-playback.ts";
import { iconButtonClassName } from "../../../components/action-class.ts";
import { Chevron } from "../../../components/chevron.tsx";
import { ToneSyllables } from "../../../components/tone-syllables.tsx";
import { cn } from "../../../lib/utils.ts";
import type { RideMotion } from "../../../ride/ride-motion.ts";
import { useBallRide } from "../../../ride/use-ball-ride.ts";
import { ignoreHeldKey } from "../../../stage/stage-keys.ts";
import { useStageWindow } from "../../../stage/stage-window.ts";
import type { RowCard } from "../../phrases/phrase-row.tsx";
import { PlayAllButton } from "../play-all-button.tsx";
import type { PlayAllPlace } from "../play-all.ts";
import { rowLabel } from "../set-words.ts";
import type { PlayAllHere } from "../use-play-all.ts";
import { MovingPicture } from "./moving-picture.tsx";
import type { SetPictures } from "./moving-pictures.ts";
import { usePictureStep } from "./use-picture-step.ts";

export interface WordStageProps {
  title: string;
  cards: readonly RowCard[];
  pictures: SetPictures;
  playAll: PlayAllHere;
  voice: Voice;
  audio: AudioPlayer;
  motion: RideMotion | undefined;
}

/**
 * Play all for a set with pictures: each word has the whole screen, with its picture as large as it fits. The
 * word sounds once and its picture moves with it, then it is the Learner's turn. A tap on the word plays it
 * once more and shows the second step of its picture. Stop, Escape and the end of the set lead back to the list.
 */
export function WordStage({
  title,
  cards,
  pictures,
  playAll,
  voice,
  audio,
  motion,
}: WordStageProps) {
  const { state, toggle, goTo, again, onHeard, onBroken } = playAll;
  const at = state.isOnStage ? state.at : undefined;
  const stop = useRef<HTMLButtonElement>(null);
  const [shown, setShown] = useState(0);
  if (at !== undefined && at.index !== shown) setShown(at.index);
  const card = cards[shown];
  const drawing = card === undefined ? undefined : pictures.drawings[card.id];
  const widest = Math.max(...cards.map(({ lines }) => lineWidth(lines[voice].syllables)));
  const hasClip = ({ lines }: RowCard) => lines[voice].clip !== undefined;
  const before = cards.findLastIndex((one, index) => index < shown && hasClip(one));
  const after = cards.findIndex((one, index) => index > shown && hasClip(one));
  const move = (index: number) => {
    if (index !== -1) goTo(index);
  };
  const press = (event: KeyboardEvent) => {
    const target = { ArrowLeft: before, ArrowUp: before, ArrowRight: after, ArrowDown: after };
    const { key } = event;
    if (!(key in target)) return;
    event.preventDefault();
    if (event.repeat) return;
    move(key === "ArrowLeft" || key === "ArrowUp" ? before : after);
  };

  return (
    <Dialog.Root
      open={at !== undefined}
      modal="trap-focus"
      onOpenChange={(isOpen) => {
        if (!isOpen && at !== undefined) toggle();
      }}
    >
      <Dialog.Portal>
        <Dialog.Popup
          initialFocus={stop}
          data-slot="word-stage"
          onKeyDown={press}
          className="fixed inset-0 z-50 flex flex-col overflow-y-auto overscroll-contain bg-card pt-[env(safe-area-inset-top,0px)] pr-[env(safe-area-inset-right,0px)] pl-[env(safe-area-inset-left,0px)] text-card-foreground transition-opacity duration-140 ease-settle outline-none data-ending-style:opacity-0 data-starting-style:opacity-0"
        >
          <div className="flex min-h-13 shrink-0 flex-wrap items-center justify-center gap-x-2 px-6 py-2 text-center text-ui-sm text-muted-foreground lg:text-ui-md">
            <Dialog.Title className="font-normal">{title}</Dialog.Title>
            <span className="whitespace-nowrap">
              {shown + 1} of {cards.length}
            </span>
          </div>
          {card !== undefined && drawing !== undefined && (
            <StageWord
              key={card.id}
              card={card}
              widest={widest}
              drawing={drawing}
              step={at?.step}
              turn={state.turn}
              voice={voice}
              audio={audio}
              motion={motion}
              onTap={again}
              onHeard={onHeard}
              onBroken={onBroken}
            />
          )}
          <div className="mx-auto flex w-full max-w-120 shrink-0 items-center gap-3 px-4 pt-3 pb-[max(20px,env(safe-area-inset-bottom,0px))]">
            <StepButton label="Word before" isOff={before === -1} onStep={() => move(before)}>
              <Chevron direction="back" className="size-7" />
            </StepButton>
            <PlayAllButton
              ref={stop}
              isOn
              onToggle={toggle}
              className="min-h-16 min-w-0 flex-1 gap-2 px-5 py-2 text-ui-lead-lg"
            />
            <StepButton label="Next word" isOff={after === -1} onStep={() => move(after)}>
              <Chevron direction="forward" className="size-7" />
            </StepButton>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

interface StageWordProps extends Pick<WordStageProps, "voice" | "audio" | "motion"> {
  card: RowCard;
  /** The width of the longest word of the set, in em. All words take the size at which that one fits. */
  widest: number;
  drawing: ComponentType;
  step: PlayAllPlace["step"] | undefined;
  turn: number;
  onTap: () => void;
  onHeard: () => void;
  onBroken: PlayAllHere["onBroken"];
}

function StageWord({
  card: { id, meaning, lines },
  widest,
  drawing,
  step,
  turn,
  voice,
  audio,
  motion,
  onTap,
  onHeard,
  onBroken,
}: StageWordProps) {
  const line = lines[voice];
  const [heard, setHeard] = useState(0);
  const playback = useClipPlayback({
    audio,
    url: line.clip?.url,
    autoPlay: step === "sounding",
    turn,
    onEnd: () => {
      setHeard((times) => times + 1);
      onHeard();
    },
    onBroken: step === undefined ? undefined : onBroken,
  });
  const ride = useBallRide({ playback, line, motion });
  const { width } = useStageWindow();
  const state = usePictureStep({ playback, isWaiting: step === "arriving", heard, motion });
  const isTurn = step === "turn";
  const isLarge = widest * phraseSizes.phrase.word <= width - sidePadding;
  return (
    <button
      type="button"
      data-practice=""
      data-picture={id}
      aria-label={rowLabel(meaning, line.syllables)}
      onClick={onTap}
      onKeyDown={ignoreHeldKey}
      className="stage-word"
    >
      <MovingPicture drawing={drawing} timing={line.clip?.timing} state={state} />
      <span className="flex w-full flex-col items-center gap-2 px-6">
        <span className="text-ui-xl font-medium text-balance">{meaning}</span>
        <ToneSyllables
          syllables={line.syllables}
          size={isLarge ? "phrase" : "long"}
          rows={1}
          ride={ride}
          ring={isTurn}
        />
        <span
          data-slot="your-turn"
          className={cn(
            "text-ui-md text-muted-foreground",
            isTurn ? "transition-opacity duration-140 ease-settle" : "invisible opacity-0",
          )}
        >
          Your turn: say it
        </span>
      </span>
    </button>
  );
}

const sidePadding = 48;

interface StepButtonProps {
  label: string;
  isOff: boolean;
  onStep: () => void;
  children: React.ReactNode;
}

/** It keeps the focus at the first and the last word, where it does nothing. */
function StepButton({ label, isOff, onStep, children }: StepButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-disabled={isOff || undefined}
      onClick={onStep}
      onKeyDown={ignoreHeldKey}
      className={cn(
        iconButtonClassName,
        "size-14 bg-secondary text-secondary-foreground",
        isOff && "opacity-40",
      )}
    >
      {children}
    </button>
  );
}
