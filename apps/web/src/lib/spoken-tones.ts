import type { Syllable } from "@streetthai/content";

/**
 * A line for a screen reader: each Sound Spelling syllable with its tone after it, as on the phone's page of a
 * phrase. How a voice reads a Sound Spelling is not sure, so it stands only where a clip says the line too.
 */
export function spokenTones(
  syllables: readonly Pick<Syllable, "soundSpelling" | "tone" | "ownScale">[],
): string {
  return syllables
    .map(({ soundSpelling, tone, ownScale }) =>
      ownScale === undefined ? `${soundSpelling} ${tone} tone` : soundSpelling,
    )
    .join(", ");
}
