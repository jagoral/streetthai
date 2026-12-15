import type { Syllable } from "@streetthai/content";
import type { Tone } from "@streetthai/ui";
import { cn } from "../lib/utils.ts";

export type ToneSyllablesSize = keyof typeof textBySize;

export interface ToneSyllablesProps {
  syllables: readonly Syllable[];
  size?: ToneSyllablesSize;
}

/**
 * A line of boxless ch.06 tone syllables: each Sound Spelling syllable in its tone colour (mid is
 * ink) with its contour sign underneath, and no box. Syllables that join the next one form one
 * hyphenated word, and words wrap as whole units.
 */
export function ToneSyllables({ syllables, size = "lg" }: ToneSyllablesProps) {
  return (
    <div
      data-slot="tone-syllables"
      className={cn("flex min-w-0 flex-wrap items-start", gapBySize[size])}
    >
      {words(syllables).map((word, wordIndex) => (
        <span key={wordIndex} className="flex min-w-0 flex-wrap items-start">
          {word.map((syllable, syllableIndex) => (
            <span
              key={syllableIndex}
              data-tone={syllable.tone}
              className={cn("flex min-w-0 flex-col items-center", stackBySize[size])}
            >
              <span
                className={cn(
                  "font-sound font-semibold",
                  textBySize[size],
                  toneText[syllable.tone],
                )}
              >
                {syllable.soundSpelling}
                {syllable.joinsNext && (
                  <span aria-hidden="true" className="text-tone-mid">
                    -
                  </span>
                )}
              </span>
              <ContourSign tone={syllable.tone} size={size} />
              <span className="sr-only">{` ${syllable.tone} tone`}</span>
            </span>
          ))}
        </span>
      ))}
    </div>
  );
}

const textBySize = {
  lg: "text-sound-lg",
  md: "text-sound-md",
  sm: "text-sound-sm",
} as const;

const gapBySize = {
  lg: "gap-x-3 gap-y-2",
  md: "gap-x-2.5 gap-y-1.5",
  sm: "gap-x-2 gap-y-1",
} as const satisfies Record<ToneSyllablesSize, string>;

const stackBySize = {
  lg: "gap-2",
  md: "gap-1.5",
  sm: "gap-1",
} as const satisfies Record<ToneSyllablesSize, string>;

const contourBySize = {
  lg: "w-10",
  md: "w-8",
  sm: "w-6",
} as const satisfies Record<ToneSyllablesSize, string>;

const toneText = {
  mid: "text-tone-mid",
  low: "text-tone-low",
  falling: "text-tone-falling",
  high: "text-tone-high",
  rising: "text-tone-rising",
} as const satisfies Record<Tone, string>;

const contourPaths = {
  mid: "M1.25 5 L22.75 5",
  low: "M1.25 1.5 L8.53 8.5 L22.75 8.5",
  falling: "M1.25 5 C3.3 2.6 5.3 1.5 7.4 1.5 C9.6 1.5 12.3 4.2 22.75 8.5",
  high: "M1.25 7 L9.92 7 L22.75 1.5",
  rising: "M1.25 4 C1.25 6.6 2.6 8 4.6 8 L8.4 8 C11 8 13 6 22.75 1.5",
} as const satisfies Record<Tone, string>;

interface ContourSignProps {
  tone: Tone;
  size: ToneSyllablesSize;
}

function ContourSign({ tone, size }: ContourSignProps) {
  return (
    <svg
      aria-hidden="true"
      data-slot="contour-sign"
      viewBox="0 0 24 10"
      className={cn("h-auto shrink-0", contourBySize[size], toneText[tone])}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={contourPaths[tone]} />
    </svg>
  );
}

function words(syllables: readonly Syllable[]): Syllable[][] {
  const grouped: Syllable[][] = [];
  let current: Syllable[] = [];
  for (const syllable of syllables) {
    current.push(syllable);
    if (!syllable.joinsNext) {
      grouped.push(current);
      current = [];
    }
  }
  if (current.length > 0) grouped.push(current);
  return grouped;
}
