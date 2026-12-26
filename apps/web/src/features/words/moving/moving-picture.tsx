import type { ClipTiming } from "@streetthai/content";
import type { ComponentType, CSSProperties } from "react";
import { usePictureStep, type PictureStepOptions } from "./use-picture-step.ts";

export interface MovingPictureProps extends PictureStepOptions {
  drawing: ComponentType;
  /** When the voice is heard within its clip. The picture moves as long as the word lasts. */
  timing: ClipTiming | undefined;
}

/**
 * The picture at the end of the row that played last. It does what the word means. It is only for the eye,
 * takes the room that the word leaves, and shows nothing where that is too little.
 */
export function MovingPicture({ drawing: Drawing, timing, ...options }: MovingPictureProps) {
  const state = usePictureStep(options);
  return (
    <span aria-hidden="true" className="moving-picture-room">
      {state !== undefined && (
        <span
          data-slot="moving-picture"
          data-step={state.step}
          data-next={state.next}
          className="moving-picture"
          style={voiceTimes(timing)}
        >
          <svg key={state.round} viewBox="0 -86 166 86" className="moving-drawing">
            <Drawing />
          </svg>
        </span>
      )}
    </span>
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
