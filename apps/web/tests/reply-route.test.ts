import {
  createContentCatalog,
  libraryFrom,
  type PhraseCard,
  type StudioPack,
} from "@streetthai/content";
import { createRouter } from "@tanstack/react-router";
import { createRequestHandler } from "@tanstack/react-router/ssr/server";
import { expect, test } from "vitest";
import { routeTree } from "../src/routeTree.gen.ts";
import { frozenPacks } from "./frozen-pack.ts";
import { routerContext } from "./router-context.ts";

const [pack] = frozenPacks;
const [card] = pack?.phrases ?? [];
if (card === undefined) throw new Error("the pack has no phrases");

test("the address of the replies of a card without Reply Variants leads to the card", async () => {
  const response = await openReplies({ ...card, replyVariants: [] });
  expect(response.status).toBe(307);
  expect(response.headers.get("Location")).toBe(`/phrases/${card.id}`);
});

test("the address of the replies of a card with Reply Variants opens", async () => {
  const response = await openReplies(card);
  expect(await response.text()).toBe(`/phrases/${card.id}/replies`);
});

function openReplies(phrase: PhraseCard): Promise<Response> {
  const content = createContentCatalog("internal", libraryFrom([packWith(phrase)]));
  const handle = createRequestHandler({
    createRouter: () =>
      createRouter({ routeTree, context: routerContext(content), isServer: true }),
    request: new Request(`http://localhost/phrases/${phrase.id}/replies`),
  });
  return handle(({ router }) => new Response(router.state.location.pathname));
}

function packWith(phrase: PhraseCard): StudioPack {
  if (pack?.topic === undefined) throw new Error("the frozen library has no Topic");
  const scenes = [{ id: "only", title: "Only", phrases: [phrase.id] }];
  return { ...pack, phrases: [phrase], topic: { ...pack.topic, scenes, bestKnown: phrase.id } };
}
