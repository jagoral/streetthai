import {
  wordGroups,
  type DishSummary,
  type PhraseSummary,
  type WholeWordSet,
} from "@streetthai/content";
import { extraSetWords, extraWords } from "./extra-words.ts";
import { asksAboutFood, formsOf, no, smallWords, wordsOf } from "./matching.ts";
import { isOtherWord, otherWordsFor } from "./other-words.ts";

/**
 * Whether the text names a food, a diet or something that is refused. It only decides how early the page says
 * how dishes are found. A food that is missing here still has that line, at the end, because it is not
 * plainly something else.
 */
export function namesFood(text: string): boolean {
  const words = wordsOf(text);
  const typed = ` ${words.join(" ")} `;
  return (
    words.some((word) => formsOf(word).some((form) => known.has(form))) ||
    foods.some((food) => typed.includes(` ${food} `)) ||
    mayRefuseFood(words)
  );
}

/** Whether the text asks for food as such, and names no single one: the page of all dishes answers it. */
export function asksForAllDishes(text: string): boolean {
  const words = wordsOf(text);
  return (
    words.length === 1 &&
    ["food", "foods", "dish", "dishes", "menu", "menus", "eat"].includes(words.join())
  );
}

/** The texts of the app that can show that a word has nothing to do with food. */
export interface TextsOfApp {
  readonly sets: readonly Pick<WholeWordSet, "id" | "title" | "words">[];
  readonly phrases: readonly Pick<PhraseSummary, "id" | "meaning">[];
  readonly dishes: readonly Pick<DishSummary, "name" | "description">[];
}

/**
 * Whether the text is plainly not about food, as "friend" and "thank you", so that how dishes are found would
 * be nonsense. When in doubt it is not: every word that carries meaning has to be a whole word that the app
 * says, and never beside a food or about a dish. So an unknown word, one that is still being typed, and a
 * name in another language all count as a possible food.
 */
export function isPlainlyNoFood(text: string, where: TextsOfApp): boolean {
  const typed = wordsOf(text);
  if (typed.every((word) => refusals.has(word))) return false;
  if (namesFood(text) || asksAboutFood(text) || typed.some(isAboutEating)) return false;
  if (typed.some(startsFood)) return false;
  const meant = typed.filter((word) => !smallWords.has(word));
  if (meant.length === 0) return typed.length > 1;
  const { eatingBesideWord, texts } = textsOf(where);
  const ofDishes = textOfDishes(where);
  return meant.every((word) => {
    const forms = [...formsOf(word), ...(isOtherWord(word) ? otherWordsFor(word) : [])];
    const parts = forms.map((form) => ` ${form} `);
    if (parts.some((part) => ofDishes.includes(part))) return false;
    const found = forms.flatMap((form) => {
      if (!form.includes(" ")) return eatingBesideWord.get(form) ?? [];
      return texts.filter(({ said }) => said.includes(` ${form} `)).map((one) => one.isOfEating);
    });
    return found.length > 0 && !found.includes(true);
  });
}

/** What people avoid, in English and as menus write it in Latin letters. None of them finds a dish. */
export const foods = [
  "almond bacon banana basil bean beef blood broth butter cashew celery cheese chicken chili chilli cockle",
  "clam coconut coriander crab cream dairy duck egg eggplant fish galangal garlic gluten honey kale",
  "lard leek lime liver lobster lupin mango meat milk mollusc msg mushroom mussel mustard noodle nut offal",
  "onion oyster papaya peanut pepper pork prawn rice salt sausage seafood sesame shallot shellfish",
  "shrimp soy squid sugar tamarind tofu tomato vegetable wheat",
  "moo mu goong kung gung gai kai khai nuea neua pla poo pu hoi pak phak kana het tua khao mamuang",
  "som horapa manao tomato potato mussels",
]
  .flatMap((line) => line.split(" "))
  .filter((food) => food !== "noodle")
  .concat(
    ["coconut milk", "crispy pork", "dried shrimp", "fish sauce", "holy basil", "minced pork"],
    ["morning glory", "oyster sauce", "peanut butter", "pork leg", "shrimp paste", "soy sauce"],
    [
      "thai basil",
      "water spinach",
      "chicken fat",
      "pak bung",
      "pak boong",
      "bai krapao",
      "kha moo",
    ],
    ["moo krob", "dark soy sauce", "fried mussels", "eggs on rice", "grilled pork", "pork sausage"],
  );

const known: ReadonlySet<string> = new Set([
  ...foods,
  "chilies",
  "chillies",
  "vegetarian",
  "vegan",
  "meatless",
  "halal",
  "kosher",
]);

const refusals: ReadonlySet<string> = new Set([no, "free"]);

/** What stands beside a "no" in everyday sentences such as "no problem" and "I don't understand". */
const besideNo: ReadonlySet<string> = new Set(
  "problem problems worry worries thank thanks idea mind sure yet now understand know remember speak".split(
    " ",
  ),
);

/** "No shrimp" and "sugar free", but neither "no" alone nor "no problem". */
function mayRefuseFood(words: readonly string[]): boolean {
  if (words.length < 2 || !words.some((word) => refusals.has(word))) return false;
  const others = words.filter(
    (word) => !refusals.has(word) && (word === "eat" || !smallWords.has(word)),
  );
  return others.length === 0 || !others.every((word) => besideNo.has(word));
}

/** Words around food that name none. A text with one of them says nothing about its other words. */
const aroundFood: ReadonlySet<string> = new Set(
  [
    "eat eating ate food meal breakfast lunch dinner supper snack hungry thirsty drink drinking restaurant",
    "cook cooking cooked chef kitchen menu order dish plate bowl spoon fork knife chopstick glass cup bottle straw ice",
    "taste tasty delicious yummy sweet sour salty spicy bitter bland spice hot fresh raw fried grilled boiled",
    "steamed roast roasted diet ingredient contain contains inside with safe allergic allergy intolerant",
    "water juice coffee tea beer wine alcohol whisky soda smoothie shake bread cake dessert soup salad curry",
    "fruit orange apple lemon grape melon watermelon pineapple durian rambutan mangosteen lychee longan guava",
    "strawberry sauce oil herb corn potato carrot cucumber stall takeaway portion piece",
    "animal ant snake insect frog bird cow pig goat lamb stomach stomachache belly peel mai",
  ].flatMap((line) => line.split(" ")),
);

/** "sea" can become "seafood". */
function startsFood(word: string): boolean {
  return word.length > 1 && foods.some((food) => food.startsWith(word));
}

/** The title of these sets says that every word is about food, and so does "Animals". A longer title does not. */
const foodSets: ReadonlySet<string> = new Set(
  wordGroups.filter(({ title }) => title === "Food and drink").flatMap(({ setIds }) => setIds),
);

function isAboutEating(word: string): boolean {
  return formsOf(word).some((form) => aroundFood.has(form) || known.has(form));
}

interface SaidInApp {
  /** In single words, with a space at both ends. */
  readonly said: string;
  /** Whether one of its words is about eating. */
  readonly isOfEating: boolean;
}

interface TextsBefore {
  readonly texts: readonly SaidInApp[];
  /** For every word that the app says, whether one of the texts with it is about eating. */
  readonly eatingBesideWord: ReadonlyMap<string, boolean>;
}

const textsBefore = new WeakMap<TextsOfApp["phrases"], TextsBefore>();
const dishesBefore = new WeakMap<TextsOfApp["dishes"], string>();

/** The names and descriptions of all dishes in single words, with a space at both ends. */
function textOfDishes({ dishes }: TextsOfApp): string {
  const before = dishesBefore.get(dishes);
  if (before !== undefined) return before;
  const said = dishes.flatMap(({ name, description }) => wordsOf(`${name} ${description}`));
  const text = ` ${said.join(" ")} `;
  dishesBefore.set(dishes, text);
  return text;
}

/**
 * Every phrase with its extra words, and every word of a Word Set with the name of its set, in single words
 * with a space at both ends. They are kept, because each letter that the Learner types asks for them.
 */
function textsOf({ sets, phrases }: TextsOfApp): TextsBefore {
  const before = textsBefore.get(phrases);
  if (before !== undefined) return before;
  const eatingBesideWord = new Map<string, boolean>();
  const texts = [
    ...phrases.flatMap(({ id, meaning }) => [meaning, ...(extraWords[id] ?? [])]),
    ...sets.flatMap(({ id, title, words }) => [
      ...(foodSets.has(id) || wordsOf(title).every(isAboutEating)
        ? words.map(({ meaning }) => `${title} ${meaning}`)
        : [...wordsOf(title), ...words.map(({ meaning }) => meaning)]),
      ...(extraSetWords[id] ?? []),
    ]),
  ].map((text) => {
    const words = wordsOf(text);
    const isOfEating = words.some(isAboutEating);
    for (const word of words) {
      eatingBesideWord.set(word, isOfEating || eatingBesideWord.get(word) === true);
    }
    return { said: ` ${words.join(" ")} `, isOfEating };
  });
  const all = { texts, eatingBesideWord };
  textsBefore.set(phrases, all);
  return all;
}
