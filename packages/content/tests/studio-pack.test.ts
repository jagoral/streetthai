import { expect, test } from "vitest";
import { parseStudioPack, StudioPackError } from "../index.ts";
import { pack, phraseCard, scene, topic } from "./builders.ts";

const twoPhrases = [phraseCard({ id: "one" }), phraseCard({ id: "two" })];

test("a Topic pack holds its title, access, story and Scenes", () => {
  const parsed = parseStudioPack(pack());
  expect(parsed.topic).toMatchObject({
    title: "Getting around",
    access: "free",
    scenes: [{ id: "in-the-taxi", phrases: ["pull-over"] }],
    bestKnown: "pull-over",
  });
});

test("prices and dishes stand without a Topic", () => {
  expect(parseStudioPack(pack({ phrases: [] })).topic).toBeUndefined();
});

test.each([
  { name: "phrases without a Topic", overrides: { topic: undefined }, path: "topic" },
  {
    name: "a Topic without access",
    overrides: { topic: topic({ access: undefined }) },
    path: "topic.access",
  },
  {
    name: "an access nobody knows",
    overrides: { topic: topic({ access: "paid" }) },
    path: "topic.access",
  },
  {
    name: "access on a phrase",
    overrides: { phrases: [phraseCard({ access: "free" })] },
    path: "phrases.0",
  },
  {
    name: "a phrase in no Scene",
    overrides: { phrases: twoPhrases, topic: topic({ scenes: [scene({ phrases: ["one"] })] }) },
    path: "phrases: two is in no Scene",
  },
  {
    name: "a phrase in two Scenes",
    overrides: {
      phrases: twoPhrases,
      topic: topic({
        scenes: [scene({ phrases: ["one", "two"] }), scene({ id: "b", phrases: ["two"] })],
      }),
    },
    path: "topic.scenes.1.phrases: two is in the Scenes twice",
  },
  {
    name: "a Scene with a phrase the pack lacks",
    overrides: { topic: topic({ scenes: [scene({ phrases: ["pull-over", "gone"] })] }) },
    path: "topic.scenes.0.phrases: The pack has no phrase gone",
  },
  {
    name: "an empty Scene",
    overrides: { topic: topic({ scenes: [scene(), scene({ id: "b", phrases: [] })] }) },
    path: "topic.scenes.1.phrases",
  },
  {
    name: "a best-known phrase the pack lacks",
    overrides: { topic: topic({ bestKnown: "gone" }) },
    path: "topic.bestKnown",
  },
])("refuses $name", ({ overrides, path }) => {
  const parse = () => parseStudioPack(pack(overrides));
  expect(parse).toThrow(StudioPackError);
  expect(parse).toThrow(path);
});
