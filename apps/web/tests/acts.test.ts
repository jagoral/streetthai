import { lineWords } from "@streetthai/content";
import { expect, test } from "vitest";
import { afterTableEvent, emptyTable, type TableEvent } from "../src/features/acts/acts.ts";
import { lineActs } from "../src/features/talk-page/line-acts.ts";
import { catalog } from "./talk-phone.ts";

const acts = ["like", "a-lot", "nod"] as const;
const reach = (word: number): TableEvent => ({ type: "reach", acts, word });
const tap = (word: number): TableEvent => ({ type: "tap", acts, word });
const after = (...events: readonly TableEvent[]) => events.reduce(afterTableEvent, emptyTable);

test("“a lot” is 5, then 10, then 16, and then it begins again", () => {
  const piles = [1, 2, 3, 4].map((taps) =>
    after(
      { type: "begin" },
      reach(0),
      ...Array.from({ length: taps }, (_, at) => (at === 0 ? reach(1) : tap(1))),
    ),
  );
  expect(piles.map(({ pile }) => pile)).toEqual([5, 10, 16, 5]);
  expect(piles.map(({ before }) => before)).toEqual([0, 5, 10, 0]);
});

test("a word acts once while the line is said, also when the voice tells of it twice or leaves one out", () => {
  expect(after(reach(1), reach(1), reach(0))).toEqual(after(reach(0), reach(1)));
  expect(after(reach(2))).toMatchObject({ likes: 1, pile: 5, nods: 1, moving: "nod", acted: 3 });
});

test("a tap in the middle of the line ends what the line has begun, and then does its own word", () => {
  expect(after(reach(0), tap(1))).toMatchObject({ likes: 1, nods: 1, pile: 10, moving: "a-lot" });
  expect(after(reach(0), tap(1), reach(2))).toEqual(after(reach(0), tap(1)));
});

test("a word without an act stops what moves, and changes nothing else", () => {
  const event: TableEvent = { type: "tap", acts: ["a-lot", undefined], word: 1 };
  expect(after(event)).toMatchObject({ pile: 5, moving: undefined });
});

test("the line begins with an empty table", () => {
  expect(after(reach(2), tap(1), { type: "begin" })).toMatchObject({
    likes: 0,
    nods: 0,
    pile: 0,
    acted: 0,
    moving: undefined,
  });
});

test("each line that acts says for every one of its words what it does", async () => {
  const ids = Object.keys(lineActs);
  const { find } = await catalog.loadTalkLines(ids);
  for (const id of ids) {
    for (const voice of ["female", "male"] as const) {
      const words = lineWords(find(id, voice)?.spoken ?? { syllables: [] });
      expect(lineActs[id], `${id} ${voice}`).toHaveLength(words.length);
      expect(words.map(({ isParticle }) => isParticle)).toEqual(
        lineActs[id]?.map((act) => act === "nod"),
      );
    }
  }
});
