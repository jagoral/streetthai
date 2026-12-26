import type { PaidAccess } from "@streetthai/content";
import { expect, test } from "vitest";
import {
  loadAnswerSource,
  metPhrases,
  waitsForAccess,
} from "../src/features/answer-drill/met-phrases.ts";
import { noPlaces, placesAfter, type Places } from "../src/features/topics/places.ts";
import { frozenCatalog as content } from "./frozen-pack.ts";

const free = content.phrases.filter(({ access }) => access === "free");
const paid = content.phrases.filter(({ access }) => access === "pass");
const [firstPaid] = paid;
if (firstPaid === undefined)
  throw new Error("the frozen library has no phrase that needs the Pass");
const metPaid = opened(firstPaid.id);

test("a Learner who opened nothing has met nothing, and gets the first phrases of three Topics for the choices", async () => {
  expect(metPhrases(noPlaces, content)).toEqual([]);
  const { met, starters } = await loadAnswerSource({
    content,
    places: noPlaces,
    access: undefined,
  });
  const firstTopics = content.topics.slice(0, 3).map(({ id }) => id);
  expect(met).toEqual([]);
  expect([...new Set(starters.map(({ topicId }) => topicId))]).toEqual(firstTopics);
});

test("a phrase that stood large was met", async () => {
  const last = free.at(-1);
  if (last === undefined) throw new Error("the frozen library has no free phrase");
  const { met } = await loadAnswerSource({ content, places: opened(last.id), access: undefined });
  expect(met.map(({ id }) => id)).toContain(last.id);
});

test("a phrase that needs the Pass waits for the access, and is asked only with it", async () => {
  const ids = async (access: PaidAccess) =>
    (await loadAnswerSource({ content, places: metPaid, access })).met.map(({ id }) => id);
  expect(waitsForAccess({ content, places: metPaid, access: undefined })).toBe(true);
  expect(waitsForAccess({ content, places: noPlaces, access: undefined })).toBe(false);
  expect(await ids({ hasPaidAccess: false })).toEqual([]);
  expect(await ids({ hasPaidAccess: true })).toContain(firstPaid.id);
});

function opened(id: string): Places {
  const phrase = content.phrases.find((one) => one.id === id);
  if (phrase === undefined) throw new Error(`the frozen library has no ${id}`);
  return placesAfter(noPlaces, phrase);
}
