import type { Particle } from "@streetthai/content";

export const particleWords = {
  kráp: "ครับ",
  kâ: "ค่ะ",
  ká: "คะ",
} as const satisfies Readonly<Record<Particle, string>>;

export const softenerWord = "นะ";

export const bannedWords: readonly string[] = ["คุณ", "ดิฉัน"];

export const spokenVariants: readonly (readonly [heard: string, written: string])[] = [
  ["มั้ย", "ไหม"],
];
