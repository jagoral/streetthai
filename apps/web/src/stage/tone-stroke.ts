import type { Tone } from "@streetthai/ui";

/** The colour of a tone's stroke. */
export const toneStroke = {
  mid: "stroke-tone-mid",
  low: "stroke-tone-low",
  falling: "stroke-tone-falling",
  high: "stroke-tone-high",
  rising: "stroke-tone-rising",
} as const satisfies Record<Tone, string>;
