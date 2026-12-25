/** A word we spell another way than the dictionary, with the reason we keep. */
export interface SettledReading {
  readonly word: string;
  readonly soundSpelling: string;
  readonly reason: string;
}

/**
 * Differences somebody looked at. Each stays a doubt for the native speaker, and none counts for a
 * live build.
 */
export const settledReadings: readonly SettledReading[] = [
  {
    word: "บ้าง",
    soundSpelling: "bâang",
    reason: "its letters write a long vowel, and the dictionary gives the short one of fast speech",
  },
];
