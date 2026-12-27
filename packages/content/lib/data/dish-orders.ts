/** Everything a Learner can choose for a dish. The picture of the plate goes by it, the same in every dish. */
export const dishMeats = [
  "minced-pork",
  "pork",
  "crispy-pork",
  "chicken",
  "beef",
  "shrimp",
  "seafood",
  "plain",
] as const;

export type DishMeat = (typeof dishMeats)[number];

/** What a Learner chooses in a short order. */
export interface DishChoice {
  readonly meat: DishMeat;
  /** What its button says. */
  readonly name: string;
  /** Its place among the words of the line: from this word on, and up to but without the word `to`. */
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
  /** What a Learner should know before the choice. */
  readonly advice?: string;
}

const cookedInAdvance = "Curry stalls cook it in advance. Ask what they have today.";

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
    description: "Stir-fried with chili and holy basil, on rice, sometimes with a fried egg",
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
};

/** Orders that begin with the name of the dish, which has `nameWords` Thai words. The choice is the rest of the line. */
function withMeats(
  dish: string,
  nameWords: number,
  [usual, ...others]: readonly [MeatName, ...MeatName[]],
): DishOrders["orders"] {
  const order = ({ meat, name, words = 1 }: MeatName): DishOrder => ({
    id: `order-${slugOf(dish)}-${slugOf(name)}`,
    meaning: `${dish} with ${name.toLowerCase()}`,
    choice: { meat, name, from: nameWords, to: nameWords + words },
  });
  return [order(usual), ...others.map(order)];
}

function slugOf(name: string): string {
  return name.toLowerCase().replaceAll(" ", "-");
}
