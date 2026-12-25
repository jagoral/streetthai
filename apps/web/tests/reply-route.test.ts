import {
  createContentCatalog,
  libraryFrom,
  type PhraseCard,
  type StudioPack,
} from "@streetthai/content";
import { createRouter } from "@tanstack/react-router";
import { createRequestHandler } from "@tanstack/react-router/ssr/server";
import { expect, test } from "vitest";
import { createSlowerStore } from "../src/audio/slower-store.ts";
import { createAccessStore } from "../src/billing/access-store.ts";
import { createHttpBillingApiClient } from "../src/billing/api-client.ts";
import { createSystemClock } from "../src/billing/clock.ts";
import { createBrowserPaddleAdapter } from "../src/billing/paddle-adapter.ts";
import { createSessionStore } from "../src/billing/session-store.ts";
import { createDbConnection } from "../src/db/use-street-thai-db.ts";
import { createConversationStore } from "../src/features/conversation/conversation-store.ts";
import { createSoundsMark } from "../src/features/sounds/sounds-mark.ts";
import { createFirstSave } from "../src/features/saved/first-save.ts";
import { createMissedStore } from "../src/features/answer-drill/missed-store.ts";
import { createSavedStore } from "../src/features/saved/saved-store.ts";
import { createEnglishFirst } from "../src/features/words/english-first.ts";
import { createFocusReturn } from "../src/lib/focus-return.ts";
import { createListScroll } from "../src/lib/list-scroll.ts";
import { createStageMemory } from "../src/stage/stage-memory.ts";
import { routeTree } from "../src/routeTree.gen.ts";
import type { RouterContext } from "../src/routes/__root.tsx";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { FakeClickSounds, clickSoundsSetting } from "./fake-click-sounds.ts";
import { frozenPacks } from "./frozen-pack.ts";
import { placeStore } from "./home-source.ts";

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
  const handle = createRequestHandler({
    createRouter: () => createRouter({ routeTree, context: contextWith(phrase), isServer: true }),
    request: new Request(`http://localhost/phrases/${phrase.id}/replies`),
  });
  return handle(({ router }) => new Response(router.state.location.pathname));
}

function contextWith(phrase: PhraseCard): RouterContext {
  const db = createDbConnection({ loadStorage: offline });
  const clock = createSystemClock();
  const billingApi = createHttpBillingApiClient({ fetch: offline, session: createSessionStore() });
  return {
    db,
    registerServiceWorker: () => {},
    content: createContentCatalog("internal", libraryFrom([packWith(phrase)])),
    audio: new FakeAudioPlayer(),
    clickSounds: new FakeClickSounds(),
    clickSoundsSetting: clickSoundsSetting(),
    englishFirst: createEnglishFirst(() => window.localStorage),
    slower: createSlowerStore(),
    clock,
    billingApi,
    paddle: createBrowserPaddleAdapter(),
    access: createAccessStore({ connection: db, billingApi, clock }),
    lastAccess: { read: () => undefined },
    saved: createSavedStore({ connection: db, clock }),
    places: placeStore(),
    missedAnswers: createMissedStore(() => window.localStorage),
    firstSave: createFirstSave(() => window.localStorage),
    focusReturn: createFocusReturn(),
    listScroll: createListScroll(),
    stage: createStageMemory(),
    soundsMark: createSoundsMark(() => window.localStorage),
    conversationStore: createConversationStore(() => window.localStorage),
  };
}

function offline(): Promise<never> {
  return Promise.reject(new Error("a loader test has no network or storage"));
}

function packWith(phrase: PhraseCard): StudioPack {
  if (pack?.topic === undefined) throw new Error("the frozen library has no Topic");
  const scenes = [{ id: "only", title: "Only", phrases: [phrase.id] }];
  return { ...pack, phrases: [phrase], topic: { ...pack.topic, scenes, bestKnown: phrase.id } };
}
