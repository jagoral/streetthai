/** A word we spell another way than the dictionary, with the reason we keep. */
export interface SettledReading {
  readonly word: string;
  readonly soundSpelling: string;
  readonly reason: string;
}

const longLetters =
  "its letters write a long vowel, and the dictionary gives the short one of fast speech";

/**
 * Differences somebody looked at. Each stays a doubt for the native speaker, and none counts for a
 * live build.
 */
export const settledReadings: readonly SettledReading[] = [
  {
    word: "บ้าง",
    soundSpelling: "bâang",
    reason: longLetters,
  },
  { word: "แถวนี้", soundSpelling: "tɛ̌ɛo-níi", reason: longLetters },
  { word: "สองแถว", soundSpelling: "sɔ̌ɔng-tɛ̌ɛo", reason: longLetters },
  { word: "แถวไหน", soundSpelling: "tɛ̌ɛo-nǎi", reason: longLetters },
  {
    word: "เส้นใหญ่",
    soundSpelling: "sên-yài",
    reason: "the dictionary says its first word sên when it stands alone",
  },
];
