import { createFoodText } from "../src/features/food/food-text.ts";
import type { ContentCatalog } from "@streetthai/content";
import { createSlowerStore } from "../src/audio/slower-store.ts";
import { createAccessStore } from "../src/billing/access-store.ts";
import { createHttpBillingApiClient } from "../src/billing/api-client.ts";
import { createSystemClock } from "../src/billing/clock.ts";
import { createBrowserPaddleAdapter } from "../src/billing/paddle-adapter.ts";
import { createPaymentNotes } from "../src/billing/payment-note.ts";
import { createSessionStore } from "../src/billing/session-store.ts";
import { createDbConnection } from "../src/db/use-street-thai-db.ts";
import { createConversationStore } from "../src/features/conversation/conversation-store.ts";
import { createHighPoliteNote } from "../src/features/learner/high-polite-note.ts";
import { createSoundsMark } from "../src/features/sounds/sounds-mark.ts";
import { createFirstSave } from "../src/features/saved/first-save.ts";
import { createMissedStore } from "../src/features/answer-drill/missed-store.ts";
import { createStallVisits } from "../src/features/stall/stall-visits.ts";
import { createSavedStore } from "../src/features/saved/saved-store.ts";
import { createMeaningsSetting } from "../src/features/phrases/meanings-setting.ts";
import { createNumbersFirst } from "../src/features/price-drill/numbers-first.tsx";
import { createEnglishFirst } from "../src/features/words/english-first.ts";
import { movingPictures } from "../src/features/words/moving/moving-pictures.ts";
import { createFocusReturn } from "../src/lib/focus-return.ts";
import { createListScroll } from "../src/lib/list-scroll.ts";
import { createOpenWords } from "../src/features/words/open-words.ts";
import { createLineMemory } from "../src/features/daily-talk/line-memory.ts";
import { createTalksDone } from "../src/features/daily-talk/talks-done.ts";
import { createMetDaysStore } from "../src/features/old-lines/met-days.ts";
import { createStageMemory } from "../src/stage/stage-memory.ts";
import type { RouterContext } from "../src/routes/__root.tsx";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { FakeClickSounds, clickSoundsSetting } from "./fake-click-sounds.ts";
import { placeStore } from "./home-source.ts";
import { mapStorage } from "./map-storage.ts";

/** What the loaders and titles of the pages need, on a device without a network or storage. */
export function routerContext(content: ContentCatalog): RouterContext {
  const db = createDbConnection({ loadStorage: offline });
  const clock = createSystemClock();
  const billingApi = createHttpBillingApiClient({ fetch: offline, session: createSessionStore() });
  const metDays = createMetDaysStore(() => window.localStorage, clock);
  return {
    db,
    registerServiceWorker: () => {},
    content,
    audio: new FakeAudioPlayer(),
    clickSounds: new FakeClickSounds(),
    clickSoundsSetting: clickSoundsSetting(),
    englishFirst: createEnglishFirst(() => window.localStorage),
    numbersFirst: createNumbersFirst(() => window.localStorage),
    food: createFoodText(() => window.localStorage),
    meaningsSetting: createMeaningsSetting(() => window.localStorage),
    slower: createSlowerStore(),
    clock,
    billingApi,
    paddle: createBrowserPaddleAdapter(),
    payments: createPaymentNotes(() => window.localStorage),
    access: createAccessStore({ connection: db, billingApi, clock }),
    lastAccess: { read: () => undefined },
    saved: createSavedStore({
      connection: db,
      clock,
      openStorage: () => mapStorage(),
      inTurn: (work) => work(),
    }),
    places: placeStore(),
    metDays,
    lineMemory: createLineMemory(() => window.localStorage, metDays),
    talksDone: createTalksDone(() => window.localStorage),
    missedAnswers: createMissedStore(() => window.localStorage),
    firstSave: createFirstSave(() => window.localStorage),
    focusReturn: createFocusReturn(),
    listScroll: createListScroll(),
    openWords: createOpenWords(),
    stage: createStageMemory(),
    soundsMark: createSoundsMark(() => window.localStorage),
    highPoliteNote: createHighPoliteNote(() => window.localStorage),
    conversationStore: createConversationStore(() => window.localStorage),
    stallVisits: createStallVisits(() => window.localStorage),
    movingPictures,
  };
}

function offline(): Promise<never> {
  return Promise.reject(new Error("this test has no network or storage"));
}
