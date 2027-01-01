export const wordsBeforeHighParticle: readonly string[] = ["นะ", "สิ", "ล่ะ"];

/**
 * Words that make a line a question even when the brief or the model calls it a statement, unless
 * `embeddingWord` comes before them.
 */
export const questionWords: readonly string[] = ["ไหม", "เหรอ"];

/** Turns the question after it into part of a statement, as in "I don't know whether it is spicy". */
export const embeddingWord = "ว่า";

/** Endings that decide the particle, so they are never glued to the word before them. */
export const wordsThatStandAlone: readonly string[] = [
  ...questionWords,
  ...wordsBeforeHighParticle,
  "ครับ",
  "ค่ะ",
  "คะ",
];

/** Real words that only look like a glued ending. */
export const wordsWithSuchAnEnding: readonly string[] = ["ชนะ", "ผ้าไหม", "โยคะ"];

export const malePronoun = "ผม";

export const femalePronoun = "ฉัน";

export const bannedWords: readonly string[] = ["คุณ", "ดิฉัน"];

/** Banned words that are right directly before another word: คุณล่ะ, "and you?", is polite to most adults. */
export const allowedBefore: ReadonlyMap<string, string> = new Map([["คุณ", "ล่ะ"]]);

export const allergyWord = "แพ้";

/** Mai yamok, which says the syllable before it once more. */
export const repeatMark = "ๆ";

/** What a transcript may write for our words, because it is said in exactly the same way. */
export const spokenVariants: readonly (readonly [heard: string, written: string])[] = [
  ["มั้ย", "ไหม"],
  ["นึง", "หนึ่ง"],
  ["เช็ค", "เช็ก"],
  ["ชลแก้ว", "ชนแก้ว"],
  ["ก้าว", "เก้า"],
  ["ซ่อม", "ส้อม"],
  ["Friend", "เฟรนด์"],
];

/**
 * Pronouns said high, although their letters say rising, each with the spelling people use for the sound
 * they say. The voice reads letters, so it gets the second one when the word stands alone. The card
 * keeps the first. Wiktionary has both pairs, in the pronunciation of ฉัน and of เขา.
 * A card for the other เขา, a mountain, is said rising and must not be read this way.
 */
export const spokenSpellings: ReadonlyMap<string, string> = new Map([
  ["ฉัน", "ชั้น"],
  ["เขา", "เค้า"],
]);

/**
 * What the voice says before a single word, so that the word is spoken once and can be recognised:
 * "the word …". No Learner hears it, because the recorder cuts it off.
 */
export const wordOpening = "คำว่า";

/**
 * Words the voice says wrongly after that opening, or the transcriber mishears there, and an opening
 * they are often said after. It helps the transcriber too, so listen to these with more care.
 */
export const otherWordOpenings: ReadonlyMap<string, string> = new Map([
  ["หก", "สี่ ห้า"],
  ["มา", "ไป"],
  ["รอ", "เดี๋ยว"],
  ["ซื้อ", "ขาย"],
  ["โล", "หนึ่ง"],
  ["ชิ้น", "หนึ่ง"],
  ["ยัง", "หรือ"],
  ["ตา", "ยาย"],
  ["เนื้อ", "หมู"],
  ["ขม", "เปรี้ยว หวาน"],
  ["ซ้าย", "ขวา"],
  ["แอร์", "เปิด"],
  ["รถ", "เรือ เครื่องบิน"],
  ["และ", "แม่"],
  ["เบียร์", "ดื่ม"],
  ["ไวน์", "ดื่ม"],
  ["ซุป", "กิน"],
  ["สเปน", "มาจาก"],
  ["ไอร์แลนด์", "มาจาก"],
  ["เนเธอร์แลนด์", "มาจาก"],
  ["สวิตเซอร์แลนด์", "มาจาก"],
  ["ฟิลิปปินส์", "มาจาก"],
  ["นี้", "นั้น"],
  ["ทุก", "เกือบ"],
  ["แค่", "มี"],
]);
