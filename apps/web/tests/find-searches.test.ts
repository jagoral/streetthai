import { createContentCatalog, wordGroups } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { expect, test } from "vitest";
import { dishKinds, findDishes } from "../src/features/words/dish-search.ts";
import {
  extraDishWords,
  extraSetWords,
  extraTopicWords,
  extraWords,
} from "../src/features/words/extra-words.ts";
import { foods, isPlainlyNoFood, namesFood } from "../src/features/words/foods.ts";
import { findWords, isNothing } from "../src/features/words/find-words.ts";
import { remembered } from "../src/features/words/remembered.ts";

const { phrases, topics, loadLists } = createContentCatalog("internal", committedLibrary);
const { wordSets: sets, dishes } = await loadLists();

/** What the app finds for `text`. Many tests look for the same foods, and the answer to one text is always the same. */
const find = remembered((text: string) => {
  const found = findWords({ sets, phrases, topics, dishes }, text);
  if (found === undefined) throw new Error(`"${text}" is too short to look for`);
  return found;
});

/** What beginners type, most of it from the learner tests, and the phrase that has to come first. */
const searches: readonly (readonly [typed: string, phraseId: string])[] = [
  ["toilet", "where-toilet"],
  ["where is the toilet", "where-toilet"],
  ["Where's the bathroom?", "where-toilet"],
  ["taxi", "to-this-place"],
  ["taxi driver", "to-this-place"],
  ["driver", "to-this-place"],
  ["stop", "stop-here"],
  ["pull over", "stop-here"],
  ["petrol station", "fill-it-up"],
  ["where is the gas station", "fill-it-up"],
  ["less sugar", "less-sweet"],
  ["no spice", "not-spicy"],
  ["spicy no", "not-spicy"],
  ["not too spicy", "less-spicy"],
  ["can i pay by card", "can-i-pay-by-card"],
  ["too expensive", "bit-expensive"],
  ["slow down", "drive-slower"],
  ["how do i get there", "how-to-get-there"],
  ["free", "free-tonight"],
  ["no sugar", "no-sugar"],
  ["no spicy", "not-spicy"],
  ["without chili", "no-chili"],
  ["can i have water", "bottle-of-water"],
  ["cold drink", "bottle-of-water"],
  ["cold water", "bottle-of-water"],
  ["can i have a cold drink", "bottle-of-water"],
  ["i want a drink", "bottle-of-water"],
  ["i'm so thirsty", "bottle-of-water"],
  ["very hot", "so-hot-today"],
  ["not too hot", "not-spicy"],
  ["i want something cold to drink", "bottle-of-water"],
  ["i am thirsty", "bottle-of-water"],
  ["the food is too hot", "not-spicy"],
  ["bill", "check-bill"],
  ["how much", "how-much"],
  ["how much is this", "how-much"],
  ["pay", "can-i-pay-by-card"],
  ["credit card", "can-i-pay-by-card"],
  ["doctor", "to-hospital"],
  ["i need a doctor", "to-hospital"],
  ["emergency", "help-me"],
  ["help", "help-me"],
  ["help me", "help-me"],
  ["ambulance", "call-an-ambulance"],
  ["hospital", "to-hospital"],
  ["police", "call-the-police"],
  ["hurt", "call-an-ambulance"],
  ["i am sick", "dont-feel-well"],
  ["i'm lost", "im-lost"],
  ["i cannot", "i-cant"],
  ["i do not understand", "dont-understand"],
  ["what is your name", "whats-your-name"],
  ["my name is", "my-name-sam"],
  ["how are you", "hows-it-going"],
  ["good morning", "hello"],
  ["thank you very much", "thank-you-so-much"],
  ["what is this", "whats-this"],
  ["bus station", "where-bus-stop"],
  ["invoice", "receipt-please"],
  ["table for four", "for-four-people"],
  ["my friend is sick", "my-friend-is-ill"],
  ["booking", "have-a-booking"],
  ["where can i buy a sim card", "sim-card"],
  ["yes", "thats-right"],
  ["yeah", "thats-right"],
  ["yep", "thats-right"],
  ["correct", "thats-right"],
  ["no", "it-isnt"],
  ["nope", "it-isnt"],
  ["ok", "ok-can-do"],
  ["okay", "ok-can-do"],
  ["sure", "ok-can-do"],
  ["maybe", "maybe"],
  ["of course", "of-course"],
  ["great", "great"],
  ["good idea", "good-idea"],
  ["i see", "oh-i-see"],
  ["see you later", "see-you-later"],
];

test.each(searches)("“%s” finds %s first", (typed, id) => {
  expect(phraseIds(typed)[0]).toBe(id);
});

test.each(["help", "emergency", "ambulance", "hospital", "doctor", "police"])(
  "“%s” shows its free phrase over the words",
  (typed) => {
    const found = findWords({ sets, phrases, topics, dishes }, typed);
    expect(found?.phrasesFirst).toBe(true);
    expect(found?.phrases[0]?.phrase.access).toBe("free");
  },
);

test("“help” shows every free phrase that calls for help before the locked ones", () => {
  expect(phraseIds("help").slice(0, 4).toSorted()).toEqual([
    "call-an-ambulance",
    "call-the-police",
    "help-me",
    "to-hospital",
  ]);
});

test.each([
  ["som tam", "som-tam"],
  ["somtam", "som-tam"],
  ["papaya salad", "som-tam"],
  ["pad thai", "pad-thai"],
  ["fried rice", "khao-pad"],
  ["chicken rice", "khao-man-gai"],
  ["can i have fried rice", "khao-pad"],
  ["one fried rice please", "khao-pad"],
  ["i want to eat noodles", "boat-noodles"],
  ["sticky rice", "sticky-rice"],
  ["thai tea", "thai-iced-tea"],
  ["i want to drink thai tea", "thai-iced-tea"],
  ["noodle soup", "boat-noodles"],
  ["curry", "green-curry"],
  ["curries", "green-curry"],
  ["thai salad", "som-tam"],
  ["thai omelette", "khao-kai-jiao"],
  ["stir-fry", "pad-kra-pao"],
  ["dessert", "mango-sticky-rice"],
  ["pad thai noodles", "pad-thai"],
  ["khao m", "khao-man-gai"],
  ["chicken ric", "khao-man-gai"],
  ["two pad thai please", "pad-thai"],
  ["noodle dishes", "boat-noodles"],
  ["tom yum soup", "tom-yum-goong"],
  ["tom yum", "tom-yum-goong"],
  ["tomyum", "tom-yum-goong"],
  ["fried noodles", "pad-thai"],
  ["where can i eat pad thai", "pad-thai"],
  ["sticky rice with mango", "mango-sticky-rice"],
  ["congee", "joke"],
  ["jok", "joke"],
  ["joke", "joke"],
  ["mango smoothies", "mango-smoothie"],
  ["mango shake", "mango-smoothie"],
])("“%s” finds the dish %s first", (typed, slug) => {
  expect(slugs(typed)[0]).toBe(slug);
});

test("a search for a smoothie finds the dish beside the watermelon shake, and mango alone finds no dish", () => {
  for (const typed of ["smoothie", "shake", "fruit shake"]) {
    expect(slugs(typed)).toEqual(["mango-smoothie"]);
  }
  expect(phraseIds("smoothie")).toContain("watermelon-shake");
  expect(phraseIds("shake")).toContain("watermelon-shake");
  expect(slugs("mango")).toEqual([]);
});

test("a question about what is there finds no dish, because a description does not name everything", () => {
  const typed = [
    "what is in pad thai",
    "does laab have pork",
    "is there peanut in phad thai",
    "pad krapow no egg",
    "water",
    "is there soy",
    "is there garlic",
    "are there eggs",
    "is there coconut",
    "noodles without shrimp",
    "pad thai no egg",
    "peanuts",
  ];
  expect(typed.flatMap(slugs)).toEqual([]);
  expect(phraseIds("is there wifi")).toEqual(["wifi-password"]);
});

test("a food finds no dish, also when the description of every dish names it", () => {
  for (const food of ["peanut", "peanuts", "with peanuts", "shrimp", "egg"]) {
    const named = dishes.map((dish) => ({
      ...dish,
      description: `${dish.description} It comes with ${food}.`,
    }));
    expect(findDishes(named, food)).toEqual([]);
    expect(findWords({ sets, phrases, topics, dishes: named }, food)?.dishes).toEqual([]);
  }
});

test("a search for food without something, for an allergy or for a diet finds no dish", () => {
  const typed = [
    "no pork",
    "free of pork",
    "except pork",
    "which dish has no pork",
    "hold the egg",
    "food without egg",
    "gluten free",
    "without egg",
    "dish without pork",
    "no peanuts",
    "cannot eat pork",
    "chicken no egg",
    "noodles no pork",
    "w/o pork",
    "avoid shrimp",
    "i dont like shrimp",
    "peanut free",
    "shrimp free",
    "egg free",
    "pork-free noodles",
    "eggless",
    "gluten",
    "allergic to shrimp",
    "egg allergy",
    "shrimp intolerance",
    "shrimp makes me sick",
    "vegetarian",
    "vegan",
    "meatless",
    "halal",
    "kosher",
    "not spicy",
    "non-spicy",
  ];
  expect(typed.filter((text) => slugs(text).length > 0)).toEqual([]);
});

test("no description of a dish promises a diet, so a search for one can find none", () => {
  const promise = /\b(?:vegan|vegetarian|halal|kosher|free|without|no)\b/i;
  expect(dishes.filter(({ description }) => promise.test(description))).toEqual([]);
});

test("every other spelling finds exactly the dishes it stands for", () => {
  const owners = Map.groupBy(
    Object.entries(extraDishWords).flatMap(([slug, words]) =>
      words.map((word) => ({ slug, word })),
    ),
    ({ word }) => word,
  );
  expect([...owners.keys()].map((word) => [word, dishSlugs(word).toSorted()])).toEqual(
    [...owners].map(([word, dish]) => [word, dish.map(({ slug }) => slug).toSorted()]),
  );
  const shared = [...owners].flatMap(([word, { length }]) => (length > 1 ? [word] : []));
  expect(shared.toSorted()).toEqual([
    "guay teow",
    "kuai tiao",
    "kuay teow",
    "kuay tiao",
    "kuay tiew",
    "kway teow",
    "tom yam",
    "tom yum",
    "tomyam",
    "tomyum",
  ]);
  expect(Object.keys(extraDishWords).toSorted()).toEqual(dishes.map(({ slug }) => slug).toSorted());
  expect(slugs("one pad krapow please")).toEqual(["pad-kra-pao"]);
  expect(slugs("Som Tum")).toEqual(["som-tam"]);
  expect(slugs("kapao")).toEqual(["pad-kra-pao"]);
  expect(slugs("phad")).toContain("pad-thai");
});

test("every dish is the first dish for its own name", () => {
  expect(dishes.filter(({ name, slug }) => dishSlugs(name)[0] !== slug)).toEqual([]);
});

test("a pharmacy is found by its other names, and a police station by police", () => {
  expect(["chemist", "drugstore"].map((text) => wordsFor(text)[0])).toEqual([
    "pharmacy",
    "pharmacy",
  ]);
  expect(wordsFor("police")).toContain("police station");
});

test("a number is left out for a dish, and never for a phrase", () => {
  expect(slugs("two fried rice")[0]).toBe("khao-pad");
  expect(phraseIds("three nights")).toEqual([]);
  expect(phraseIds("table for four")).not.toContain("table-for-two");
});

test("no word of a description finds a dish, unless it says what kind of dish it is", () => {
  const kinds = new Set(
    dishKinds.flatMap(({ said }) => said.filter((kind) => !kind.includes(" "))).flatMap(bothForms),
  );
  const described = new Set(
    dishes.flatMap(({ description }) => description.toLowerCase().match(/\p{L}+/gu) ?? []),
  );
  const others = [...described].filter((word) => word.length > 1 && !kinds.has(word));
  expect(others).toEqual(expect.arrayContaining(["egg", "shrimp", "pork", "rice", "mango"]));
  expect(others.filter(findsDish)).toEqual([]);
});

test("a food finds no dish, alone, as a plural, in a sentence and with a kind of dish", () => {
  const typed = foods.flatMap((food) => [
    ...bothForms(food),
    `with ${food}`,
    `dish with ${food}`,
    `${food} dish`,
    `${food} dishes`,
    `dishes with ${food}`,
    `i want ${food}`,
    `thai ${food}`,
    `two ${food}`,
    `noodles with ${food}`,
    `${food} noodles`,
    `${food} soup`,
  ]);
  expect(typed.filter(findsDish)).toEqual([]);
  expect(
    ["shrimp", "eggs", "with egg", "dish with shrimp", "shrimp dishes"].flatMap(slugs),
  ).toEqual([]);
});

test("a food that is still being typed finds no dish", () => {
  const begun = foods.flatMap((food) =>
    Array.from({ length: food.length - 1 }, (_, index) => food.slice(0, index + 2)),
  );
  expect([...new Set(begun)].filter(findsDish)).toEqual([]);
});

test("a dish that somebody refuses, or asks about, is not found", () => {
  const names = [...dishes.map(({ name }) => name), ...Object.values(extraDishWords).flat()];
  const refused = names.flatMap((name) => [
    ...["no", "not", "without", "never", "without shrimp"].map((refusal) => `${name} ${refusal}`),
    `no ${name}`,
    `can i eat ${name}`,
    `should i eat ${name}`,
    `${name} i can eat`,
    `what does ${name} have`,
  ]);
  expect(refused.filter(findsDish)).toEqual([]);
});

test("every food and diet finds no dish beside its words and phrases, so the page says how dishes are found", () => {
  const typed = [...foods, "vegetarian", "vegan", "fried egg", "nom", "halal", "kosher"];
  expect(typed.filter((text) => find(text).dishes.length > 0)).toEqual([]);
});

test("a food, a diet and a refusal are known, so the line on dishes stands over the other results", () => {
  const typed = [
    ...foods,
    "eggs",
    "with egg",
    "dish with shrimp",
    "Fried egg",
    "peanuts",
    "chillies",
    "vegetarian",
    "vegan",
    "halal",
    "kosher",
    "no egg",
    "without meat",
    "gluten free",
  ];
  expect(typed.filter((text) => !namesFood(text))).toEqual([]);
  const others = ["taxi", "toilet", "numbers", "plane", "how much", "coffee shop", "good morning"];
  expect(others.filter(namesFood)).toEqual([]);
});

test("the page says how dishes are found for every food, also for one that the app does not know", () => {
  const moreFoods = [
    "abalone anchovy apricot artichoke asparagus aubergine avocado bamboo barley beetroot biscuit blueberry",
    "bouillon broccoli buckwheat cabbage caffeine calamari caramel carp cauliflower caviar cereal cherry chestnut",
    "chives chocolate cinnamon clove cocoa cod corn courgette couscous crayfish cucumber cumin custard dates",
    "dill eel endive fennel fenugreek fig flour frog gelatin ghee ginger goat grapefruit ham hazelnut herring",
    "jackfruit jelly ketchup kidney kiwi lactose lamb lemongrass lentil lettuce linseed lychee macadamia",
    "mackerel margarine mayonnaise millet mint miso mustard mutton nutmeg oats octopus okra olive oregano",
    "ostrich parsley pasta peach pear peas pecan pistachio plum pomegranate poppy prune pumpkin quinoa rabbit",
    "radish raisin raspberry rye saffron salmon sardine scallop seaweed seitan snail soybean spinach strawberry",
    "sulphite sunflower taro thyme trout tuna turkey turmeric turnip vanilla veal vinegar walnut wasabi",
    "whey yeast yoghurt zucchini",
  ].flatMap((line) => line.split(" "));
  const inFoodSets = wordGroups
    .filter(({ title }) => title === "Food and drink")
    .flatMap(({ setIds }) => sets.filter(({ id }) => setIds.includes(id)))
    .flatMap(({ title, words }) => [title, ...words.map(({ meaning }) => meaning)]);
  expect(inFoodSets.length).toBeGreaterThan(moreFoods.length / 4);
  const onPlates = dishes.flatMap(
    ({ description }) => description.toLowerCase().match(/\p{L}{2,}/gu) ?? [],
  );
  const alone = [...foods, ...moreFoods, ...inFoodSets, ...onPlates];
  const typed = [
    ...alone,
    ...foods.flatMap((food) => [food.slice(0, 2), food.slice(0, 3)]),
    ...[...foods, ...moreFoods].flatMap((food) => [
      ...bothForms(food),
      `no ${food}`,
      `${food} free`,
      `without ${food}`,
      `is there ${food}`,
      `my friend and ${food}`,
      `where is the ${food}`,
    ]),
    "vegetarian",
    "vegan",
    "halal",
    "kosher",
    "diet",
    "keto",
    "coeliac",
    "lactose intolerant",
    "allergy",
    "allergic",
    "my friend is allergic",
    "ingredients",
    "what is inside",
    "food",
    "restaurant",
    "menu",
    "i am hungry",
    "is it safe",
    "no",
    "not",
    "without",
    "free",
    "none",
    "dog",
    "elephant",
  ];
  expect([...new Set(typed)].filter((text) => !saysHowDishesAreFound(text))).toEqual([]);
});

test("a search that is plainly about something else does not say how dishes are found", () => {
  const typed = [
    "friend",
    "friends",
    "toilet",
    "bathroom",
    "where is the toilet",
    "thank you",
    "thanks",
    "how are you",
    "my name is",
    "how much",
    "i'm lost",
    "bus stop",
    "taxi",
    "airport",
    "hello",
    "goodbye",
    "monday",
    "numbers",
    "sleep",
    "work",
    "left and right",
    "doctor",
    "hotel",
    "passport",
  ];
  expect(typed.filter(saysHowDishesAreFound)).toEqual([]);
});

test("food as such leads to all dishes, and a single food, a diet or a refusal never does", () => {
  const typed = ["food", "Foods", "dish", "dishes", "menu", "eat", " Menu "];
  expect(typed.filter((text) => !find(text).leadsToFood)).toEqual([]);
  const others = [
    "no food",
    "food without egg",
    "vegetarian",
    "vegan food",
    "friend",
    "noodles",
    "fo",
  ];
  expect([...foods, ...others].filter((text) => find(text).leadsToFood)).toEqual([]);
});

test("a taste leads to Food with that choice made", () => {
  const typed: readonly (readonly [string, readonly string[]])[] = [
    ["spicy", ["spicy"]],
    ["Spicy food", ["spicy"]],
    ["not spicy", ["not-spicy"]],
    ["non-spicy dishes", ["not-spicy"]],
    ["spicy no", ["not-spicy"]],
    ["mild", ["not-spicy"]],
    ["something that isn't spicy", ["not-spicy"]],
    ["I want something not too spicy", ["not-spicy"]],
    ["not fried", ["not-fried"]],
    ["food without fried", ["not-fried"]],
    ["not spicy, not fried", ["not-spicy", "not-fried"]],
    ["spicy but not fried", ["spicy", "not-fried"]],
  ];
  expect(typed.map(([text]) => [text, find(text).taste?.chosen])).toEqual(typed);
  expect(typed.filter(([text]) => find(text).saysHowDishesAreFound)).toEqual([]);
});

test("what is in a dish never leads to a taste", () => {
  const typed = [
    ...foods,
    "peanuts",
    "no chili",
    "no spicy sauce",
    "not fried egg",
    "is this spicy",
    "are there spicy dishes with shrimp",
    "allergic to spicy food",
    "fried",
    "healthy",
    "spicy shrimp",
    "vegetarian",
    "menu",
  ];
  expect(typed.filter((text) => find(text).taste !== undefined)).toEqual([]);
  expect(
    ["peanuts", "shrimp", "no chili"].filter((text) => !find(text).saysHowDishesAreFound),
  ).toEqual([]);
});

test("the line on dishes stands first for a food, a diet and a refusal, and not for a plain no", () => {
  const first = ["shrimp", "eggs", "vegan", "halal", "no shrimp", "without egg", "gluten free"];
  const alsoFirst = ["no durian", "i do not eat pork", "i can't eat", "papaya salad", "without it"];
  expect([...first, ...alsoFirst].filter((text) => !namesFood(text))).toEqual([]);
  expect([...first, ...alsoFirst].filter((text) => !saysHowDishesAreFound(text))).toEqual([]);
  const others = ["no", "not", "free", "no problem", "no, thank you", "i don't understand", "yes"];
  expect(others.filter(namesFood)).toEqual([]);
});

test("the phrases stand over the words only when the first is the answer itself", () => {
  expect(["yes", "no", " No "].filter((text) => !find(text).phrasesFirst)).toEqual([]);
  expect(
    ["now", "not", "nope", "no egg", "maybe"].filter((text) => find(text).phrasesFirst),
  ).toEqual([]);
});

test("the examples of how dishes are found do find dishes", () => {
  expect(["Pad Thai", "soup", "noodles"].filter((text) => slugs(text).length === 0)).toEqual([]);
});

test("a food still finds its word, and the phrases that say it", () => {
  expect(wordsFor("shrimp")).toContain("shrimp");
  expect(wordsFor("egg")).toContain("egg");
  expect(phraseIds("pork")).toContain("dont-eat-pork");
});

test("no other name of a dish is made of foods alone, except those that are the name of one dish", () => {
  const prepared =
    "and bai crispy dark dried fresh fried green grilled krob krop leg minced on skewers stir thai with";
  const inFood = new Set(
    [...foods, prepared].flatMap((text) => text.split(" ")).flatMap(bothForms),
  );
  const names = Object.values(extraDishWords).flat();
  const ofFoods = names.filter((name) => name.split(" ").every((word) => inFood.has(word)));
  expect(ofFoods.toSorted()).toEqual([
    "basil pork",
    "chicken rice",
    "grilled chicken",
    "grilled pork skewers",
    "kana mu krob",
    "khao kha mu",
    "khao soy",
    "krapao",
    "pork leg rice",
    "pork skewers",
    "stir fried morning glory",
    "stir fried water spinach",
    "thai basil pork",
  ]);
});

test("a kind finds all dishes whose name or description says it, and only dishes that the app has", () => {
  const known = dishes.map(({ slug }) => slug);
  expect(dishKinds.flatMap((kind) => kind.slugs).filter((slug) => !known.includes(slug))).toEqual(
    [],
  );
  const missing = dishes.flatMap(({ slug, name, description }) => {
    const says = `${name}. ${description}`.toLowerCase().replaceAll("stir-fried", "stirfried");
    return dishKinds
      .filter(({ said }) => {
        const words = said
          .flatMap(bothForms)
          .map((kind) => kind.replace("stir fried", "stirfried"));
        return new RegExp(`\\b(?:${words.join("|")})\\b`).test(says);
      })
      .filter(({ slugs: own }) => !own.includes(slug))
      .map(({ said }) => `${said[0]}: ${slug}`);
  });
  expect(missing).toEqual([]);
  expect(dishKinds.flatMap(({ said }) => said).filter((kind) => slugs(kind).length === 0)).toEqual(
    [],
  );
});

test("every phrase is the first result for its own meaning", () => {
  const later = phrases.filter(
    ({ meaning }) => find(meaning).phrases[0]?.phrase.meaning !== meaning,
  );
  expect(later.map(({ meaning }) => meaning)).toEqual([]);
});

test("every extra word finds its phrase or Word Set", () => {
  expect(missed(extraWords, phraseIds)).toEqual([]);
  expect(missed(extraSetWords, (text) => find(text).sets.map(({ id }) => id))).toEqual([]);
});

test("a search about an allergy finds nothing, because no result is an answer to it", () => {
  const typed = [
    "allergy",
    "allergic",
    "allergies",
    "i am allergic to shrimp",
    "allergic to egg",
    "peanut allergy",
    "fish allergy",
    "medicine for allergy",
    "gluten free",
  ];
  expect(typed.filter((text) => !isEmpty(text))).toEqual([]);
  expect(Object.values(extraWords).flat().join(" ")).not.toMatch(/allerg|intoleran/);
});

test("what somebody does not want is found only where the app says no to it", () => {
  expect(phraseIds("no pork")).toEqual(["dont-eat-pork"]);
  expect(phraseIds("pork no")).toEqual(["dont-eat-pork"]);
  expect(phraseIds("without meat")).toEqual(["dont-eat-meat"]);
  const typed = ["no egg", "egg no", "egg i can't eat", "eggs i dont eat", "without shrimp"];
  expect(typed.filter((text) => !isEmpty(text))).toEqual([]);
});

test("too hot can be the weather or the food, so both are found, the free lines first", () => {
  expect(phraseIds("too hot")).toEqual(["so-hot-today", "not-spicy", "less-spicy", "too-spicy"]);
  expect(phraseIds("it's too hot").slice(0, 2)).toEqual(["so-hot-today", "not-spicy"]);
  expect(phraseIds("i am hot")).toEqual(["so-hot-today", "hotter-than-yesterday"]);
  expect(phraseIds("i am cold")).not.toContain("bottle-of-water");
});

test("what somebody wants is not found behind a no", () => {
  expect(phraseIds("i want pork")).not.toContain("dont-eat-pork");
  expect(phraseIds("with chili")).not.toContain("no-chili");
  expect(phraseIds("i need a bag")).not.toContain("no-bag");
  expect(phraseIds("i am married")).toEqual([]);
});

test("every title of a Topic, a Scene, a Word Set and a dish finds itself", () => {
  const missing = [
    ...topics.map(({ id, title }) => ({ title, isIn: (text: string) => firstTopic(text) === id })),
    ...topics.flatMap(({ scenes }) =>
      scenes.map(({ id, title }) => ({ title, isIn: (text: string) => firstTopic(text) === id })),
    ),
    ...sets.map(({ id, title }) => ({
      title,
      isIn: (text: string) => find(text).sets.some((set) => set.id === id),
    })),
    ...dishes.map(({ slug, name }) => ({
      title: name,
      isIn: (text: string) => slugs(text).includes(slug),
    })),
  ].flatMap(({ title, isIn }) => typings(title).filter((text) => !isIn(text)));
  expect(missing).toEqual([]);
});

test.each([
  ["muay", "muay-thai"],
  ["boxing", "muay-thai"],
  ["gym", "muay-thai"],
  ["hobbies", "free-time"],
  ["weather", "weather"],
  ["shopping", "shopping"],
  ["temple", "out-and-about"],
])("%s finds the Topic %s", (typed, id) => {
  expect(firstTopic(typed)).toBe(id);
});

test("every extra word of a Topic finds it", () => {
  expect(missed(extraTopicWords, topicIds)).toEqual([]);
});

test("a title is no answer about food, and small words alone find none", () => {
  const typed = [
    "allergic to fruit",
    "fruit allergy",
    "no fruit",
    "what can i eat",
    "is there fruit in this",
    "eat",
    "what",
    "the",
  ];
  expect(typed.filter((text) => find(text).topics.length > 0)).toEqual([]);
});

test("a phrase that is the answer stays the first result, over a title that only has the text", () => {
  for (const text of ["help", "hello"]) {
    const { topics: titles, topicsFirst, phrasesFirst, hasExactPhrase } = find(text);
    expect([text, titles.length, topicsFirst, phrasesFirst || hasExactPhrase]).toEqual([
      text,
      1,
      false,
      true,
    ]);
  }
});

test("a question about what is in the food finds words, and no phrase that looks like an answer", () => {
  const typed = [
    "is there pork in this",
    "does this have egg",
    "does it contain shrimp",
    "is it safe to eat",
    "is this pork",
    "is there egg",
  ];
  expect(typed.flatMap((text) => [...phraseIds(text), ...slugs(text)])).toEqual([]);
  expect(find("does this have egg").words.map(({ word }) => word.meaning)).toContain("egg");
});

function saysHowDishesAreFound(text: string): boolean {
  return !isPlainlyNoFood(text, { sets, phrases, dishes });
}

function findsDish(text: string): boolean {
  return dishSlugs(text).length > 0;
}

function dishSlugs(text: string): readonly string[] {
  return findDishes(dishes, text).map(({ slug }) => slug);
}

function bothForms(word: string): readonly string[] {
  return [word, `${word}s`, word.replace(/y$/, "ies")];
}

function missed(
  lists: Readonly<Record<string, readonly string[]>>,
  idsOf: (text: string) => readonly string[],
): readonly string[] {
  return Object.entries(lists).flatMap(([id, words]) =>
    words.filter((word) => !idsOf(word).includes(id)).map((word) => `${word}: ${id}`),
  );
}

function topicIds(text: string): readonly string[] {
  return find(text).topics.map(({ topic }) => topic.id);
}

/** A title as people type it. */
function typings(title: string): readonly string[] {
  return [title, title.toUpperCase(), ` ${title.toLowerCase()} `];
}

function firstTopic(text: string): string | undefined {
  const [first] = find(text).topics;
  return first?.scene?.id ?? first?.topic.id;
}

function phraseIds(text: string): readonly string[] {
  return find(text).phrases.map(({ phrase }) => phrase.id);
}

function wordsFor(text: string): readonly string[] {
  return find(text).words.map(({ word }) => word.meaning);
}

function slugs(text: string): readonly string[] {
  return find(text).dishes.map(({ slug }) => slug);
}

function isEmpty(text: string): boolean {
  return isNothing(find(text));
}
