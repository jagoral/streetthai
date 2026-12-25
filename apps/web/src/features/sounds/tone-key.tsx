import { toneStrokePath, tones } from "@streetthai/ui";
import type { CSSProperties } from "react";
import { cn } from "../../lib/utils.ts";
import { toneStroke } from "../../stage/tone-stroke.ts";

export interface ToneKeyProps {
  className: string;
  style?: CSSProperties;
  /** How each tone stands in it: its line beside its name, or over it. */
  itemClassName: string;
}

/** The five tones, each with its line, its colour and its name. The lines stand as high as the voice. */
export function ToneKey({ className, style, itemClassName }: ToneKeyProps) {
  return (
    <ul
      data-slot="tone-key"
      aria-label="The five tones"
      className={cn("flex", className)}
      style={style}
    >
      {tones.map((tone) => (
        <li
          key={tone}
          className={cn("flex leading-[1.625rem] text-muted-foreground", itemClassName)}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 34 22"
            className="h-[1.375rem] w-[2.125rem] shrink-0 overflow-visible"
            fill="none"
          >
            <path
              d={toneStrokePath(tone)}
              transform="scale(34 22)"
              vectorEffect="non-scaling-stroke"
              strokeWidth={4}
              strokeLinecap="round"
              className={toneStroke[tone]}
            />
          </svg>
          {tone}
        </li>
      ))}
    </ul>
  );
}
