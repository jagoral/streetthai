import type { Voice } from "@streetthai/content";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import type { AudioPlayer } from "../../../audio/audio-player.ts";
import { iconButtonClassName } from "../../../components/action-class.ts";
import { Chevron } from "../../../components/chevron.tsx";
import { ToneSyllables } from "../../../components/tone-syllables.tsx";
import { useBallRide } from "../../../ride/use-ball-ride.ts";
import type { RowCard } from "../../phrases/phrase-row.tsx";
import { voiceTimes } from "../moving/moving-picture.tsx";
import type { SetPictures } from "../moving/moving-pictures.ts";
import { PlayAllButton } from "../play-all-button.tsx";
import { useStageStep } from "./use-stage-step.ts";

export interface WordStageProps {
  cards: readonly RowCard[];
  pictures: SetPictures;
  voice: Voice;
  audio: AudioPlayer;
  start: number;
  isShowAtStart: boolean;
  title: string;
  onClose: (id: string | undefined) => void;
}

/** One word of a set on its own stage: the picture as wide as the screen, and the word under it. */
export function WordStage({
  cards,
  pictures,
  voice,
  audio,
  start,
  isShowAtStart,
  title,
  onClose,
}: WordStageProps) {
  const [index, setIndex] = useState(start);
  const [isShow, setIsShow] = useState(isShowAtStart);
  const [place] = useState(placeOfStage);
  const frame = useRef<HTMLDivElement>(null);
  const last = cards.length - 1;
  const card = cards[index];
  const go = useCallback(
    (by: number) => setIndex((at) => Math.min(last, Math.max(0, at + by))),
    [last],
  );
  const onDone = useCallback(() => {
    if (index === last) setIsShow(false);
    else setIndex(index + 1);
  }, [index, last]);
  const close = useCallback(() => onClose(card?.id), [card, onClose]);
  useEffect(() => {
    frame.current?.focus({ preventScroll: true });
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, []);
  if (card === undefined) return null;
  return createPortal(
    <div
      ref={frame}
      role="dialog"
      aria-label={title}
      tabIndex={-1}
      className="word-stage"
      style={place}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === "Escape") close();
        if (event.key === "ArrowRight" || event.key === "ArrowDown") go(1);
        if (event.key === "ArrowLeft" || event.key === "ArrowUp") go(-1);
      }}
    >
      <div className="flex items-center justify-between px-3 pt-[max(12px,env(safe-area-inset-top))]">
        <button
          type="button"
          onClick={close}
          aria-label="Back to the list"
          className={iconButtonClassName}
        >
          <Chevron direction="back" className="size-5.5" />
        </button>
        <span className="text-ui-sm text-muted-foreground">
          {index + 1} of {cards.length}
        </span>
        <span className="size-11" />
      </div>
      <StageWord
        key={card.id}
        card={card}
        pictures={pictures}
        voice={voice}
        audio={audio}
        isShow={isShow}
        onDone={onDone}
      />
      <div className="flex items-center gap-2 px-6 pb-8 lg:mx-auto lg:w-110">
        <button
          type="button"
          aria-label="Word before"
          disabled={index === 0}
          onClick={() => go(-1)}
          className={`${iconButtonClassName} disabled:opacity-25`}
        >
          <Chevron direction="back" className="size-5.5" />
        </button>
        <PlayAllButton
          isOn={isShow}
          isWaiting={false}
          onToggle={() => {
            if (!isShow && index === last) setIndex(0);
            setIsShow(!isShow);
          }}
          className="min-h-16 flex-1 gap-2 px-5 py-2 text-ui-lead-lg"
        />
        <button
          type="button"
          aria-label="Next word"
          disabled={index === last}
          onClick={() => go(1)}
          className={`${iconButtonClassName} disabled:opacity-25`}
        >
          <Chevron direction="forward" className="size-5.5" />
        </button>
      </div>
    </div>,
    document.body,
  );
}

interface StageWordProps extends Pick<WordStageProps, "pictures" | "voice" | "audio"> {
  card: RowCard;
  isShow: boolean;
  onDone: () => void;
}

function StageWord({
  card: { id, meaning, lines },
  pictures,
  voice,
  audio,
  isShow,
  onDone,
}: StageWordProps) {
  const line = lines[voice];
  const { state, playback, tap } = useStageStep({ audio, url: line.clip?.url, isShow, onDone });
  const ride = useBallRide({ playback, line });
  const Drawing = pictures.drawings[id];
  return (
    <button type="button" aria-label={`Play “${meaning}”`} onClick={tap} className="stage-word">
      <span
        data-slot="moving-picture"
        data-step={state.step}
        data-next={state.next}
        className="big-picture"
        style={voiceTimes(line.clip?.timing)}
      >
        <svg viewBox="0 -86 166 86" className="moving-drawing">
          {Drawing !== undefined && <Drawing />}
        </svg>
      </span>
      <span className="stage-word-text">
        <span className="text-ui-xl font-medium">{meaning}</span>
        <ToneSyllables syllables={line.syllables} size="phrase" ride={ride} ring={false} />
      </span>
    </button>
  );
}

/** The whole phone, or the stage beside the list on a laptop. */
function placeOfStage(): CSSProperties {
  const stage = document.querySelector("[data-ride-scroller]")?.getBoundingClientRect();
  if (stage === undefined || window.innerWidth < 1024) return { inset: 0 };
  return { left: stage.left, top: stage.top, width: stage.width, height: stage.height };
}
