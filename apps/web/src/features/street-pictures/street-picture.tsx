import { cn } from "../../lib/utils.ts";
import { Drawing } from "./drawing.tsx";
import { streetPictureFiles, streetPictureSizes } from "./pictures/files.ts";

export type StreetPictureName = keyof typeof streetPictureFiles;

export type StreetPictureFormat<Name extends StreetPictureName> = keyof typeof streetPictureSizes &
  keyof (typeof streetPictureFiles)[Name];

export interface StreetPictureProps<Name extends StreetPictureName> {
  name: Name;
  format: StreetPictureFormat<Name>;
  /** Puts the drawing into the page, where styles and scripts find its parts by `data-part`. */
  isMovable?: boolean;
  /** Without it the picture has the size and the corners it is drawn for. */
  className?: string;
}

export function StreetPicture<Name extends StreetPictureName>({
  name,
  format,
  isMovable = false,
  className,
}: StreetPictureProps<Name>) {
  return (
    <Drawing
      key={name}
      file={files[name][format]}
      size={streetPictureSizes[format]}
      slot="street-picture"
      className={cn(corners[format], className)}
      isMovable={isMovable}
    />
  );
}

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
