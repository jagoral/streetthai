import { describe, expect, test } from "vitest";
import {
  buildModes,
  checkLibrary,
  createContentCatalog,
  indexOf,
  libraryFrom,
  parseStudioPack,
  type BuildMode,
} from "../index.ts";
import { pack, phraseCard, scene, topic } from "./builders.ts";

const passed = { passed: true, reviewer: "AB", date: "2027-01-20" };
const note = { title: "Everybody has a nickname", text: "Bee is one.", confirmedBy: "native" };
const byAi = { ...note, confirmedBy: "ai" };

/** The library of the smallest live build, with `about` in its Topic for the Thailand Pass. */
function libraryWith(about: Readonly<Record<string, unknown>>) {
  const free = ["greetings", "introducing-yourself", "first-days"].map((id) =>
    topicPack(id, "free", [`${id}-phrase`], {}),
  );
  return [...free, topicPack("shopping", "pass", ["bag", "receipt", "price", "card"], about)];
}

function topicPack(
  id: string,
  access: "free" | "pass",
  phrases: string[],
  about: Readonly<Record<string, unknown>>,
) {
  return parseStudioPack(
    pack({
      id,
      spotCheck: passed,
      phrases: phrases.map((phrase) => phraseCard({ id: phrase })),
      topic: topic({ access, scenes: [scene({ id: `${id}-scene`, phrases })], ...about }),
      prices: [],
      dishes: [],
    }),
  );
}

async function noteIn(mode: BuildMode, goodToKnow: Readonly<Record<string, unknown>>) {
  const packs = libraryWith({ goodToKnow });
  checkLibrary(mode, packs);
  return (await createContentCatalog(mode, libraryFrom(packs)).getPhrase("bag"))?.goodToKnow;
}

test("a note that a native speaker confirmed stands at its phrase in every build", async () => {
  for (const mode of buildModes) expect(await noteIn(mode, { bag: note })).toEqual(note);
});

test("a note that only AI confirmed is for testers", async () => {
  expect(await noteIn("internal", { bag: byAi })).toEqual(byAi);
  expect(await noteIn("live", { bag: byAi })).toBeUndefined();
});

test("another phrase of the Topic has no note", async () => {
  expect(await noteIn("internal", { receipt: note })).toBeUndefined();
});

test("a note is not in the index, which every page loads", () => {
  expect(JSON.stringify(indexOf(libraryWith({ goodToKnow: { bag: note } })))).not.toContain(
    note.title,
  );
});

describe("a build refuses a note", () => {
  test("of a phrase that its Topic does not have", () => {
    const packs = libraryWith({ goodToKnow: { "greetings-phrase": note } });
    expect(() => checkLibrary("internal", packs)).toThrow(
      "The Topic shopping has a note for greetings-phrase, which is no phrase of it.",
    );
  });

  test("of a phrase that has a fuller version, because a phrase has one more row at most", () => {
    const packs = libraryWith({ goodToKnow: { bag: note }, fullerVersions: { receipt: "bag" } });
    expect(() => checkLibrary("internal", packs)).toThrow(
      "The phrase bag has a note and a fuller version.",
    );
  });

  test.each([
    [
      "a title that is longer than one line on a phone",
      { ...note, title: "a".repeat(27) },
      "at most 26",
    ],
    ["a text that is longer than two sentences", { ...note, text: "a".repeat(241) }, "at most 240"],
    ["Thai script", { ...note, text: "ชื่อ" }, "Thai script"],
    ["nobody who confirmed it", { title: note.title, text: note.text }, "confirmedBy"],
  ])("with %s", (_name, wrong, problem) => {
    expect(() => libraryWith({ goodToKnow: { bag: wrong } })).toThrow(problem);
  });
});
