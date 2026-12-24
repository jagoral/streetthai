import { expect, test } from "vitest";
import { countOffer } from "../src/features/paywall/offer.ts";
import { frozenCatalog, frozenPack as pack } from "./frozen-pack.ts";
import { topicCatalog, topicLibrary } from "./topic-library.ts";

test("the frozen pack offers 34 phrases and 68 replies beside 15 free phrases", () => {
  expect(countOffer(frozenCatalog)).toEqual({
    passPhrases: 34,
    passReplies: 68,
    freePhrases: 15,
    dishes: pack.dishes.length,
  });
});

test("the counts follow the content of the build", () => {
  const pass = topicLibrary.filter(({ topic }) => topic?.access === "pass");
  const replies = pass.flatMap(({ phrases }) => phrases.flatMap((card) => card.replyVariants));
  expect(replies.length).toBeGreaterThan(0);
  expect(countOffer(topicCatalog)).toEqual({
    passPhrases: 2,
    passReplies: replies.length,
    freePhrases: 4,
    dishes: 0,
  });
});
