import type { SpokenLine } from "@streetthai/content";
import { useEffect, useLayoutEffect, useRef, type ComponentType } from "react";
import type { ClipPlayback } from "../../../audio/use-clip-playback.ts";
import { ToneSyllables } from "../../../components/tone-syllables.tsx";
import type { RideMotion } from "../../../ride/ride-motion.ts";
import type { BallRide } from "../../../ride/use-ball-ride.ts";
import { voiceTimes } from "../moving/moving-picture.tsx";
import { usePictureStep } from "../moving/use-picture-step.ts";

export interface OpenRowProps {
  drawing: ComponentType;
  line: SpokenLine;
  playback: ClipPlayback;
  heard: number;
  ride: BallRide;
  motion: RideMotion | undefined;
  isOpen: boolean;
  onOpen: () => void;
}

/** The open part of a word row: the picture over the whole width, and under it the word, large. */
export function OpenRow({
  drawing: Drawing,
  line,
  playback,
  heard,
  ride,
  motion,
  isOpen,
  onOpen,
}: OpenRowProps) {
  const state = usePictureStep({ playback, heard, motion, stays: true });
  const word = useRef<HTMLDivElement>(null);
  const isThere = state !== undefined;
  useEffect(() => {
    if (isThere) onOpen();
  }, [isThere, onOpen]);
  useLayoutEffect(() => {
    const element = word.current;
    const row = element?.closest("li");
    const small = row?.querySelector('.word-lanes-thai [data-slot="tone-syllables"]');
    const large = element?.firstElementChild;
    if (!isOpen || !row || !small || !large || !element) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const [from, to] = [small.getBoundingClientRect(), large.getBoundingClientRect()];
    const scale = from.height / to.height;
    element.animate(
      [
        {
          transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${scale})`,
        },
        { transform: "none" },
      ],
      { duration: 340, easing: "cubic-bezier(0.32, 0.72, 0, 1)" },
    );
    const closed = row.querySelector(".word-lanes")?.getBoundingClientRect().height ?? 0;
    row
      .querySelector(".word-row-fill")
      ?.animate(
        [
          { clipPath: `inset(0 0 ${row.getBoundingClientRect().height - closed}px 0 round 20px)` },
          { clipPath: "inset(0 round 20px)" },
        ],
        { duration: 340, easing: "cubic-bezier(0.32, 0.72, 0, 1)" },
      );
  }, [isOpen]);
  if (!isOpen || state === undefined) return null;
  return (
    <div aria-hidden="true" className="big-open">
      <div
        data-slot="moving-picture"
        data-step={state.step}
        data-next={state.next}
        className="big-picture"
        style={voiceTimes(line.clip?.timing)}
      >
        <svg viewBox="0 -86 166 86" className="moving-drawing">
          <Drawing />
        </svg>
      </div>
      <div ref={word} className="big-word">
        <ToneSyllables syllables={line.syllables} size="long" ride={ride} ring={false} />
      </div>
    </div>
  );
}
