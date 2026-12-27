import type { DishMeat } from "./dish-orders.ts";

/** How a dish usually tastes of chili. A dish with `a-little` stands neither under "Not spicy" nor under "Spicy". */
export type DishHeat = "not-spicy" | "a-little" | "spicy";

/**
 * What a Learner can ask for after the order, so that a dish is the way they like it or makes a lighter meal: the id of the card that says it, and its short name. The page of a
 * dish says these lines without the Thailand Pass, also those of a paid Topic (ADR-0012), and no others.
 */
export const orderChanges = {
  "less-spicy": "Less spicy",
  "no-chili": "No chili",
  "no-pepper": "No pepper",
  "less-oil": "Less oil",
  "more-vegetables": "Lots of vegetables",
  "less-rice": "Less rice",
  "no-skin": "No skin",
  "no-coriander": "No coriander",
  "less-sweet": "Less sweet",
  "no-sugar": "Don't add sugar",
  "less-ice": "Less ice",
  "fried-egg": "Fried egg",
  "sauce-on-the-side": "Sauce on the side",
  "more-minced-pork": "More minced pork",
  "more-chicken": "More chicken",
  "more-crispy-pork": "More crispy pork",
  "more-beef": "More beef",
  "more-shrimp": "More shrimp",
  "fewer-noodles": "Fewer noodles",
  "no-fat": "No fat",
  "chicken-breast": "Chicken breast",
  "boiled-egg": "Boiled egg",
} as const;

export type OrderChangeId = keyof typeof orderChanges;

/** The changes that ask for more of the meat of a dish, by the meat. They usually cost a little more. */
export const moreOfMeat = {
  "minced-pork": "more-minced-pork",
  chicken: "more-chicken",
  "crispy-pork": "more-crispy-pork",
  beef: "more-beef",
  shrimp: "more-shrimp",
} as const satisfies Partial<Record<DishMeat, OrderChangeId>>;

/**
 * What the usual plate of a dish is like. It never says that something is missing from a dish, because
 * somebody with an allergy would read that as a promise.
 */
export interface DishTaste {
  readonly heat: DishHeat;
  /** One to three words, how spicy it is first. */
  readonly words: readonly [string, ...string[]];
  /** What is hot beside a dish that is not spicy itself. */
  readonly hotBeside?: "sauce" | "chilies" | "chili-powder";
  /** Whether white pepper on a dish that is not spicy itself can often be tasted. */
  readonly isPeppery?: boolean;
  /** Whether its main part is fried, or something fried comes with it almost every time. Missing for a drink. */
  readonly isFried?: boolean;
  /**
   * What can be asked for, in the order of the buttons, of which at most five stand on the page. Two AI models agreed that
   * a cook can do each one with this dish. "More" of a meat stands there only for a meat that the dish is ordered with.
   */
  readonly changes: readonly OrderChangeId[];
  /** What to know about one of the changes with this dish, in whole sentences. It never promises that something is not in the food. */
  readonly changeNotes?: Partial<Readonly<Record<OrderChangeId, string>>>;
  /** Whole sentences on what a Learner can do about the taste. */
  readonly advice?: readonly string[];
}

const cookedInAdvance =
  "This curry is often cooked in advance. Then the cook can hardly change how spicy it is.";
const whitePepper = "Cooks often put white pepper on top, which can taste hot.";
const coconutMilk =
  "For a lighter meal, leave some of the sauce: coconut milk is high in saturated fat.";

const ownBowl = "The spicy sauce usually comes in its own bowl.";

/**
 * The taste of every dish of Food by its slug. Two AI models checked each one, and the more careful word stands
 * where they disagreed. A new dish needs a line here, or a test of the library fails.
 */
export const dishTastes: Readonly<Record<string, DishTaste>> = {
  "pad-kra-pao": {
    heat: "spicy",
    words: ["spicy", "stir-fried"],
    isFried: true,
    changes: [
      "fried-egg",
      "less-spicy",
      "less-oil",
      "less-rice",
      "more-minced-pork",
      "more-chicken",
      "more-crispy-pork",
      "more-beef",
      "more-shrimp",
    ],
  },
  "khao-man-gai": {
    heat: "not-spicy",
    words: ["not spicy", "rich"],
    hotBeside: "sauce",
    isFried: false,
    changes: ["no-skin", "chicken-breast", "less-rice"],
    advice: [ownBowl],
  },
  "khao-pad": {
    heat: "not-spicy",
    words: ["not spicy", "stir-fried"],
    hotBeside: "sauce",
    isFried: true,
    changes: ["less-oil", "less-rice"],
  },
  "khao-kha-moo": {
    heat: "not-spicy",
    words: ["not spicy", "rich", "slightly sweet"],
    hotBeside: "sauce",
    isFried: false,
    changes: ["no-skin", "less-rice", "no-fat", "boiled-egg"],
  },
  "khao-mok-gai": {
    heat: "not-spicy",
    words: ["not spicy", "filling"],
    hotBeside: "sauce",
    isFried: true,
    changes: ["less-rice"],
    advice: [ownBowl],
  },
  "khao-kai-jiao": {
    heat: "not-spicy",
    words: ["not spicy", "deep-fried"],
    hotBeside: "sauce",
    isFried: true,
    changes: ["less-rice"],
  },
  joke: {
    heat: "not-spicy",
    words: ["not spicy", "soft", "light"],
    isPeppery: true,
    isFried: false,
    changes: ["no-pepper", "no-coriander"],
    advice: [whitePepper],
  },
  "pad-thai": {
    heat: "not-spicy",
    words: ["not spicy", "sweet and sour"],
    hotBeside: "chili-powder",
    isFried: true,
    changes: ["no-chili", "less-oil", "more-shrimp", "no-sugar", "fewer-noodles"],
    changeNotes: {
      "no-sugar":
        "The sauce is usually made in advance with sugar in it, so the dish will still be sweet even if the cook adds no extra sugar.",
    },
    advice: ["Some cooks put a little chili in the sauce too."],
  },
  "khao-soi": {
    heat: "a-little",
    words: ["a little spicy", "rich"],
    isFried: true,
    changes: ["less-spicy"],
    advice: [coconutMilk],
  },
  "boat-noodles": {
    heat: "spicy",
    words: ["spicy"],
    isFried: true,
    changes: ["less-spicy", "more-vegetables", "boiled-egg"],
  },
  "pad-see-ew": {
    heat: "not-spicy",
    words: ["not spicy", "stir-fried", "slightly sweet"],
    isFried: true,
    changes: ["more-vegetables", "less-oil", "fewer-noodles"],
  },
  "tom-yum-noodles": {
    heat: "spicy",
    words: ["spicy", "sour"],
    isFried: true,
    changes: ["less-spicy", "more-vegetables", "fewer-noodles"],
  },
  "rad-na": {
    heat: "not-spicy",
    words: ["not spicy", "thick gravy"],
    isPeppery: true,
    isFried: true,
    changes: ["more-vegetables", "fewer-noodles"],
    advice: [whitePepper],
  },
  "tom-yum-goong": {
    heat: "spicy",
    words: ["spicy", "sour"],
    isFried: false,
    changes: ["less-spicy", "no-coriander"],
  },
  "green-curry": {
    heat: "spicy",
    words: ["spicy", "rich"],
    isFried: false,
    changes: [],
    advice: [cookedInAdvance, coconutMilk],
  },
  "massaman-curry": {
    heat: "a-little",
    words: ["a little spicy", "rich", "slightly sweet"],
    isFried: false,
    changes: [],
    advice: [coconutMilk],
  },
  "tom-kha-gai": {
    heat: "a-little",
    words: ["a little spicy", "sour", "rich"],
    isFried: false,
    changes: ["less-spicy"],
    advice: [coconutMilk],
  },
  "panang-curry": {
    heat: "spicy",
    words: ["spicy", "rich"],
    isFried: false,
    changes: [],
    advice: [cookedInAdvance, coconutMilk],
  },
  "som-tam": {
    heat: "spicy",
    words: ["very spicy", "sour", "light"],
    isFried: false,
    changes: ["less-spicy", "no-chili", "no-sugar"],
    changeNotes: {
      "no-sugar":
        "Say it before they start to pound. At some stalls the sauce is mixed in advance and has sugar in it.",
    },
  },
  "moo-ping": {
    heat: "not-spicy",
    words: ["not spicy", "grilled", "slightly sweet"],
    isFried: false,
    changes: [],
  },
  "gai-yang": {
    heat: "not-spicy",
    words: ["not spicy", "grilled"],
    hotBeside: "sauce",
    isFried: false,
    changes: ["chicken-breast"],
    advice: [ownBowl, "For a lighter meal, leave the skin."],
  },
  "larb-moo": {
    heat: "spicy",
    words: ["spicy", "sour"],
    isFried: false,
    changes: ["less-spicy", "no-chili"],
  },
  "nam-tok-moo": {
    heat: "spicy",
    words: ["spicy", "sour", "grilled"],
    isFried: false,
    changes: ["less-spicy", "no-chili"],
  },
  "sai-krok-isan": {
    heat: "not-spicy",
    words: ["not spicy", "sour", "grilled"],
    hotBeside: "chilies",
    isFried: false,
    changes: [],
  },
  "hoi-tod": {
    heat: "not-spicy",
    words: ["not spicy", "fried until crisp"],
    hotBeside: "sauce",
    isPeppery: true,
    isFried: true,
    changes: ["sauce-on-the-side"],
  },
  "pad-pak-boong": {
    heat: "a-little",
    words: ["a little spicy", "stir-fried"],
    isFried: true,
    changes: ["less-spicy", "less-oil"],
  },
  "kana-moo-krob": {
    heat: "a-little",
    words: ["a little spicy", "deep-fried pork"],
    isFried: true,
    changes: ["no-chili", "less-oil", "more-crispy-pork"],
  },
  "sticky-rice": {
    heat: "not-spicy",
    words: ["not spicy", "filling"],
    isFried: false,
    changes: [],
  },
  "mango-sticky-rice": {
    heat: "not-spicy",
    words: ["sweet", "rich"],
    isFried: false,
    changes: [],
  },
  "thai-iced-tea": {
    heat: "not-spicy",
    words: ["very sweet", "cold"],
    changes: ["less-sweet", "less-ice"],
  },
  "mango-smoothie": {
    heat: "not-spicy",
    words: ["sweet", "cold"],
    changes: ["no-sugar", "less-ice"],
  },
};
