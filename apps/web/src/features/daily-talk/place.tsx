import { useState, type CSSProperties, type ReactNode } from "react";
import { prefersReducedMotion } from "../../lib/reduced-motion.ts";
import { Gecko, type GeckoMood } from "../street-pictures/gecko.tsx";
import {
  StreetPicture,
  type StreetPictureFormat,
  type StreetPictureName,
} from "../street-pictures/street-picture.tsx";
import { TalkStyles } from "./talk-styles.tsx";

/** A scene of the street, or the gecko on the wall. */
export type PlacePicture =
  | { readonly street: StreetSceneName; readonly gecko?: never }
  | { readonly gecko: GeckoMood; readonly street?: never };

export type StreetSceneName = {
  [Name in StreetPictureName]: "tile" extends StreetPictureFormat<Name> ? Name : never;
}[StreetPictureName];

/** What the camera shows of a picture. */
export interface PlaceView {
  /** 1 shows the whole width of the picture, and 2 half of it. */
  readonly zoom: number;
  /** The point of the picture to look at, from 0 at the left and the top to 1. The edges of the picture stay outside. */
  readonly x: number;
  readonly y: number;
  /** How high the picture stands on a phone of 844 px. On a smaller one it has the same share, and gives way to words. */
  readonly height: number;
}

export interface PlaceProps {
  picture: PlacePicture;
  /** Another view of the same picture moves the camera there. */
  view: PlaceView;
  /** What the picture tells, where the story needs it. Without it, it is only for the eye. */
  tells?: string | undefined;
  /** Puts the drawing into the page, where its parts can move. */
  isMovable?: boolean;
  /** What stands on the picture, such as a `TalkBar`. */
  children?: ReactNode;
}

/**
 * The place of the street where a talk happens, from edge to edge at the top of a `TalkScreen`. The camera moves over
 * one picture, and another picture comes from the right, as if the Learner walked there. Keep it mounted between two
 * screens, or nothing moves.
 */
export function Place({ picture, view, tells, isMovable = false, children }: PlaceProps) {
  const [here, setHere] = useState<Shot>({ id: 0, picture, view });
  const [left, setLeft] = useState<Shot>();
  const isAnother = nameOf(here.picture) !== nameOf(picture);
  if (isAnother) {
    setHere({ id: here.id + 1, picture, view });
    setLeft(prefersReducedMotion() ? undefined : here);
  } else if (here.view !== view) {
    setHere({ ...here, picture, view });
  }

  return (
    <div
      data-slot="place"
      className="talk-place relative min-h-24 shrink-[1000] grow-0 overflow-hidden"
      style={{ flexBasis: `${(view.height / phoneHeight) * 100}%` }}
    >
      <TalkStyles />
      {left !== undefined && (
        <ShotView
          key={left.id}
          shot={left}
          walks="out"
          isMovable={isMovable}
          onGone={() => setLeft(undefined)}
        />
      )}
      <ShotView
        key={here.id}
        shot={{ ...here, picture }}
        walks={here.id === 0 ? undefined : "in"}
        isMovable={isMovable}
        tells={tells}
      />
      {children}
    </div>
  );
}

interface Shot {
  readonly id: number;
  readonly picture: PlacePicture;
  readonly view: PlaceView;
}

interface ShotViewProps {
  shot: Shot;
  walks: "in" | "out" | undefined;
  isMovable: boolean;
  tells?: string | undefined;
  onGone?: () => void;
}

function ShotView({ shot: { picture, view }, walks, isMovable, tells, onGone }: ShotViewProps) {
  return (
    <div
      data-walks={walks}
      className="talk-shot absolute inset-0"
      {...(tells !== undefined && { role: "img", "aria-label": tells })}
      onAnimationEnd={onGone}
    >
      <div data-slot="place-camera" className="talk-camera" style={cameraStyle(picture, view)}>
        {picture.gecko === undefined ? (
          <StreetPicture
            name={picture.street}
            format="tile"
            isMovable={isMovable}
            className="size-full rounded-none"
          />
        ) : (
          <Gecko
            place="wall-small"
            mood={picture.gecko}
            isMovable={isMovable}
            className="size-full rounded-none"
          />
        )}
      </div>
    </div>
  );
}

type CameraStyle = CSSProperties & Readonly<Record<`--place-${string}`, number>>;

function cameraStyle({ gecko }: PlacePicture, { zoom, x, y }: PlaceView): CameraStyle {
  return {
    "--place-ratio": gecko === undefined ? 164 / 112 : 342 / 262,
    "--place-zoom": zoom,
    "--place-x": x,
    "--place-y": y,
  };
}

/** The gecko stays the same picture in every mood. */
function nameOf({ street }: PlacePicture): string {
  return street ?? "gecko";
}

const phoneHeight = 844;
