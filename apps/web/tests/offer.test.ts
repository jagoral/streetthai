import {
  createContentCatalog,
  packEntriesFrom,
  type PhraseCard,
  type StudioPack,
} from "@streetthai/content";
import { expect, test } from "vitest";
import { countOffer } from "../src/features/paywall/offer.ts";
import { frozenCatalog, frozenPack as pack, frozenPacks } from "./frozen-pack.ts";

test("the frozen pack offers 34 phrases and 68 replies beside 15 free phrases", async () => {
  expect(await countOffer(frozenCatalog)).toEqual({
    passPhrases: 34,
    passReplies: 68,
    freePhrases: 15,
    dishes: pack.dishes.length,
  });
});

test("the counts follow the loaded content", async () => {
  const free = frozenPacks.find(({ topic }) => topic?.access === "free");
  const pass = frozenPacks.find(({ topic }) => topic?.access === "pass");
  if (free === undefined || pass === undefined) throw new Error("the frozen library lacks a Topic");
  const [one] = free.phrases;
  const [second, third] = pass.phrases;
  if (one === undefined || second === undefined || third === undefined) {
    throw new Error("the frozen Topics lack phrases");
  }
  const counts = await countOffer(
    createContentCatalog(
      "internal",
      packEntriesFrom([withPhrases(free, [one]), withPhrases(pass, [second, third])]),
    ),
  );
  expect(counts).toEqual({
    passPhrases: 2,
    passReplies: second.replyVariants.length + third.replyVariants.length,
    freePhrases: 1,
    dishes: 0,
  });
});

function withPhrases(from: StudioPack, phrases: PhraseCard[]): StudioPack {
  if (from.topic === undefined) throw new Error("the pack has no Topic");
  const ids = phrases.map(({ id }) => id);
  const scenes = [{ id: "only", title: "Only", phrases: ids }];
  return { ...from, phrases, topic: { ...from.topic, scenes, bestKnown: ids[0] ?? "" } };
}
