import type { ComponentType } from "react";
import { usePictureStep, type PictureStepOptions } from "./use-picture-step.ts";

export interface MovingPictureProps extends PictureStepOptions {
  drawing: ComponentType;
}

/**
 * The picture at the end of the row that played last. It does what the word means. It is only for the eye,
 * takes the room that the word leaves, and shows nothing where that is too little.
 */
export function MovingPicture({ drawing: Drawing, ...options }: MovingPictureProps) {
  const { state, picture } = usePictureStep(options);
  return (
    <span aria-hidden="true" className="moving-picture-room">
      {state !== undefined && (
        <span
          ref={picture}
          data-slot="moving-picture"
          data-step={state.step}
          data-stands={state.stands || undefined}
          className="moving-picture"
        >
          <svg viewBox="0 -86 166 86" className="moving-drawing">
            <Drawing />
          </svg>
        </span>
      )}
    </span>
  );
}
