import {
  politeWords,
  voices,
  type Dish,
  type DishSentence,
  type ShortOrder,
  type ShortOrders,
  type Syllable,
  type Voice,
} from "@streetthai/content";
import { dishOrders } from "@streetthai/content/dish-orders";
import { packDish } from "./dish-content.ts";

interface OrderText {
  readonly thai: string;
  readonly syllables: readonly Omit<Syllable, "joinsNext">[];
  /** The syllables, from 0, that the next one belongs to. */
  readonly joined: readonly number[];
  readonly wordMeanings: readonly string[];
}

const holyBasil = [
  { soundSpelling: "gà", tone: "low" },
  { soundSpelling: "prao", tone: "mid" },
] as const;

const texts: Readonly<Record<string, OrderText>> = {
  "order-pad-kra-pao-minced-pork": {
    thai: "กะเพราหมูสับ",
    syllables: [
      ...holyBasil,
      { soundSpelling: "mǔu", tone: "rising" },
      { soundSpelling: "sàp", tone: "low" },
    ],
    joined: [0, 2],
    wordMeanings: ["holy basil", "minced pork"],
  },
  "order-pad-kra-pao-chicken": {
    thai: "กะเพราไก่",
    syllables: [...holyBasil, { soundSpelling: "gài", tone: "low" }],
    joined: [0],
    wordMeanings: ["holy basil", "chicken"],
  },
  "order-pad-kra-pao-crispy-pork": {
    thai: "กะเพราหมูกรอบ",
    syllables: [
      ...holyBasil,
      { soundSpelling: "mǔu", tone: "rising" },
      { soundSpelling: "grɔ̀ɔp", tone: "low" },
    ],
    joined: [0],
    wordMeanings: ["holy basil", "pork", "crispy"],
  },
  "order-khao-pad-pork": {
    thai: "ข้าวผัดหมู",
    syllables: [
      { soundSpelling: "kâao", tone: "falling" },
      { soundSpelling: "pàt", tone: "low" },
      { soundSpelling: "mǔu", tone: "rising" },
    ],
    joined: [],
    wordMeanings: ["rice", "stir-fried", "pork"],
  },
  "order-khao-pad-chicken": {
    thai: "ข้าวผัดไก่",
    syllables: [
      { soundSpelling: "kâao", tone: "falling" },
      { soundSpelling: "pàt", tone: "low" },
      { soundSpelling: "gài", tone: "low" },
    ],
    joined: [],
    wordMeanings: ["rice", "stir-fried", "chicken"],
  },
};

/** The short orders of a dish as they are once they are recorded, of which this file has some. */
export function shortOrdersOf(slug: string): ShortOrders | undefined {
  const dish = dishOrders[slug];
  const [usual, ...others] = (dish?.orders ?? []).flatMap((order): readonly ShortOrder[] => {
    const text = texts[order.id];
    if (text === undefined) return [];
    const line = (voice: Voice) => lineOf(packDish(slug), order.id, text, voice);
    return [{ ...order, lines: { male: line("male"), female: line("female") } }];
  });
  return usual && { ...dish, orders: [usual, ...others] };
}

/** The clip of the dish under an address of its own, with a time for each syllable of the shorter line. */
function lineOf(dish: Dish, id: string, text: OrderText, voice: Voice): DishSentence {
  const { thai, syllable } = politeWords[voice];
  const { clip } = dish.sentences[voice];
  if (clip?.timing === undefined) throw new Error("the clip has no timing");
  const { starts, ends } = clip.timing;
  const count = text.syllables.length + 1;
  return {
    thai: `${text.thai}${thai}`,
    particle: dish.sentences[voice].particle,
    syllables: [
      ...text.syllables.map((said, index) => ({ ...said, joinsNext: text.joined.includes(index) })),
      syllable,
    ],
    wordMeanings: [...text.wordMeanings],
    clip: {
      ...clip,
      url: clip.url.replace(dish.slug, `${id}-${voices.indexOf(voice)}`),
      timing: { ...clip.timing, starts: starts.slice(0, count), ends: ends.slice(0, count) },
    },
  };
}
