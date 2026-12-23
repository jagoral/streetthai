import type { Particle } from "../index.ts";

export const maleLine = {
  thai: "จอดตรงหน้าตลาดข้างซ้ายนะครับ",
  particle: "kráp",
  syllables: [
    { soundSpelling: "jɔ̀ɔt", tone: "low" },
    { soundSpelling: "sáai", tone: "high" },
    { soundSpelling: "ná", tone: "high" },
    { soundSpelling: "kráp", tone: "high" },
  ],
} as const;

export const femaleLine = {
  thai: "ข้าวซอยไก่หมดแล้วหรือยังคะ",
  particle: "ká",
  syllables: [
    { soundSpelling: "kâao", tone: "falling" },
    { soundSpelling: "sɔɔi", tone: "mid", joinsNext: false },
    { soundSpelling: "ká", tone: "high" },
  ],
} as const;

export const femaleStatementLine = {
  thai: "ไม่รู้ว่าข่าวนี้จริงหรือเปล่าค่ะ",
  particle: "kâ",
  syllables: [
    { soundSpelling: "mâi", tone: "falling" },
    { soundSpelling: "kâ", tone: "falling" },
  ],
} as const;

export function phraseCard(overrides: Record<string, unknown> = {}) {
  return {
    id: "pull-over",
    status: "generated",
    access: "free",
    meaning: "Please pull over right in front of the market on the left.",
    tip: "Men always end with kráp.",
    lines: { male: maleLine, female: femaleLine },
    ...overrides,
  };
}

export const malePriceLine = {
  thai: "ค่าเข้าชม ๙๕ บาทครับ",
  particle: "kráp",
  syllables: [
    { soundSpelling: "gâao", tone: "falling" },
    { soundSpelling: "sìp", tone: "low" },
    { soundSpelling: "hâa", tone: "falling" },
    { soundSpelling: "kráp", tone: "high" },
  ],
} as const;

export function priceItem(overrides: Record<string, unknown> = {}) {
  return {
    id: "baht-95",
    status: "generated",
    amount: 95,
    lines: { male: malePriceLine },
    ...overrides,
  };
}

export function dish(overrides: Record<string, unknown> = {}) {
  return {
    slug: "pad-kra-pao",
    status: "generated",
    name: "Pad kra pao",
    sentences: {
      male: { ...maleLine, thai: "ผัดกะเพราหมูสับ ไม่ใส่พริก เพิ่มไข่ดาว ครับ" },
      female: { ...femaleStatementLine, thai: "ผัดกะเพราหมูสับ ไม่ใส่พริก เพิ่มไข่ดาว ค่ะ" },
    },
    ...overrides,
  };
}

export function pack(overrides: Record<string, unknown> = {}) {
  return {
    id: "pack",
    automatedChecksPassed: true,
    spotCheck: null,
    phrases: [phraseCard()],
    prices: [priceItem()],
    dishes: [dish()],
    ...overrides,
  };
}

export function withParticle(line: object, particle: Particle) {
  return { ...line, particle };
}
