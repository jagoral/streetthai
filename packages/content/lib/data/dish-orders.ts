/** Everything a Learner can choose for a dish. The picture of the plate goes by it, the same in every dish. */
export const dishMeats = [
  "minced-pork",
  "pork",
  "crispy-pork",
  "chicken",
  "beef",
  "shrimp",
  "seafood",
  "duck",
  "salted-fish",
  "plain",
] as const;

export type DishMeat = (typeof dishMeats)[number];

/** What a Learner chooses in a short order. */
export interface DishChoice {
  readonly meat: DishMeat;
  /** What its button says. */
  readonly name: string;
  /**
   * Its place among the words of the line: from this word on, and up to but without the word `to`. Both are the
   * same where the line has no word for it, as in a plain omelette.
   */
  readonly from: number;
  readonly to: number;
}

/** A short order of a dish: its name, what a Learner chooses for it, and the polite word. */
export interface DishOrder {
  /** The word card that says it. */
  readonly id: string;
  /** What the whole line means. */
  readonly meaning: string;
  /** Missing for a dish without a choice. */
  readonly choice?: DishChoice;
}

export interface DishOrders {
  /** The usual one first, which is also what the full line of the dish asks for. */
  readonly orders: readonly [DishOrder, ...DishOrder[]];
  /** The name of the dish without a meat, where its usual name has one. */
  readonly name?: string;
  /** What is on the plate with every choice. Missing for a dish without a choice. */
  readonly description?: string;
  /** What a Learner should know to say the order, whether there is a choice or not. */
  readonly aboutLine?: string;
  /** What a Learner should know before the choice. */
  readonly advice?: string;
}

const cookedInAdvance = "Curry stalls cook it in advance. Ask what they have today.";

const atBoatNoodles =
  "Say this at a boat noodle stall. Sên-lék is the thin noodle. The seller may ask which you want. Nám-dtòk means waterfall. Here it is the name of the soup.";

const thinNoodles = "Sên-lék is the thin noodle. The seller may ask which one you want.";

interface MeatName extends Pick<DishChoice, "meat" | "name"> {
  /** How many Thai words name it, when it is not one. */
  readonly words?: number;
}

/**
 * The shortest way to order a dish, by its slug. Two AI models said on their own that an ordinary stall has each
 * choice. The owner asked for these on 27 December 2026; the full line of the dish stays beside them. A choice is a
 * wish: it never says that something is missing from a dish, because somebody with an allergy would read that as a
 * promise. So plain pad thai always names its dried shrimp.
 */
export const dishOrders: Readonly<Record<string, DishOrders>> = {
  "pad-kra-pao": {
    description: "Stir-fried with chili and holy basil, on rice, usually with minced pork",
    orders: withMeats("Pad kra pao", 1, [
      { meat: "minced-pork", name: "Minced pork" },
      { meat: "chicken", name: "Chicken" },
      { meat: "crispy-pork", name: "Crispy pork", words: 2 },
      { meat: "beef", name: "Beef" },
      { meat: "shrimp", name: "Shrimp" },
    ]),
  },
  "khao-man-gai": { orders: [{ id: "order-khao-man-gai", meaning: "Khao man gai" }] },
  "khao-pad": {
    description: "Fried rice with egg",
    orders: withMeats("Khao pad", 2, [
      { meat: "pork", name: "Pork" },
      { meat: "chicken", name: "Chicken" },
      { meat: "shrimp", name: "Shrimp" },
      { meat: "seafood", name: "Seafood" },
    ]),
  },
  "pad-thai": {
    description:
      "Stir-fried rice noodles with egg, tofu and peanuts, and usually with dried shrimp",
    orders: [
      ...withMeats("Pad thai", 1, [{ meat: "shrimp", name: "Fresh shrimp", words: 2 }]),
      {
        id: "order-pad-thai-plain",
        meaning: "Plain pad thai, usually with dried shrimp",
        choice: { meat: "plain", name: "Plain, usually with dried shrimp", from: 1, to: 2 },
      },
      ...withMeats("Pad thai", 1, [
        { meat: "chicken", name: "Chicken" },
        { meat: "seafood", name: "Seafood" },
      ]),
    ],
  },
  "khao-soi": {
    description: "Northern coconut curry soup with egg noodles",
    orders: withMeats("Khao soi", 1, [
      { meat: "chicken", name: "Chicken" },
      { meat: "beef", name: "Beef" },
    ]),
  },
  "pad-see-ew": {
    description: "Wide noodles stir-fried with dark soy sauce and egg",
    orders: withMeats("Pad see ew", 2, [
      { meat: "pork", name: "Pork" },
      { meat: "chicken", name: "Chicken" },
      { meat: "shrimp", name: "Shrimp" },
      { meat: "beef", name: "Beef" },
    ]),
  },
  "tom-yum-goong": {
    name: "Tom yum",
    description: "Hot and sour soup",
    orders: withMeats("Tom yum", 1, [
      { meat: "shrimp", name: "Shrimp" },
      { meat: "seafood", name: "Seafood" },
      { meat: "chicken", name: "Chicken" },
    ]),
  },
  "green-curry": {
    description: "Green coconut curry",
    advice: cookedInAdvance,
    orders: withMeats("Green curry", 1, [
      { meat: "chicken", name: "Chicken" },
      { meat: "pork", name: "Pork" },
      { meat: "beef", name: "Beef" },
    ]),
  },
  "som-tam": { orders: [{ id: "order-som-tam", meaning: "Som tam Thai" }] },
  "gai-yang": { orders: [{ id: "order-gai-yang", meaning: "Grilled chicken" }] },
  "khao-kha-moo": { orders: [{ id: "order-khao-kha-moo", meaning: "Khao kha moo" }] },
  "khao-mok-gai": { orders: [{ id: "order-khao-mok-gai", meaning: "Khao mok gai" }] },
  "khao-kai-jiao": {
    description: "Crispy Thai omelette of beaten egg, on rice",
    orders: [
      {
        id: "order-khao-kai-jiao-plain",
        meaning: "Plain khao kai jiao",
        choice: { meat: "plain", name: "Plain", from: 2, to: 2 },
      },
      ...withMeats("Khao kai jiao", 2, [
        { meat: "minced-pork", name: "Minced pork" },
        { meat: "shrimp", name: "Chopped shrimp" },
      ]),
    ],
  },
  joke: {
    description: "Rice porridge",
    orders: withMeats("Jok", 1, [
      { meat: "pork", name: "Pork" },
      { meat: "chicken", name: "Chicken" },
    ]),
  },
  "boat-noodles": {
    description:
      "Noodle soup in a dark, spiced broth, usually with meatballs and thickened with blood",
    aboutLine: atBoatNoodles,
    orders: withMeats(
      "Boat noodles",
      2,
      [
        { meat: "pork", name: "Pork" },
        { meat: "beef", name: "Beef" },
      ],
      "Thin noodles in nam tok soup",
    ),
  },
  "tom-yum-noodles": {
    description: "Hot, sour noodle soup with peanuts",
    aboutLine: thinNoodles,
    orders: withMeats(
      "Tom yum noodles",
      2,
      [
        { meat: "pork", name: "Pork" },
        { meat: "seafood", name: "Seafood" },
      ],
      "Thin tom yum noodles",
    ),
  },
  "rad-na": {
    description: "Noodles in thick gravy",
    orders: withMeats("Rad na", 1, [
      { meat: "pork", name: "Pork" },
      { meat: "chicken", name: "Chicken" },
      { meat: "shrimp", name: "Shrimp" },
      { meat: "seafood", name: "Seafood" },
    ]),
  },
  "massaman-curry": {
    description: "Rich coconut curry with peanuts",
    advice: cookedInAdvance,
    orders: withMeats("Massaman curry", 1, [
      { meat: "chicken", name: "Chicken" },
      { meat: "beef", name: "Beef" },
    ]),
  },
  "tom-kha-gai": {
    name: "Tom kha",
    description: "Coconut soup with galangal",
    orders: withMeats("Tom kha", 2, [
      { meat: "chicken", name: "Chicken" },
      { meat: "shrimp", name: "Shrimp" },
      { meat: "seafood", name: "Seafood" },
    ]),
  },
  "panang-curry": {
    description: "Thick, creamy coconut curry",
    advice: cookedInAdvance,
    orders: withMeats("Panang curry", 1, [
      { meat: "pork", name: "Pork" },
      { meat: "chicken", name: "Chicken" },
      { meat: "beef", name: "Beef" },
    ]),
  },
  "larb-moo": {
    name: "Larb",
    description: "Spicy minced meat salad from Isan",
    orders: withMeats("Larb", 1, [
      { meat: "pork", name: "Pork" },
      { meat: "chicken", name: "Chicken" },
      { meat: "duck", name: "Duck" },
    ]),
  },
  "nam-tok-moo": {
    name: "Nam tok",
    description: "Spicy grilled meat salad from Isan",
    aboutLine: "Nám-dtòk means waterfall. Here it is the name of the dish.",
    orders: withMeats("Nam tok", 1, [
      { meat: "pork", name: "Pork" },
      { meat: "beef", name: "Beef" },
    ]),
  },
  "hoi-tod": { orders: [{ id: "order-hoi-tod", meaning: "Hoi tod" }] },
  "pad-pak-boong": { orders: [{ id: "order-pad-pak-boong", meaning: "Pad pak boong" }] },
  "kana-moo-krob": {
    name: "Kana",
    description: "Chinese kale stir-fried with garlic and chili",
    orders: withMeats("Kana", 1, [
      { meat: "crispy-pork", name: "Crispy pork", words: 2 },
      { meat: "salted-fish", name: "Salted fish", words: 2 },
    ]),
  },
  "mango-sticky-rice": {
    orders: [{ id: "order-mango-sticky-rice", meaning: "Mango sticky rice" }],
  },
  "thai-iced-tea": { orders: [{ id: "order-thai-iced-tea", meaning: "Thai iced tea" }] },
  "mango-smoothie": { orders: [{ id: "order-mango-smoothie", meaning: "Mango smoothie" }] },
};

/**
 * Orders that begin with the name of the dish, which has `nameWords` Thai words. The choice is the rest of the line.
 * `said` is what those words mean, where people order by other words than the name of the dish.
 */
function withMeats(
  dish: string,
  nameWords: number,
  [usual, ...others]: readonly [MeatName, ...MeatName[]],
  said = dish,
): DishOrders["orders"] {
  const order = ({ meat, name, words = 1 }: MeatName): DishOrder => ({
    id: `order-${slugOf(dish)}-${slugOf(name)}`,
    meaning: `${said} with ${name.toLowerCase()}`,
    choice: { meat, name, from: nameWords, to: nameWords + words },
  });
  return [order(usual), ...others.map(order)];
}

function slugOf(name: string): string {
  return name.toLowerCase().replaceAll(" ", "-");
}
