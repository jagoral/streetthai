import { useState, type CSSProperties, type ReactNode } from "react";
import { prefersReducedMotion } from "../../lib/reduced-motion.ts";
import { cn } from "../../lib/utils.ts";
import { Gecko, type GeckoMood, type WallThing } from "../street-pictures/gecko.tsx";
import {
  StreetPicture,
  type StreetPictureFormat,
  type StreetPictureName,
  type StreetThing,
} from "../street-pictures/street-picture.tsx";
import { cameraTime } from "./talk-classes.ts";

export type PlacePicture =
  | StreetScene[StreetSceneName]
  | {
      readonly gecko: GeckoMood;
      /** What the story puts on the wall behind him. Without it the wall is bare. */
      readonly things?: readonly WallThing[];
      readonly street?: never;
      readonly isEvening?: never;
    };

/** A picture of the street, with what it can have. */
export type StreetScene = {
  readonly [Name in StreetSceneName]: {
    readonly street: Name;
    /** What the story puts there. Without it the street is as it always is. */
    readonly things?: readonly StreetThing<Name>[];
    /** It is late in the story, so the picture shows the evening, also on a light page. */
    readonly isEvening?: boolean;
    readonly gecko?: never;
  };
};

export type StreetSceneName = {
  [Name in StreetPictureName]: "tile" extends StreetPictureFormat<Name> ? Name : never;
}[StreetPictureName];

/** What the camera shows of a picture. */
export interface PlaceView {
  /** 1 shows the whole width of the picture, and 2 half of it. A frame that is too high for that shows less. */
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
  /** Shows the picture at night in both themes. */
  isDark?: boolean;
  /** What stands in the picture and moves with its camera, in the coordinates of the picture. */
  inside?: ReactNode;
  /** What stands on the picture, such as a `TalkBar`. */
  children?: ReactNode;
}

/**
 * The place of the street where a talk happens, from edge to edge at the top of a `TalkScreen`. The camera moves over
 * one picture, and another picture comes from the right, as if the Learner walked there. Keep it mounted between two
 * screens, or nothing moves.
 */
export function Place({
  picture,
  view,
  tells,
  isMovable = false,
  isDark = false,
  inside,
  children,
}: PlaceProps) {
  const [here, setHere] = useState<Shot>({ id: 0, picture, view });
  const [left, setLeft] = useState<Shot>();
  const isAnother = sceneOf(here.picture) !== sceneOf(picture);
  if (isAnother) {
    setHere({ id: here.id + 1, picture, view });
    setLeft(prefersReducedMotion() ? undefined : here);
  } else if (here.view !== view || here.picture !== picture) {
    setHere({ ...here, picture, view });
  }

  return (
    <div
      data-slot="place"
      className={cn(
        "relative min-h-24 shrink-[1000] grow-0 overflow-hidden [container-type:size]",
        isDark && "dark",
      )}
      style={{ flexBasis: `${(view.height / phoneHeight) * 100}%` }}
    >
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
        shot={here}
        walks={here.id === 0 ? undefined : "in"}
        isMovable={isMovable}
        tells={tells}
        inside={inside}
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
  inside?: ReactNode;
  onGone?: () => void;
}

function ShotView({
  shot: { picture, view },
  walks,
  isMovable,
  tells,
  inside,
  onGone,
}: ShotViewProps) {
  return (
    <div
      data-slot="place-shot"
      className={cn(
        "absolute inset-0",
        walks !== undefined && cn("motion-safe:transition-[translate]", cameraTime),
        walks === "in" && "motion-safe:starting:[translate:100%_0]",
        walks === "out" && "[translate:-100%_0]",
      )}
      {...(tells !== undefined && { role: "img", "aria-label": tells })}
      onTransitionEnd={({ target, currentTarget }) => target === currentTarget && onGone?.()}
    >
      <div
        data-slot="place-camera"
        className={cn(
          "absolute top-0 left-0 w-full origin-top-left motion-safe:transition-[scale,translate]",
          cameraTime,
        )}
        style={cameraStyle(picture, view)}
      >
        {picture.gecko === undefined ? (
          <StreetPicture
            name={picture.street}
            format="tile"
            things={picture.things}
            isEvening={picture.isEvening}
            isMovable={isMovable}
            className="size-full rounded-none"
          />
        ) : (
          <Gecko
            place="wall-small"
            mood={picture.gecko}
            things={picture.things}
            isMovable={isMovable}
            className="size-full rounded-none"
          />
        )}
        {inside}
      </div>
    </div>
  );
}

function cameraStyle({ gecko }: PlacePicture, { zoom, x, y }: PlaceView): CSSProperties {
  const ratio = gecko === undefined ? 164 / 112 : 342 / 262;
  const scale = `max(${zoom}, ${ratio} * tan(atan2(100cqh, 100cqw)))`;
  const across = `clamp(100cqw - 100cqw * ${scale}, 50cqw - ${x * 100}cqw * ${scale}, 0px)`;
  const high = 100 / ratio;
  const down = `clamp(100cqh - ${high}cqw * ${scale}, 58cqh - ${y * high}cqw * ${scale}, 0px)`;
  return { aspectRatio: ratio, scale, translate: `${across} ${down}` };
}

function sceneOf({ street }: PlacePicture): string {
  return street ?? "gecko";
}

const phoneHeight = 844;
