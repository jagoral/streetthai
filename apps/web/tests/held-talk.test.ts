import { expect, test } from "vitest";
import { createLineMemory } from "../src/features/daily-talk/line-memory.ts";
import { loadHeldTalk, shownTalk } from "../src/features/my-days/held-talk.ts";
import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { mapStorage } from "./map-storage.ts";
import { learnedLines } from "./told-days.ts";

const wholeLibrary = createContentCatalog("internal", committedLibrary);
const today = "2027-01-02";

function somebody(learned: readonly string[]) {
  const clock = { day: "2026-12-01" };
  const storage = mapStorage();
  const memory = createLineMemory(() => storage, {
    read: () => new Map(),
    daysAway: () => 0,
    today: () => clock.day,
  });
  for (const id of learned) memory.record(id, "passed");
  clock.day = today;
  return { memory: memory.read(), today, voice: "male" as const, country: undefined };
}

test.each([
  ["somebody with 42 other lines to say again today", learnedLines],
  ["somebody whose account knows the talk and no line", []],
])("a whole talk has every line in its order for %s", async (_who, learned) => {
  const lines = await loadHeldTalk(wholeLibrary, somebody(learned), "lunch-with-ploy");
  expect(lines.map(({ by, english }) => `${by ?? "You"}: ${english}`)).toEqual([
    "You: Hello!",
    "Ploy: Hello!",
    "You: Have you eaten yet?",
    "Ploy: Not yet. Have you?",
    "You: Not yet. I'm hungry!",
    "Ploy: Let's go eat!",
    "You: Let's go!",
    "You: It was really delicious.",
    "Ploy: Everything's good!",
  ]);
  expect(lines.flatMap(({ since }) => since ?? [])).toEqual(["The food comes, and you try it."]);
});

test("a talk that this version does not know has no line, no name and no picture", async () => {
  expect(await loadHeldTalk(wholeLibrary, somebody([]), "gone")).toEqual([]);
  expect(shownTalk("gone")).toBeUndefined();
  expect(shownTalk("lunch-with-ploy")).toMatchObject({ name: "Lunch with Ploy" });
});
