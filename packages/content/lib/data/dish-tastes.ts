/** How a dish usually tastes of chili. A dish with `a-little` stands neither under "Not spicy" nor under "Spicy". */
export type DishHeat = "not-spicy" | "a-little" | "spicy";

/**
 * What a Learner can ask for after the order: the id of the card that says it, and its short name. The page of a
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
  "no-sugar": "No sugar",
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
  "no-rice": "No rice",
  "boiled-egg": "Boiled egg",
} as const;

export type OrderChangeId = keyof typeof orderChanges;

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
  /** At most two, the most useful one first. */
  readonly changes: readonly OrderChangeId[];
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
    changes: ["fried-egg", "less-spicy"],
  },
  "khao-man-gai": {
    heat: "not-spicy",
    words: ["not spicy", "rich"],
    hotBeside: "sauce",
    isFried: false,
    changes: ["no-skin"],
    advice: [ownBowl],
  },
  "khao-pad": {
    heat: "not-spicy",
    words: ["not spicy", "stir-fried"],
    hotBeside: "sauce",
    isFried: true,
    changes: ["less-oil"],
  },
  "khao-kha-moo": {
    heat: "not-spicy",
    words: ["not spicy", "rich", "slightly sweet"],
    hotBeside: "sauce",
    isFried: false,
    changes: ["no-skin", "less-rice"],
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
    changes: ["no-chili", "less-oil"],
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
    changes: ["less-spicy", "more-vegetables"],
  },
  "pad-see-ew": {
    heat: "not-spicy",
    words: ["not spicy", "stir-fried", "slightly sweet"],
    isFried: true,
    changes: ["more-vegetables", "less-oil"],
  },
  "tom-yum-noodles": {
    heat: "spicy",
    words: ["spicy", "sour"],
    isFried: true,
    changes: ["less-spicy", "more-vegetables"],
  },
  "rad-na": {
    heat: "not-spicy",
    words: ["not spicy", "thick gravy"],
    isPeppery: true,
    isFried: true,
    changes: ["more-vegetables"],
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
    changes: ["less-spicy", "no-chili"],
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
    changes: [],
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
    changes: ["no-chili"],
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
