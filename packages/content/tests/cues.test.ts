import { describe, expect, test } from "vitest";
import {
  buildModes,
  checkLibrary,
  createContentCatalog,
  indexOf,
  libraryFrom,
  parseStudioPack,
} from "../index.ts";
import { pack, phraseCard, scene, topic } from "./builders.ts";

const passed = { passed: true, reviewer: "AB", date: "2027-01-20" };
const cue = "You have finished eating.";

function libraryWith(cues: Readonly<Record<string, string>>) {
  const free = ["greetings", "introducing-yourself", "first-days"].map((id) =>
    topicPack(id, "free", [phraseCard({ id: `${id}-phrase` })], {}),
  );
  const cards = [
    phraseCard({ id: "bill" }),
    phraseCard({ id: "receipt" }),
    phraseCard({ id: "price" }),
    phraseCard({ id: "wow", cue: "You like it.", replyVariants: [] }),
  ];
  return [...free, topicPack("shopping", "pass", cards, { cues })];
}

function topicPack(
  id: string,
  access: "free" | "pass",
  phrases: ReturnType<typeof phraseCard>[],
  about: Readonly<Record<string, unknown>>,
) {
  const ids = phrases.map((phrase) => phrase.id);
  return parseStudioPack(
    pack({
      id,
      spotCheck: passed,
      phrases,
      topic: topic({ access, scenes: [scene({ id: `${id}-scene`, phrases: ids })], ...about }),
      prices: [],
      dishes: [],
    }),
  );
}

test("a phrase has the Cue that its Topic holds, in every build", async () => {
  for (const mode of buildModes) {
    const packs = libraryWith({ bill: cue });
    checkLibrary(mode, packs);
    const { getPhrase } = createContentCatalog(mode, libraryFrom(packs));
    expect((await getPhrase("bill"))?.cue).toBe(cue);
    expect((await getPhrase("receipt"))?.cue).toBeUndefined();
    expect((await getPhrase("wow"))?.cue).toBe("You like it.");
  }
});

test("a Cue of a Topic is not in the index, which every page loads", () => {
  expect(JSON.stringify(indexOf(libraryWith({ bill: cue })))).not.toContain(cue);
});

describe("a build refuses a Cue", () => {
  test("of a phrase that its Topic does not have", () => {
    expect(() => checkLibrary("internal", libraryWith({ "greetings-phrase": cue }))).toThrow(
      "The Topic shopping has a Cue for greetings-phrase, which is no phrase of it.",
    );
  });

  test("of a reaction, which has its own", () => {
    expect(() => checkLibrary("internal", libraryWith({ wow: cue }))).toThrow(
      "The phrase wow has two Cues.",
    );
  });

  test.each([
    ["longer than two lines on a phone", "a".repeat(71), "at most 70"],
    ["in Thai script", "ชื่อ", "Thai script"],
  ])("%s", (_name, wrong, problem) => {
    expect(() => libraryWith({ bill: wrong })).toThrow(problem);
  });
});
