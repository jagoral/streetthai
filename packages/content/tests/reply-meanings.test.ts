import { expect, test } from "vitest";
import { committedLibrary } from "../committed.ts";
import { createContentCatalog, parseStudioPack } from "../index.ts";
import { replyMeaningsOf } from "../replies.ts";

test("the English of every reply stands in one file, so that the search finds it without a pack", async () => {
  const packs = await Promise.all(
    committedLibrary.entries.map(async ({ load }) => parseStudioPack(await load())),
  );
  const replies = await createContentCatalog("internal", committedLibrary).loadReplyMeanings();
  expect(replies["not-spicy"]).toEqual(["This dish isn't spicy.", "No chili at all, right?"]);
  expect(replies["awesome"]).toBeUndefined();
  expect(replies).toEqual(replyMeaningsOf(packs));
});
