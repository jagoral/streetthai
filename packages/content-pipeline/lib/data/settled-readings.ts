/** A word we spell another way than the dictionary, with the reason we keep. */
export interface SettledReading {
  readonly word: string;
  readonly soundSpelling: string;
  readonly reason: string;
}

const longLetters =
  "its letters write a long vowel, and the dictionary gives the short one of fast speech";

const shortWater = "น้ำ is short in a compound, as the dictionary itself says for น้ำแข็ง and น้ำเปล่า";

const shortNoodle = "the dictionary says its first word sên when it stands alone";

const finalL =
  "the closing ล is said n, as in every Thai word, and the dictionary writes the foreign l";

/**
 * Differences somebody looked at. Each stays a doubt for the native speaker, and none counts for a
 * live build.
 */
export const settledReadings: readonly SettledReading[] = [
  {
    word: "ออสเตรีย",
    soundSpelling: "ɔ́t-dtria",
    reason:
      "its first syllable is written and said as in Australia, which the dictionary gives short",
  },
  { word: "เบลเยียม", soundSpelling: "been-yîam", reason: finalL },
  { word: "อิสราเอล", soundSpelling: "ìt-sà-raa-een", reason: finalL },
  {
    word: "บ้าง",
    soundSpelling: "bâang",
    reason: longLetters,
  },
  { word: "แถวนี้", soundSpelling: "tɛ̌ɛo-níi", reason: longLetters },
  { word: "สองแถว", soundSpelling: "sɔ̌ɔng-tɛ̌ɛo", reason: longLetters },
  { word: "หรอก", soundSpelling: "rɔ̀ɔk", reason: longLetters },
  {
    word: "น้ำปลา",
    soundSpelling: "nám-bplaa",
    reason: shortWater,
  },
  { word: "น้ำมะพร้าว", soundSpelling: "nám-má-práao", reason: shortWater },
  { word: "น้ำอัดลม", soundSpelling: "nám-àt-lom", reason: shortWater },
  {
    word: "นักออกแบบ",
    soundSpelling: "nák-ɔ̀ɔk-bɛ̀ɛp",
    reason:
      "the dictionary's reading ends with the word for fashion, which the letters do not have",
  },
  { word: "แถวไหน", soundSpelling: "tɛ̌ɛo-nǎi", reason: longLetters },
  { word: "เส้นใหญ่", soundSpelling: "sên-yài", reason: shortNoodle },
  { word: "เส้นเล็ก", soundSpelling: "sên-lék", reason: shortNoodle },
];
