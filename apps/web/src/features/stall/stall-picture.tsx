import { cn } from "../../lib/utils.ts";
import { dishPictureFiles } from "../food/pictures/files.ts";

export interface StallPictureProps {
  /** The dishes whose pictures stand on the counter, so that a drink that is gone is missing here too. */
  drinks: readonly string[];
  /** Its size and corners. */
  className: string;
}

/** The drinks stall: the cart of the Topic "Street food" with the drinks that it sells. It is only for the eye. */
export function StallPicture({ drinks, className }: StallPictureProps) {
  return (
    <svg
      aria-hidden="true"
      data-slot="stall-picture"
      viewBox="0 0 160 160"
      className={cn("shrink-0", className)}
    >
      <rect width="160" height="160" fill="var(--picture-rose)" />
      <rect y="128" width="160" height="32" fill="var(--picture-rose2)" />
      <ellipse cx="80" cy="146" rx="60" ry="4.5" fill="var(--picture-rose3)" />
      <rect x="77" y="40" width="5" height="60" fill="var(--picture-k2)" />
      <path
        d="M14 46C18 20 46 10 80 10S142 20 146 46C140 41 131 41 124 46C117 41 105 41 97 46C91 41 69 41 63 46C55 41 43 41 36 46C29 41 20 41 14 46Z"
        fill="#6f8f35"
      />
      <path
        d="M80 10C60 14 40 24 36 46C43 41 55 41 63 46C63 28 70 15 80 10ZM80 10C100 14 120 24 124 46C117 41 105 41 97 46C97 28 90 15 80 10Z"
        fill="#f1f5d8"
      />
      <path
        d="M80 10C114 10 142 20 146 46C140 41 131 41 124 46C120 24 100 14 80 10Z"
        fill="#4f621a"
      />
      <circle cx="80" cy="9.5" r="3" fill="#4f621a" />
      {places.map((x, at) => {
        const file = dishPictureFiles[drinks[at] ?? ""];
        return (
          file !== undefined && (
            <svg key={x} x={x} y="50" width="52" height="52">
              <use href={`${file}#small`} />
            </svg>
          )
        );
      })}
      <rect x="12" y="98" width="136" height="8" fill="#ffd83d" rx="3" />
      <path d="M18 106H142L139 132H21Z" fill="#e2583e" />
      <path d="M124 106H142L139 132H121Z" fill="#b83f2c" />
      <rect x="30" y="112" width="40" height="14" fill="#f58a70" rx="2.5" />
      <rect x="82" y="112" width="32" height="14" fill="#f58a70" rx="2.5" />
      {wheels.map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy="132" r="14" fill="var(--picture-k)" />
          <circle cx={cx} cy="132" r="8.5" fill="var(--picture-rim)" />
          <circle cx={cx} cy="132" r="3" fill="var(--picture-k2)" />
        </g>
      ))}
    </svg>
  );
}

const places = [21, 86] as const;
const wheels = [44, 116] as const;
