import { cn } from "../../lib/utils.ts";
import { Drawing } from "./drawing.tsx";
import { geckoFiles, geckoSizes, wallThingFiles } from "./pictures/files.ts";

export type GeckoPlace = keyof typeof geckoFiles;

export type GeckoMood = keyof (typeof geckoFiles)[GeckoPlace];

/** What the story puts on the wall or in front of the door. Only one of them hangs on the knob: the oranges or the bags. */
export type WallThing = keyof typeof wallThingFiles;

export type GeckoProps = GeckoGround & {
  mood: GeckoMood;
  /** Puts the drawing into the page, where styles and scripts find its parts by `data-part`. */
  isMovable?: boolean;
  /** Without it he has the size and the corners he is drawn for. */
  className?: string;
};

export function Gecko({ place, mood, things = [], isMovable = false, className }: GeckoProps) {
  return (
    <Drawing
      key={place}
      file={geckoFiles[place][mood]}
      over={things.map((thing) => wallThingFiles[thing])}
      size={geckoSizes[place]}
      slot="gecko"
      className={cn(corners[place], className)}
      isMovable={isMovable}
    />
  );
}

export function isWallThing(thing: string): thing is WallThing {
  return thing in wallThingFiles;
}

type GeckoGround =
  | {
      place: "wall-small";
      /** Without them the wall is bare. They lie over it in this order. */
      things?: readonly WallThing[] | undefined;
    }
  | {
      /** `picture` is his round portrait, and `alone` has no ground. */
      place: Exclude<GeckoPlace, "wall-small">;
      things?: never;
    };

const corners = {
  wall: "rounded-[26px]",
  "wall-small": "rounded-[26px]",
  picture: "rounded-full",
  alone: "",
} as const satisfies Readonly<Record<GeckoPlace, string>>;
