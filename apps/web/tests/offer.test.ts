import { createContentCatalog, packEntriesFrom, parseStudioPack } from "@streetthai/content";
import { expect, test } from "vitest";
import thinSlicePack from "../../../src/content/packs/thin-slice.json";
import { countOffer } from "../src/features/paywall/offer.ts";

const pack = parseStudioPack(thinSlicePack);

test("the committed pack offers 34 phrases and 68 replies beside 15 free phrases", async () => {
  expect(await countOffer(createContentCatalog("internal", packEntriesFrom([pack])))).toEqual({
    passPhrases: 34,
    passReplies: 68,
    freePhrases: 15,
    dishes: pack.dishes.length,
  });
});

test("the counts follow the loaded content", async () => {
  const phrases = pack.phrases.slice(0, 3).map((card, index) => ({
    ...card,
    access: index === 0 ? ("free" as const) : ("pass" as const),
  }));
  const [, second, third] = phrases;
  const counts = await countOffer(
    createContentCatalog("internal", packEntriesFrom([{ ...pack, phrases, dishes: [] }])),
  );
  expect(counts).toEqual({
    passPhrases: 2,
    passReplies: (second?.replyVariants.length ?? 0) + (third?.replyVariants.length ?? 0),
    freePhrases: 1,
    dishes: 0,
  });
});
