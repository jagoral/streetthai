import type { SpokenLine } from "@streetthai/content";
import { useLayoutEffect, useRef, type ComponentType, type ReactNode } from "react";
import { ToneSyllables } from "../../../components/tone-syllables.tsx";
import type { BallRide } from "../../../ride/use-ball-ride.ts";
import { MovingPicture } from "./moving-picture.tsx";
import styles from "./open-word.css?inline";
import { slide } from "./steady-rows.ts";
import { usePictureStep, type PictureStepOptions } from "./use-picture-step.ts";

export interface OpenWordProps extends PictureStepOptions {
  /** The word that it shows, by which its styles find it. */
  word: string;
  /** What the word means, when its set has pictures. */
  drawing: ComponentType | undefined;
  line: SpokenLine;
  ride: BallRide;
  /** What stands under the word, for everybody. */
  children?: ReactNode;
}

/**
 * The open part of a word row: a picture as wide as the row, which does what the word means together with the
 * voice, and the word under it, larger. The word glides there from its place in the row, and the picture is uncovered as the rows below make
 * room, so that no word lies over it. Picture and word are
 * only for the eye, because the button of the row says the word. A word without a picture opens in the same way.
 */
export function OpenWord({ word, drawing, line, ride, children, ...options }: OpenWordProps) {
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
    slide(element.closest(".open-word"), uncovered(hidden), uncovered(0));
  }, []);
  return (
    <div data-picture={word} className="open-word">
      <OpenWordStyles />
      <div aria-hidden="true" className="open-word-seen">
        {drawing !== undefined && (
          <MovingPicture drawing={drawing} timing={line.clip?.timing} state={state} />
        )}
        <div ref={large} className="open-word-thai">
          <ToneSyllables syllables={line.syllables} size="long" ride={ride} ring={false} />
        </div>
      </div>
      {children}
    </div>
  );
}

/** The styles of an open word and of the lines under it, for each place that shows such lines. */
export function OpenWordStyles() {
  return (
    <style href="open-word" precedence="moving">
      {styles}
    </style>
  );
}
