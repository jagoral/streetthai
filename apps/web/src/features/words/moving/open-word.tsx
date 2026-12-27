import type { ClipTiming, SpokenLine } from "@streetthai/content";
import { useLayoutEffect, useRef, type ComponentType, type CSSProperties } from "react";
import { ToneSyllables } from "../../../components/tone-syllables.tsx";
import type { BallRide } from "../../../ride/use-ball-ride.ts";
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
 * voice, and the word under it, larger. The word glides there from its place in the row. All of it is only for
 * the eye, because the button of the row says the word.
 */
export function OpenWord({ word, drawing: Drawing, line, ride, ...options }: OpenWordProps) {
  const { step, next } = usePictureStep(options);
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
    slide(row.querySelector(".word-row-fill"), {
      clipPath: `inset(0 0 ${hidden}px 0 round 20px)`,
    });
  }, []);
  return (
    <div aria-hidden="true" data-picture={word} className="open-word">
      <div
        data-slot="moving-picture"
        data-step={step}
        data-next={next}
        className="moving-picture"
        style={voiceTimes(line.clip?.timing)}
      >
        <svg viewBox="0 -86 166 86" className="moving-drawing">
          <Drawing />
        </svg>
      </div>
      <div ref={large} className="open-word-thai">
        <ToneSyllables syllables={line.syllables} size="long" ride={ride} ring={false} />
      </div>
    </div>
  );
}

interface VoiceTimes extends CSSProperties {
  "--voice-at": string;
  "--voice-for": string;
}

function voiceTimes(timing: ClipTiming | undefined): VoiceTimes | undefined {
  const [start, end] = [timing?.starts[0], timing?.ends.at(-1)];
  if (start === undefined || end === undefined) return undefined;
  return { "--voice-at": `${start}s`, "--voice-for": `${end - start}s` };
}
