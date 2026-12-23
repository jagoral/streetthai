import type { Particle } from "@streetthai/content";

export const particleWords = {
  kráp: "ครับ",
  kâ: "ค่ะ",
  ká: "คะ",
} as const satisfies Readonly<Record<Particle, string>>;

export const wordsBeforeHighParticle: readonly string[] = ["นะ", "สิ", "ล่ะ"];

export const bannedWords: readonly string[] = ["คุณ", "ดิฉัน"];

export const allergyWord = "แพ้";

export const spokenVariants: readonly (readonly [heard: string, written: string])[] = [
  ["มั้ย", "ไหม"],
  ["นึง", "หนึ่ง"],
  ["เช็ค", "เช็ก"],
];
