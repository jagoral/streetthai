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
import { cameraStyle, geckoRatio, type PlaceView } from "./place-view.ts";
import { cameraTime, nightClassName } from "./talk-classes.ts";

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

export interface PlaceProps {
  picture: PlacePicture;
  /** Another view of the same picture moves the camera there. */
  view: PlaceView;
  /** What the picture tells, where the story needs it. Without it, it is only for the eye. */
  tells?: string | undefined;
  /** Puts the drawing into the page, where its parts can move. */
  isMovable?: boolean;
  /** It is night on the picture, and on what stands on it, in both themes. */
  isNight?: boolean;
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
  isNight = false,
  inside,
  children,
}: PlaceProps) {
  const [here, setHere] = useState<Shot>({ id: 0, picture, view, isMovable });
  const [left, setLeft] = useState<Shot>();
  const isAnother = sceneOf(here.picture) !== sceneOf(picture);
  if (isAnother) {
    setHere({ id: here.id + 1, picture, view, isMovable });
    setLeft(prefersReducedMotion() ? undefined : here);
  } else if (here.view !== view || here.picture !== picture || here.isMovable !== isMovable) {
    setHere({ ...here, picture, view, isMovable });
  }

  return (
    <div
      data-slot="place"
      className={cn(
        "relative min-h-24 shrink-[1000] grow-0 overflow-hidden [container-type:size]",
        isNight && nightClassName,
      )}
      style={{ flexBasis: `${(view.height / phoneHeight) * 100}%` }}
    >
      {left !== undefined && (
        <ShotView key={left.id} shot={left} walks="out" onGone={() => setLeft(undefined)} />
      )}
      <ShotView
        key={here.id}
        shot={here}
        walks={here.id === 0 ? undefined : "in"}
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
  /** A picture that leaves keeps its parts where they have moved to. */
  readonly isMovable: boolean;
}

interface ShotViewProps {
  shot: Shot;
  walks: "in" | "out" | undefined;
  tells?: string | undefined;
  inside?: ReactNode;
  onGone?: () => void;
}

function ShotView({
  shot: { picture, view, isMovable },
  walks,
  tells,
  inside,
  onGone,
}: ShotViewProps) {
  const lowStyle = view.low && inLowFrame(cameraOn(picture, { ...view.low, height: view.height }));
  return (
    <div
      data-slot="place-shot"
      className={cn(
        "absolute inset-0 overflow-hidden",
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
          lowStyle !== undefined &&
            "[@container_(height<165px)]:[scale:var(--low-scale)]! [@container_(height<165px)]:[translate:var(--low-translate)]!",
        )}
        style={{ ...cameraOn(picture, view), ...lowStyle }}
      >
        {picture.gecko === undefined ? (
          <StreetPicture
            name={picture.street}
            format="tile"
            things={picture.things}
            isEvening={picture.isEvening}
            isMovable={isMovable}
            className="size-full overflow-visible rounded-none"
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
        {view.isWhole && picture.gecko !== undefined && <WallAbove />}
        {view.wholeFrom !== undefined && picture.gecko !== undefined && <WallBeside />}
        {inside}
      </div>
    </div>
  );
}

function cameraOn({ gecko }: PlacePicture, view: PlaceView): CSSProperties {
  return gecko === undefined
    ? cameraStyle(164 / 112, view, { goesOnOutside: true })
    : cameraStyle(geckoRatio, view);
}

function inLowFrame({ scale, translate }: CSSProperties): Record<`--low-${string}`, unknown> {
  return { "--low-scale": scale, "--low-translate": translate };
}

/** More of the gecko's wall, and the cord of his lamp, for a frame that is higher than his picture. */
function WallAbove() {
  return (
    <svg
      aria-hidden="true"
      data-slot="wall-above"
      viewBox="0 0 342 262"
      className="absolute inset-x-0 -top-full size-full translate-y-px"
    >
      <path
        d="M0 0H342V262H0Z"
        className="fill-(--wall) [--wall:var(--street-day,#e0e9f5)var(--street-night,#173e55)]"
      />
      <path
        d="M202 0H206V262H202Z"
        className="fill-(--cord) [--cord:var(--street-day,#35506f)var(--street-night,#0f2639)]"
      />
    </svg>
  );
}

/** More of the gecko's wall and his floor at the left, for a frame that is so low that the camera steps back. */
function WallBeside() {
  return (
    <svg
      aria-hidden="true"
      data-slot="wall-beside"
      viewBox="0 0 342 262"
      className="absolute inset-y-0 -left-full size-full translate-x-px"
    >
      <path
        d="M0 0H342V238.5H0Z"
        className="fill-(--wall) [--wall:var(--street-day,#e0e9f5)var(--street-night,#173e55)]"
      />
      <path
        d="M0 238H342V262H0Z"
        className="fill-(--floor) [--floor:var(--street-day,#c9d7ea)var(--street-night,#28566b)]"
      />
    </svg>
  );
}

function sceneOf({ street }: PlacePicture): string {
  return street ?? "gecko";
}

const phoneHeight = 844;
