import type { SpokenLine } from "@streetthai/content";
import { useLayoutEffect, useRef, type ComponentType } from "react";
import { ToneSyllables } from "../../../components/tone-syllables.tsx";
import type { BallRide } from "../../../ride/use-ball-ride.ts";
import { MovingPicture } from "./moving-picture.tsx";
import { slide } from "./steady-rows.ts";
import { usePictureStep, type PictureStepOptions } from "./use-picture-step.ts";

export interface OpenWordProps extends PictureStepOptions {
  /** The word that it shows, by which its styles find it. */
  word: string;
  drawing: ComponentType;
  line: SpokenLine;
  ride: BallRide;
}

/**
 * The open part of a word row: a picture as wide as the row, which does what the word means together with the
 * voice, and the word under it, larger. The word glides there from its place in the row, and the picture is uncovered as the rows below make
 * room, so that no word lies over it. All of it is only for
 * the eye, because the button of the row says the word.
 */
export function OpenWord({ word, drawing, line, ride, ...options }: OpenWordProps) {
  const state = usePictureStep(options);
  const large = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = large.current;
    const row = element?.closest('[data-slot="word-row"]');
    const small = row?.querySelector('.word-lanes-thai [data-slot="tone-syllables"]');
    const lanes = row?.querySelector(".word-lanes");
    if (!element || !row || !small || !lanes) return;
    const [from, to] = [small.getBoundingClientRect(), element.getBoundingClientRect()];
    const [x, y] = [from.left - to.left, from.top - to.top];
    slide(element, {
      transform: `translate(${x}px, ${y}px) scale(${from.height / to.height})`,
    });
    const hidden = row.getBoundingClientRect().height - lanes.getBoundingClientRect().height;
    const ground = (by: number) => ({ clipPath: `inset(0 0 ${by}px 0 round 20px)` });
    slide(row.querySelector(".word-row-fill"), ground(hidden), ground(0));
    const uncovered = (by: number) => ({ clipPath: `inset(-200px -20px ${by}px)` });
    slide(element.parentElement, uncovered(hidden), uncovered(0));
  }, []);
  return (
    <div aria-hidden="true" data-picture={word} className="open-word">
      <MovingPicture drawing={drawing} timing={line.clip?.timing} state={state} />
      <div ref={large} className="open-word-thai">
        <ToneSyllables syllables={line.syllables} size="long" ride={ride} ring={false} />
      </div>
    </div>
  );
}
