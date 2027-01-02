import { cameraStyle, geckoRatio, type PlaceView } from "../daily-talk/place-view.ts";
import { Drawing } from "../street-pictures/drawing.tsx";
import asleep from "../street-pictures/pictures/gecko-wall-small-asleep.svg?url&no-inline";

/** The gecko sleeps on his wall until the phone has read what it knows. This needs no other picture. */
export function GeckoAtFirst() {
  return (
    <div className="absolute inset-0 overflow-hidden [container-type:size]">
      <div
        className="absolute top-0 left-0 w-full origin-top-left"
        style={cameraStyle(geckoRatio, wallView)}
      >
        <Drawing
          file={asleep}
          size={{ width: 342, height: 262 }}
          slot="gecko"
          isMovable={false}
          className="size-full"
        />
      </div>
    </div>
  );
}

/** The gecko in the middle, also in the tall picture of a laptop. It fills its frame on every phone. */
export const wallView: PlaceView = { zoom: 1.12, x: 0.42, y: 0.46, height: 844 };
