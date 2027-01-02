import { expect, test } from "vitest";
import { committedLibrary } from "../committed.ts";
import { createContentCatalog, voices, type PhraseCard } from "../index.ts";
import { linesInTips, ordersOfDishes, partsOfTip, saidToTheCook } from "../phrase-pages.ts";

const catalog = createContentCatalog("internal", committedLibrary);
const loaded = await Promise.all(catalog.phrases.map(({ id }) => catalog.getPhrase(id)));
const cards = loaded.filter((card) => card !== undefined);
const cardOf = (id: string) => cards.find((card) => card.id === id);

/** The line that fills most of the tip of a card, among those of all other cards. */
function longestIn({ id, tip }: PhraseCard): string | undefined {
  const said = cards.flatMap((card) => {
    const parts = card.id === id ? undefined : partsOfTip(tip, card.lines.female);
    return parts === undefined ? [] : [{ id: card.id, length: parts.sounds.length }];
  });
  return said.toSorted((one, other) => other.length - one.length)[0]?.id;
}

/** The tips with only a word or a part of a sentence that is a line elsewhere, such as the "ao" of "mâi ao". */
const onlyAWord = [
  "are-you-tired",
  "at-the-weekend",
  "came-for-the-food",
  "didnt-order-this",
  "do-you-like-thailand",
  "dont-know",
  "dont-like-running",
  "finish-work-when",
  "get-home-safely",
  "good-luck",
  "happy-new-year",
  "harder-please",
  "leave-at-lobby",
  "like-cooking",
  "like-this",
  "medicine-for-this",
  "my-friend-is-ill",
  "never-been",
  "nice-and-quiet-here",
  "no-bag",
  "no-thank-you",
  "not-going-if-it-rains",
  "not-the-same",
  "not-too-short",
  "retired",
  "takeaway",
  "the-red-one",
  "three-days",
  "what-did-you-do-yesterday",
  "what-do-you-like-doing",
  "what-kind-of-music",
  "what-to-call-you",
  "whats-good",
  "where-shall-we-meet",
];

test("every tip that says a line of its own names it, and no other one does", () => {
  const found = cards.flatMap((card) => {
    const line = longestIn(card);
    return line === undefined || onlyAWord.includes(card.id) ? [] : [[card.id, line] as const];
  });
  expect(Object.fromEntries(found)).toEqual(linesInTips);
  expect(onlyAWord.filter((id) => cards.every((card) => card.id !== id))).toEqual([]);
});

test("a line in a tip stands there in both voices", () => {
  const missing = Object.entries(linesInTips).filter(([id, line]) => {
    const [card, said] = [cardOf(id), cardOf(line)];
    return voices.some((voice) => !card || !said || !partsOfTip(card.tip, said.lines[voice]));
  });
  expect(missing).toEqual([]);
});

test("what is said to the cook is a phrase with an answer", () => {
  expect([...saidToTheCook].filter((id) => !cardOf(id)?.replyVariants.length)).toEqual([]);
});

test("a phrase that orders a dish names it, and the dish is there for everybody", async () => {
  for (const [id, slug] of Object.entries(ordersOfDishes)) {
    const dish = await catalog.getDish(slug);
    expect(cardOf(id)?.meaning.toLowerCase()).toContain(dish?.name.toLowerCase());
  }
});

test("a line in a tip has whole words, and keeps its capital", () => {
  const line = cardOf("yes-please")?.lines.female;
  if (line === undefined) throw new Error("The library has no yes-please.");
  expect(partsOfTip("Say ao, please.", line)).toEqual({
    before: "Say ",
    sounds: "ao",
    after: ", please.",
  });
  expect(partsOfTip("Ao", line)).toEqual({ before: "", sounds: "Ao", after: "" });
  for (const tip of ["glàp-ao", "aong", "rao", "ao-glàp", ""]) {
    expect(partsOfTip(tip, line)).toBeUndefined();
  }
});
