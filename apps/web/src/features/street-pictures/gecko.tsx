import { cn } from "../../lib/utils.ts";
import { Drawing } from "./drawing.tsx";
import { geckoFiles, geckoSizes } from "./pictures/files.ts";

export type GeckoPlace = keyof typeof geckoFiles;

export type GeckoMood = keyof (typeof geckoFiles)[GeckoPlace];

export interface GeckoProps {
  /** `picture` is his round portrait, and `alone` has no ground. */
  place: GeckoPlace;
  mood: GeckoMood;
  /** Puts the drawing into the page, where styles and scripts find its parts by `data-part`. */
  isMovable?: boolean;
  /** Without it he has the size and the corners he is drawn for. */
  className?: string;
}

export function Gecko({ place, mood, isMovable = false, className }: GeckoProps) {
  return (
    <Drawing
      key={place}
      file={geckoFiles[place][mood]}
      size={geckoSizes[place]}
      slot="gecko"
      className={cn(corners[place], className)}
      isMovable={isMovable}
    />
  );
}

const corners = {
  wall: "rounded-[26px]",
  "wall-small": "rounded-[26px]",
  picture: "rounded-full",
  alone: "",
} as const satisfies Readonly<Record<GeckoPlace, string>>;
