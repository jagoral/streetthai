import type { DishSummary } from "@streetthai/content";
import { suits, type TasteChoice } from "../food/taste-choice.ts";
import { asksAboutFood, smallWords, wordsOf } from "./matching.ts";

/** The dishes of Food that a search by taste leads to. */
export interface FoundTaste {
  readonly chosen: readonly TasteChoice[];
  /** The dishes that suit, at least one. */
  readonly dishes: readonly DishSummary[];
}

/**
 * The choices of Food that `text` asks for, as "spicy" and "food that is not fried" do. The text has to say
 * nothing else: "no fried egg", "no chili" and "is this spicy" ask what is in a dish, which no choice answers.
 */
export function findTaste(dishes: readonly DishSummary[], text: string): FoundTaste | undefined {
  if (asksAboutFood(text)) return undefined;
  const said = wordsOf(text)
    .filter((word) => !smallWords.has(word) && !aroundTaste.has(word))
    .join(" ");
  const chosen = tastes.get(said);
  if (chosen === undefined) return undefined;
  const suiting = dishes.filter(({ slug }) => suits(slug, chosen));
  return suiting.length === 0 ? undefined : { chosen, dishes: suiting };
}

const tastes: ReadonlyMap<string, readonly TasteChoice[]> = new Map([
  ...sayings(["spicy"], "spicy"),
  ...sayings(["no spicy", "non spicy", "spicy no", "no spice", "mild"], "not-spicy"),
  ...sayings(["no fried", "non fried", "fried no"], "not-fried"),
  ...sayings(["no spicy no fried", "no fried no spicy"], "not-spicy", "not-fried"),
  ...sayings(["spicy no fried", "spicy but no fried"], "spicy", "not-fried"),
]);

/** Words beside a taste that change nothing about it. */
const aroundTaste: ReadonlySet<string> = new Set(
  "food foods dish dishes meal meals thai something anything only too really".split(" "),
);

function sayings(
  said: readonly string[],
  ...chosen: readonly TasteChoice[]
): readonly (readonly [string, readonly TasteChoice[]])[] {
  return said.map((text) => [text, chosen]);
}
