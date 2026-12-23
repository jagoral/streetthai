import type { PhraseBrief } from "../index.ts";

export const statementBrief: PhraseBrief = {
  id: "stop-here",
  situation: "In a taxi",
  intent: "Ask the driver to pull over by the market.",
  sentence: "statement",
};

export const questionBrief: PhraseBrief = { ...statementBrief, sentence: "question" };

const market = [
  { thai: "จอด", syllables: [{ soundSpelling: "jɔ̀ɔt", tone: "low" }] },
  {
    thai: "ตลาด",
    syllables: [
      { soundSpelling: "dtà", tone: "low" },
      { soundSpelling: "làat", tone: "low" },
    ],
  },
];
const kráp = { thai: "ครับ", syllables: [{ soundSpelling: "kráp", tone: "high" }] };
const kâ = { thai: "ค่ะ", syllables: [{ soundSpelling: "kâ", tone: "falling" }] };
const ká = { thai: "คะ", syllables: [{ soundSpelling: "ká", tone: "high" }] };
const ná = { thai: "นะ", syllables: [{ soundSpelling: "ná", tone: "high" }] };

export const maleLine = { thai: "จอดตลาดครับ", particle: "kráp", words: [...market, kráp] };
export const femaleStatement = { thai: "จอดตลาดค่ะ", particle: "kâ", words: [...market, kâ] };
export const femaleQuestion = { thai: "จอดตลาดคะ", particle: "ká", words: [...market, ká] };
export const femaleSoftened = {
  thai: "จอดตลาดนะคะ",
  particle: "ká",
  words: [...market, ná, ká],
};
export const femaleSoftenedWrong = {
  thai: "จอดตลาดนะค่ะ",
  particle: "kâ",
  words: [...market, ná, kâ],
};

export const vendorReply = {
  voice: "male",
  meaning: "By the market.",
  thai: "จอด ตลาด",
  particle: null,
  words: market,
};

export function generated(overrides: Record<string, unknown> = {}): string {
  return JSON.stringify({
    meaning: "Please stop at the market.",
    tip: "Say jɔ̀ɔt with a clean stop at the end.",
    male: maleLine,
    female: femaleStatement,
    replyVariants: [vendorReply, vendorReply],
    ...overrides,
  });
}
