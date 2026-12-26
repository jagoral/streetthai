import { dishTastes, type DishTaste } from "@streetthai/content";

/** What a Learner chooses the dishes of Food by. */
export type TasteChoice = "not-spicy" | "spicy" | "not-fried";

interface ChoiceWords {
  readonly id: TasteChoice;
  readonly name: string;
  /** What the choice promises, and what it does not. */
  readonly says: string;
  readonly has: (taste: DishTaste) => boolean;
}

/** The choices in the order they stand in. */
export const tasteChoices: readonly ChoiceWords[] = [
  {
    id: "not-spicy",
    name: "Not spicy",
    says: "Usually without a chili taste. A sauce beside the dish can be spicy.",
    has: ({ heat }) => heat === "not-spicy",
  },
  {
    id: "spicy",
    name: "Spicy",
    says: "Usually spicy.",
    has: ({ heat }) => heat === "spicy",
  },
  {
    id: "not-fried",
    name: "Not fried",
    says: "The main part is not fried. Some of these dishes are rich or oily, and some come with a fried topping.",
    has: ({ isFried }) => isFried === false,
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

/** The heading over the chosen dishes, such as "Not spicy and not fried: 7 dishes". */
export function chosenTitle(chosen: readonly TasteChoice[], count: number): string {
  const [first = "", ...others] = chosenOf(chosen).map(({ name }) => name);
  const names = [first, ...others.map((name) => name.toLowerCase())].join(" and ");
  return `${names}: ${count} ${count === 1 ? "dish" : "dishes"}`;
}

/** What the choices promise together. */
export function chosenSays(chosen: readonly TasteChoice[]): string {
  return chosenOf(chosen)
    .map(({ says }) => says)
    .join(" ");
}

function chosenOf(chosen: readonly TasteChoice[]): readonly ChoiceWords[] {
  return tasteChoices.filter(({ id }) => chosen.includes(id));
}
