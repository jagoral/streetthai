import { cn } from "../../lib/utils.ts";
import { dishPictureFiles } from "../food/pictures/files.ts";
import { streetPictureFiles, streetPictureSizes } from "../street-pictures/pictures/files.ts";

export interface DayPictureProps {
  /** As the diary has it: `days/sea`, `food/noodles`, `dish/pad-thai` or `ploy/lunch-two`. */
  name: string;
  /** The id of its day, where the picture flies to another screen: `dayTravel`. */
  travels?: string;
  /** Its place is taller than it is wide. A day then shows all of itself, with more wall above and more ground below. */
  isTall?: boolean;
  /** Its size and its corners. It fills them, and what does not fit stays outside. */
  className?: string;
}

/**
 * A picture of the diary at any size. It is only for the eye, because the words beside it say what it shows. One that
 * the app does not know any more leaves its place in grey.
 */
export function DayPicture({ name, travels, isTall = false, className }: DayPictureProps) {
  const drawn = drawingOf(name);
  return (
    <svg
      aria-hidden="true"
      data-slot="day-picture"
      data-picture={name}
      data-travels={travels}
      viewBox={drawn?.box ?? "0 0 72 64"}
      preserveAspectRatio={`xMidYMid ${isTall && drawn?.goesOn === true ? "meet" : "slice"}`}
      className={cn("block shrink-0 bg-muted", className)}
    >
      {drawn !== undefined && <use href={drawn.href} {...drawn.at} />}
    </svg>
  );
}

interface DrawnPicture {
  readonly href: string;
  readonly box: string;
  /** Its wall and its ground go on outside of its box. */
  readonly goesOn?: boolean;
  readonly at?: Readonly<Record<"x" | "y" | "width" | "height", number>>;
}

function drawingOf(name: string): DrawnPicture | undefined {
  const dish = dishes.get(name);
  if (dish !== undefined) {
    return {
      href: `${dish}#large`,
      box: "0 0 288 256",
      at: { x: 44, y: 28, width: 200, height: 200 },
    };
  }
  const formats = streetPictures.get(name);
  const format = formatsInOrder.find((one) => formats?.[one] !== undefined);
  if (format === undefined) return undefined;
  const { width, height } = streetPictureSizes[format];
  return {
    href: `${formats?.[format]}#picture`,
    box: `0 0 ${width} ${height}`,
    goesOn: format === "small-72",
  };
}

type Format = keyof typeof streetPictureSizes;

const formatsInOrder = ["small-72", "food-104", "wide"] as const satisfies readonly Format[];

const streetPictures: ReadonlyMap<string, Partial<Record<Format, string>>> = new Map(
  Object.entries(streetPictureFiles),
);

const dishes: ReadonlyMap<string, string> = new Map(
  Object.entries(dishPictureFiles).map(([slug, file]) => [`dish/${slug}`, file]),
);
