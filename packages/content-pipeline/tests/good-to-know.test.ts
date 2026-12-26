import { describe, expect, test } from "vitest";
import { cultureNoteHash, goodToKnowOf, StaleConfirmationError } from "../index.ts";
import { topics, type MapPhrase } from "../library-map.ts";

const words = { title: "Plastic bags", text: "A bag is free." };
const hash = { date: "2026-12-26", textHash: cultureNoteHash(words) };
const byAi = { aiReaders: ["one model", "another model"], ...hash } as const;
const sources = [{ url: "https://example.com/bags", read: "2026-12-26" }] as const;
const bag = {
  id: "bag",
  meaning: "I don't want a bag.",
  intent: "Paying at a shop.",
  sentence: "statement",
  to: "shop",
  verbs: [],
  warnings: [],
  replies: [],
} as const satisfies MapPhrase;

const noted = topics
  .flatMap(({ scenes }) => scenes)
  .flatMap(({ phrases }) => phrases)
  .flatMap(({ id, goodToKnow }) => (goodToKnow === undefined ? [] : [{ id, ...goodToKnow }]));

function notesWith(note?: MapPhrase["goodToKnow"]) {
  const phrase = note === undefined ? bag : { ...bag, goodToKnow: note };
  return goodToKnowOf({ scenes: [{ id: "till", title: "At the till", phrases: [phrase] }] });
}

describe("a note leaves the map", () => {
  test("once it is confirmed, and says by whom", () => {
    expect(notesWith({ ...words, sources, confirmed: byAi })).toEqual({
      goodToKnow: { bag: { ...words, confirmedBy: "ai" } },
    });
    expect(notesWith({ ...words, sources, confirmed: { reviewer: "AB", ...hash } })).toEqual({
      goodToKnow: { bag: { ...words, confirmedBy: "native" } },
    });
  });

  test("not before", () => {
    expect(notesWith({ ...words, sources })).toEqual({});
    expect(notesWith()).toEqual({});
  });

  test("not in other words than the confirmed ones", () => {
    const changed = { ...words, text: "A bag costs one baht.", sources, confirmed: byAi };
    expect(() => notesWith(changed)).toThrow(StaleConfirmationError);
  });
});

test("the readers of a note are two different ones", () => {
  const same = noted.filter(
    ({ confirmed }) =>
      confirmed !== undefined &&
      "aiReaders" in confirmed &&
      confirmed.aiReaders[0] === confirmed.aiReaders[1],
  );
  expect(same.map(({ id }) => id)).toEqual([]);
});

test("no note is about an allergy", () => {
  expect(noted.filter(({ title, text }) => /allerg/i.test(`${title} ${text}`))).toEqual([]);
});

test("a Topic has two notes at most, because less is more", () => {
  const many = topics.filter(
    (topic) =>
      topic.scenes.flatMap(({ phrases }) => phrases).filter(({ goodToKnow }) => goodToKnow).length >
      2,
  );
  expect(many.map(({ id }) => id)).toEqual([]);
});
