import { formsOf, no, wordsOf } from "./matching.ts";

/**
 * Whether the text names a food, a diet or something that is refused. It only decides how early the page says
 * how dishes are found. A food that is missing here still has that line, at the end.
 */
export function namesFood(text: string): boolean {
  const words = wordsOf(text);
  const typed = ` ${words.join(" ")} `;
  return (
    words.some((word) => refusals.has(word) || formsOf(word).some((form) => known.has(form))) ||
    foods.some((food) => typed.includes(` ${food} `))
  );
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
