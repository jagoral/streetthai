import { expect, test } from "vitest";
import { cuesOf, manifestOfMap, type Manifest } from "../index.ts";
import { topics, type MapPhrase } from "../library-map.ts";

const bill = {
  id: "bill",
  meaning: "The bill, please.",
  intent: "Ask for the bill.",
  sentence: "statement",
  to: "vendor",
  verbs: [],
  warnings: [],
  replies: ["Thirty baht."],
  cue: "You have finished eating.",
} as const satisfies MapPhrase;

function cuesWith(...phrases: readonly MapPhrase[]) {
  return cuesOf({ scenes: [{ id: "meal", title: "A meal", phrases }] });
}

test("the Topic holds the Cue of a phrase with replies, and a reaction keeps its own", () => {
  const { cue: _cue, ...open } = bill;
  expect(cuesWith(bill, { ...bill, id: "wow", replies: [] }, { ...open, id: "open" })).toEqual({
    cues: { bill: bill.cue },
  });
  expect(cuesWith({ ...open, id: "open" })).toEqual({});
});

test("the brief of a phrase with replies has no Cue, so a new one ends no approval", () => {
  const empty: Manifest = { topics: [] };
  const briefs = manifestOfMap(empty).topics.flatMap(({ items }) => items);
  const both = briefs.filter(
    (brief) => brief.kind === "phrase" && brief.replies > 0 && brief.cue !== undefined,
  );
  expect(both).toEqual([]);
});

test("no Cue is about an allergy or calls something safe or healthy", () => {
  const cues = topics.flatMap((topic) => Object.entries(cuesOf(topic).cues ?? {}));
  expect(cues.length).toBeGreaterThan(100);
  expect(cues.filter(([, cue]) => /allerg|\bsafe|health/i.test(cue))).toEqual([]);
});
