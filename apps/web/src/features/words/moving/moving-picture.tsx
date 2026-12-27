import type { ClipTiming } from "@streetthai/content";
import type { ComponentType, CSSProperties } from "react";
import type { PictureState } from "./use-picture-step.ts";

export interface MovingPictureProps {
  drawing: ComponentType;
  /** When the voice of the clip is heard, which the movement follows. */
  timing: ClipTiming | undefined;
  state: PictureState;
}

/** A drawing that does what its word means. Its styles find it by `data-picture` on an element around it. */
export function MovingPicture({
  drawing: Drawing,
  timing,
  state: { step, next },
}: MovingPictureProps) {
  return (
    <div
      data-slot="moving-picture"
      data-step={step}
      data-next={next}
      className="moving-picture"
      style={voiceTimes(timing)}
    >
      <svg viewBox="0 -86 166 86" className="moving-drawing">
        <Drawing />
      </svg>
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
