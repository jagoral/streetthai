import { cn } from "../../lib/utils.ts";
import { Drawing } from "./drawing.tsx";
import { streetPictureFiles, streetPictureSizes, streetThingFiles } from "./pictures/files.ts";

export type StreetPictureName = keyof typeof streetPictureFiles;

export type StreetPictureFormat<Name extends StreetPictureName> = keyof typeof streetPictureSizes &
  keyof (typeof streetPictureFiles)[Name];

/** What the story may put into this picture, such as the brown box at the corner. Most pictures have nothing. */
export type StreetThing<Name extends StreetPictureName> = Name extends keyof typeof streetThingFiles
  ? keyof (typeof streetThingFiles)[Name]
  : never;

export type StreetPictureProps<Name extends StreetPictureName> = {
  name: Name;
  /** Shows the picture in the evening, as the dark theme always does. Every picture can. */
  isEvening?: boolean | undefined;
  /** Puts the drawing into the page, where styles and scripts find its parts by `data-part`. */
  isMovable?: boolean;
  /** Without it the picture has the size and the corners it is drawn for. */
  className?: string;
} & (
  | { format: StreetPictureFormat<Name>; things?: never }
  | {
      format: StreetPictureFormat<Name> & "tile";
      /** Without them the street is as it always is. What stands in front lies on top, in any order. */
      things: readonly StreetThing<Name>[] | undefined;
    }
);

export function StreetPicture<Name extends StreetPictureName>({
  name,
  format,
  things = [],
  isEvening = false,
  isMovable = false,
  className,
}: StreetPictureProps<Name>) {
  return (
    <Drawing
      key={name}
      file={files[name][format]}
      over={filesOfThings(name, things)}
      size={streetPictureSizes[format]}
      slot="street-picture"
      className={cn(corners[format], className)}
      isMovable={isMovable}
      isEvening={isEvening}
    />
  );
}

/** Whether this picture has such a thing. */
export function isStreetThing(name: StreetPictureName, thing: string): boolean {
  return thing in (thingFiles[name] ?? {});
}

function filesOfThings(name: StreetPictureName, things: readonly string[]): readonly string[] {
  const fromBackToFront = Object.entries(thingFiles[name] ?? {});
  return fromBackToFront.flatMap(([thing, file]) => (things.includes(thing) ? [file] : []));
}

const thingFiles: {
  readonly [Name in StreetPictureName]?: Readonly<Record<string, string>>;
} = streetThingFiles;

const files: {
  readonly [Name in StreetPictureName]: Readonly<Record<StreetPictureFormat<Name>, string>>;
} = streetPictureFiles;

const corners = {
  tile: "rounded-[20px]",
  wide: "rounded-[26px]",
  "round-56": "rounded-full",
  "round-40": "rounded-full",
  "food-104": "rounded-[22px]",
  "food-72": "rounded-[22px]",
  "food-44": "rounded-[12px]",
  "small-72": "rounded-[12px]",
  "small-44": "rounded-[12px]",
} as const satisfies Readonly<Record<keyof typeof streetPictureSizes, string>>;
