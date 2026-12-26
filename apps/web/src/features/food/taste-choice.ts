import { dishTastes, type DishTaste } from "@streetthai/content";

/** What a Learner chooses the dishes of Food by. */
export type TasteChoice = "not-spicy" | "spicy" | "not-fried";

interface ChoiceWords {
  readonly id: TasteChoice;
  readonly name: string;
  /** What the choice promises, and what it does not. */
  readonly says: string;
  /** The same in few words, for two choices together: the promise, and what can still be different. */
  readonly promise: string;
  readonly exception?: string;
  readonly has: (taste: DishTaste) => boolean;
  /** How far a dish that has it is from the best one: 0 stands first. */
  readonly distance: (taste: DishTaste) => number;
}

/** The choices in the order they stand in. */
export const tasteChoices: readonly ChoiceWords[] = [
  {
    id: "not-spicy",
    name: "Not spicy",
    says: "Usually without a chili taste. A sauce or chili beside the dish can be spicy.",
    promise: "usually without a chili taste",
    exception: "a sauce or chili beside it can be spicy",
    has: ({ heat }) => heat === "not-spicy",
    distance: ({ hotBeside, isPeppery }) => (hotBeside === undefined && !isPeppery ? 0 : 1),
  },
  {
    id: "spicy",
    name: "Spicy",
    says: "Usually spicy.",
    promise: "usually spicy",
    has: ({ heat }) => heat === "spicy",
    distance: ({ words }) => (words[0] === "very spicy" ? 0 : 1),
  },
  {
    id: "not-fried",
    name: "Not fried",
    says: "The main part is not fried. Some of these dishes are rich or oily, and some come with a fried topping.",
    promise: "the main part is not fried",
    exception: "a topping can be fried",
    has: ({ isFried }) => isFried === false,
    distance: ({ words }) => (words.includes("light") ? 0 : words.includes("rich") ? 2 : 1),
  },
];

/** The choices after a press on `id`. Spicy and not spicy take each other's place, because no dish is both. */
export function afterPress(
  chosen: readonly TasteChoice[],
  id: TasteChoice,
): readonly TasteChoice[] {
  if (chosen.includes(id)) return chosen.filter((other) => other !== id);
  const replaced = id === "spicy" ? "not-spicy" : id === "not-spicy" ? "spicy" : undefined;
  return tasteChoices
    .map((choice) => choice.id)
    .filter((other) => other === id || (other !== replaced && chosen.includes(other)));
}

/** Whether a dish has everything that is chosen. A dish without a known taste has nothing. */
export function suits(slug: string, chosen: readonly TasteChoice[]): boolean {
  const taste = dishTastes[slug];
  if (taste === undefined) return chosen.length === 0;
  return chosenOf(chosen).every(({ has }) => has(taste));
}

interface NamedDish {
  readonly slug: string;
}

/** The dishes that suit, in their order, but what fits the choices best comes first. */
export function suiting<T extends NamedDish>(
  dishes: readonly T[],
  chosen: readonly TasteChoice[],
): readonly T[] {
  const distance = ({ slug }: T) => {
    const taste = dishTastes[slug];
    if (taste === undefined) return 0;
    return chosenOf(chosen).reduce((sum, choice) => sum + choice.distance(taste), 0);
  };
  return dishes
    .filter(({ slug }) => suits(slug, chosen))
    .toSorted((one, other) => distance(one) - distance(other));
}

/**
 * The dishes that stand neither under Spicy nor under Not spicy, because they are a little spicy, but have
 * everything else that is chosen. None when the choice says nothing about spicy.
 */
export function aLittleSpicy<T extends NamedDish>(
  dishes: readonly T[],
  chosen: readonly TasteChoice[],
): readonly T[] {
  const others = chosen.filter((id) => id !== "spicy" && id !== "not-spicy");
  if (others.length === chosen.length) return [];
  return dishes.filter(({ slug }) => dishTastes[slug]?.heat === "a-little" && suits(slug, others));
}

/** The heading over the chosen dishes, such as "Not spicy and not fried: 7 dishes". */
export function chosenTitle(chosen: readonly TasteChoice[], count: number): string {
  return `${chosenName(chosen)}: ${count} ${count === 1 ? "dish" : "dishes"}`;
}

/** The names of the choices together, such as "Not spicy and not fried". */
export function chosenName(chosen: readonly TasteChoice[]): string {
  const [first = "", ...others] = chosenOf(chosen).map(({ name }) => name);
  return [first, ...others.map((name) => name.toLowerCase())].join(" and ");
}

/** What the choices promise together, in at most two sentences for two choices. */
export function chosenSays(chosen: readonly TasteChoice[]): string {
  const choices = chosenOf(chosen);
  if (choices.length < 2) return choices.map(({ says }) => says).join("");
  const promises = choices.map(({ promise }) => promise);
  const exceptions = choices.flatMap(({ exception }) => exception ?? []);
  return [promises, exceptions].map(sentenceOf).join(" ");
}

function sentenceOf(parts: readonly string[]): string {
  const text = parts.join(", and ");
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}.`;
}

function chosenOf(chosen: readonly TasteChoice[]): readonly ChoiceWords[] {
  return tasteChoices.filter(({ id }) => chosen.includes(id));
}
