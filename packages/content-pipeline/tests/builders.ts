import type { DishBrief, PhraseBrief, PriceBrief, WordBrief } from "../index.ts";

export const statementBrief: PhraseBrief = {
  id: "stop-here",
  situation: "In a taxi",
  intent: "Ask the driver to pull over by the market.",
  sentence: "statement",
  replies: 2,
};

export const questionBrief: PhraseBrief = { ...statementBrief, sentence: "question" };

const market = "จอด=jɔ̀ɔt:l ตลาด=dtà:l-làat:l";
const explained = "จอด=jɔ̀ɔt:l=stop ตลาด=dtà:l-làat:l=the_market";

/** A line a local says, and the same words as a Learner says them, with their Word Meanings. */
export const politeLine = `${market} *`;
export const learnerLine = `${explained} *`;
export const softenedLine = `${explained} นะ=ná:h=softly *`;

/** A line in which every word that has no Word Meaning gets one. */
export function explain(line: string): string {
  return line
    .split(" ")
    .map((token) => (token.split("=").length === 2 ? `${token}=word` : token))
    .join(" ");
}

export const vendorReply = { meaning: "By the market.", question: false, line: market };
export const questionReply = { meaning: "Stop by the market?", question: true, line: politeLine };

export const fortyBaht: PriceBrief = {
  id: "baht-40",
  amount: 40,
  reading: "full",
  situation: "At a stall",
};

export function generatedPrice(number = "สี่สิบ=sìi:l-sìp:l=forty"): string {
  return JSON.stringify({ line: `${number} บาท=bàat:l=baht *` });
}

export const marketWord: WordBrief = {
  id: "market",
  situation: "Building up a phrase about the market",
  intent: "The market.",
  sentence: "statement",
};

export function generatedWord(overrides: Record<string, unknown> = {}): string {
  return JSON.stringify({
    meaning: "The market",
    line: "ตลาด=dtà:l-làat:l=the_market",
    ...overrides,
  });
}

export const marketDish: DishBrief = {
  id: "joke",
  name: "Joke",
  dishKind: "rice",
  description: "Rice porridge",
};

export function generatedDish(overrides: Record<string, unknown> = {}): string {
  return JSON.stringify({ line: politeLine, ...overrides });
}

export function generated(overrides: Record<string, unknown> = {}): string {
  return JSON.stringify({
    meaning: "Please stop at the market.",
    tip: "Say jɔ̀ɔt with a clean stop at the end.",
    line: learnerLine,
    replies: [vendorReply, questionReply],
    ...overrides,
  });
}

/** A draft pack as the pipeline stages it: one item of each kind, every line with a local clip. */
export function generatedPack(overrides: Record<string, unknown> = {}) {
  return packOf(withClip, overrides);
}

/** The same pack as checked text, before it has any clip. */
export function textPack(overrides: Record<string, unknown> = {}) {
  return packOf((_name, line) => line, overrides);
}

function packOf(finish: FinishLine, overrides: Record<string, unknown>) {
  const voiced = (name: string, male: BuiltLine, female: BuiltLine) => ({
    male: finish(`${name}-male`, male),
    female: finish(`${name}-female`, female),
  });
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
        lines: voiced(
          "baht-40",
          { ...krápLine, wordMeanings: [] },
          { ...kâLine, wordMeanings: [] },
        ),
      },
    ],
    dishes: [
      {
        slug: "joke",
        status: "generated",
        name: "Joke",
        kind: "rice",
        description: "Rice porridge with minced pork",
        sentences: voiced("joke", krápLine, kâLine),
      },
    ],
    words: [
      {
        id: "politely",
        status: "generated",
        meaning: "Politely",
        lines: voiced("politely", krápLine, kâLine),
      },
    ],
    isWhole: true,
    topic: {
      title: "Draft",
      access: "free",
      story: "You take a taxi to the market.",
      cultureNotes: [],
      scenes: [{ id: "in-the-taxi", title: "In the taxi", phrases: ["stop-here"] }],
      bestKnown: "stop-here",
    },
    ...overrides,
  };
}

type FinishLine = (name: string, line: BuiltLine) => object;

function withClip(name: string, line: BuiltLine) {
  return { ...line, clip: { url: `clips/${name}.mp3`, source: "preview" } };
}

interface BuiltLine {
  readonly thai: string;
  readonly particle: string;
  readonly syllables: readonly BuiltSyllable[];
  readonly wordMeanings?: readonly string[];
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
