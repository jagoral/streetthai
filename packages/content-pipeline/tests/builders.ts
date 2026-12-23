import type { DishBrief, PhraseBrief, PriceBrief } from "../index.ts";

export const statementBrief: PhraseBrief = {
  id: "stop-here",
  situation: "In a taxi",
  intent: "Ask the driver to pull over by the market.",
  sentence: "statement",
};

export const questionBrief: PhraseBrief = { ...statementBrief, sentence: "question" };

const market = "จอด=jɔ̀ɔt:l ตลาด=dtà:l-làat:l";

export const maleLine = `${market} ครับ=kráp:h`;
export const femaleStatement = `${market} ค่ะ=kâ:f`;
export const femaleQuestion = `${market} คะ=ká:h`;
export const femaleSoftened = `${market} นะ=ná:h คะ=ká:h`;
export const femaleSoftenedWrong = `${market} นะ=ná:h ค่ะ=kâ:f`;

export const vendorReply = {
  meaning: "By the market.",
  sentence: "statement",
  male: market,
  female: market,
};

export const questionReply = {
  meaning: "Stop by the market?",
  sentence: "question",
  male: maleLine,
  female: femaleQuestion,
};

export const fortyBaht: PriceBrief = { amount: 40, reading: "full", situation: "At a stall" };

export function generatedPrice(number = "สี่สิบ=sìi:l-sìp:l"): string {
  return JSON.stringify({
    male: `${number} บาท=bàat:l ครับ=kráp:h`,
    female: `${number} บาท=bàat:l ค่ะ=kâ:f`,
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
        lines: voiced("stop-here", krápLine, kâLine),
        replyVariants: [1, 2].map((index) => ({
          meaning: "By the market?",
          lines: voiced(`stop-here-reply-${index}`, krápLine, káLine),
        })),
      },
    ],
    prices: [
      {
        id: "baht-40",
        status: "generated",
        amount: 40,
        lines: voiced("baht-40", krápLine, kâLine),
      },
    ],
    dishes: [
      {
        slug: "joke",
        status: "generated",
        name: "Joke",
        sentences: voiced("joke", krápLine, kâLine),
      },
    ],
    ...overrides,
  };
}

function voiced(name: string, male: BuiltLine, female: BuiltLine) {
  return { male: withClip(`${name}-male`, male), female: withClip(`${name}-female`, female) };
}

function withClip(name: string, line: BuiltLine) {
  return { ...line, clip: { url: `clips/${name}.mp3`, source: "preview" } };
}

interface BuiltLine {
  readonly thai: string;
  readonly particle: string;
  readonly syllables: readonly BuiltSyllable[];
}

const krápLine = {
  thai: "ครับ",
  particle: "kráp",
  syllables: [{ soundSpelling: "kráp", tone: "high" }],
};
const kâLine = {
  thai: "ค่ะ",
  particle: "kâ",
  syllables: [{ soundSpelling: "kâ", tone: "falling" }],
};
const káLine = { thai: "คะ", particle: "ká", syllables: [{ soundSpelling: "ká", tone: "high" }] };

interface BuiltSyllable {
  readonly soundSpelling: string;
  readonly tone: string;
}
