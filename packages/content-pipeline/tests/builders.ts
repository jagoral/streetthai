import type { DishBrief, PhraseBrief, PriceBrief } from "../index.ts";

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

const bareLine = { thai: "จอด ตลาด", particle: null, words: market };

export const vendorReply = {
  meaning: "By the market.",
  sentence: "statement",
  male: bareLine,
  female: bareLine,
};

export const questionReply = {
  meaning: "Stop by the market?",
  sentence: "question",
  male: maleLine,
  female: femaleQuestion,
};

const forty = {
  thai: "สี่สิบ",
  syllables: [
    { soundSpelling: "sìi", tone: "low" },
    { soundSpelling: "sìp", tone: "low" },
  ],
};
const baht = { thai: "บาท", syllables: [{ soundSpelling: "bàat", tone: "low" }] };

export const fortyBaht: PriceBrief = { amount: 40, reading: "full", situation: "At a stall" };

export function generatedPrice(number = forty): string {
  return JSON.stringify({
    male: { thai: `${number.thai}บาทครับ`, particle: "kráp", words: [number, baht, kráp] },
    female: { thai: `${number.thai}บาทค่ะ`, particle: "kâ", words: [number, baht, kâ] },
  });
}

export const marketDish: DishBrief = { slug: "joke", name: "Joke", description: "rice porridge" };

export function generatedDish(overrides: Record<string, unknown> = {}): string {
  return JSON.stringify({ male: maleLine, female: femaleStatement, ...overrides });
}

export function generated(overrides: Record<string, unknown> = {}): string {
  return JSON.stringify({
    meaning: "Please stop at the market.",
    tip: "Say jɔ̀ɔt with a clean stop at the end.",
    male: maleLine,
    female: femaleStatement,
    replyVariants: [vendorReply, questionReply],
    ...overrides,
  });
}

/** A draft pack as the pipeline stages it: one item of each kind, every line with a local clip. */
export function generatedPack(overrides: Record<string, unknown> = {}) {
  return {
    id: "draft",
    automatedChecksPassed: true,
    spotCheck: null,
    phrases: [
      {
        id: "stop-here",
        status: "generated",
        meaning: "Please stop at the market.",
        tip: "Say it early.",
        lines: voiced("stop-here", maleLine, femaleStatement),
        replyVariants: [1, 2].map((index) => ({
          meaning: "By the market?",
          lines: voiced(`stop-here-reply-${index}`, maleLine, femaleQuestion),
        })),
      },
    ],
    prices: [
      {
        id: "baht-40",
        status: "generated",
        amount: 40,
        lines: voiced("baht-40", maleLine, femaleStatement),
      },
    ],
    dishes: [
      {
        slug: "joke",
        status: "generated",
        name: "Joke",
        sentences: voiced("joke", maleLine, femaleStatement),
      },
    ],
    ...overrides,
  };
}

type BuiltLine = typeof maleLine;

function voiced(name: string, male: BuiltLine, female: BuiltLine) {
  return { male: withClip(`${name}-male`, male), female: withClip(`${name}-female`, female) };
}

function withClip(name: string, { thai, particle, words }: BuiltLine) {
  return {
    thai,
    particle,
    syllables: words.flatMap((word) => word.syllables),
    clip: { url: `clips/${name}.mp3`, source: "preview" },
  };
}
