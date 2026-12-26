import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { createRouter } from "@tanstack/react-router";
import { createClientOnlyFn } from "@tanstack/react-start";
import { createFirstClip } from "./audio/first-clip.ts";
import { createHtmlAudioPlayer } from "./audio/audio-player.ts";
import { createClickSoundsSetting } from "./audio/click-sounds-setting.ts";
import { createWebClickSounds } from "./audio/click-sounds.ts";
import optionSoundUrl from "./audio/click-sounds/low-thumps.mp3";
import keySoundUrl from "./audio/click-sounds/uhk-soft.mp3";
import { browserFreeSpace, createKeptClips, soundAddress } from "./audio/kept-clips.ts";
import { createPartPlayer, unlockOnFirstTap } from "./audio/part-player.ts";
import { createSlowerStore } from "./audio/slower-store.ts";
import { putThaiFirst } from "./audio/thai-first.ts";
import { createAccessStore } from "./billing/access-store.ts";
import { createHttpBillingApiClient } from "./billing/api-client.ts";
import { createSystemClock } from "./billing/clock.ts";
import { createLastAccess } from "./billing/last-access.ts";
import { createBrowserPaddleAdapter } from "./billing/paddle-adapter.ts";
import { createBrowserSessionStore } from "./billing/session-store.ts";
import { BUILD_MODE } from "./build-mode.ts";
import { AppErrorView } from "./components/app-error-view.tsx";
import { PageNotFound } from "./components/page-problem.tsx";
import { createDbConnection } from "./db/use-street-thai-db.ts";
import { createMissedStore } from "./features/answer-drill/missed-store.ts";
import { createConversationStore } from "./features/conversation/conversation-store.ts";
import { createFirstSave } from "./features/saved/first-save.ts";
import { createSavedStore } from "./features/saved/saved-store.ts";
import { createSoundsMark } from "./features/sounds/sounds-mark.ts";
import { createMetDaysStore } from "./features/old-lines/met-days.ts";
import { createPlaceStore } from "./features/topics/places.ts";
import { createMeaningsSetting } from "./features/phrases/meanings-setting.ts";
import { createEnglishFirst } from "./features/words/english-first.ts";
import { movingPictures } from "./features/words/moving/moving-pictures.ts";
import { createSeenPictures } from "./features/words/moving/seen-pictures.ts";
import { changeVersionCalmly, createAsking, createSurroundings } from "./lib/change-version.ts";
import { createFocusReturn } from "./lib/focus-return.ts";
import { inTurnAcrossTabs } from "./lib/in-turn.ts";
import { createListScroll } from "./lib/list-scroll.ts";
import { createScreenChange, landScreen } from "./lib/screen-change.ts";
import { createConnection, stayWithoutSignal } from "./lib/stay-without-signal.ts";
import { routeTree } from "./routeTree.gen.ts";
import { focusNewTitles } from "./lib/title-focus.ts";
import { createStageMemory } from "./stage/stage-memory.ts";
import type { RouterContext } from "./routes/__root.tsx";

/**
 * Composition root: builds the router and injects every app-wide dependency through its context.
 */
export function getRouter() {
  const session = createBrowserSessionStore();
  const clock = createSystemClock();
  const connection = createConnection();
  const firstClip = createFirstClip({ sleep: clock.sleep, askWithin: 150, comeWithin: 2_000 });
  const lineIsFree = async () => {
    if (!connection.isAppStored()) await firstClip.isThere();
  };
  const db = createDbConnection({
    loadStorage: loadDexieStorage,
    whenToLoad: lineIsFree,
    openStorage: () => window.localStorage,
    sleep: clock.sleep,
  });
  const billingApi = createHttpBillingApiClient({
    fetch: (input, init) => fetch(input, init),
    session,
  });
  const clips = createKeptClips({
    address: soundAddress,
    limit: 20_000_000,
    patience: () => clock.sleep(300),
    freeSpace: browserFreeSpace,
  });
  const parts = createPartPlayer({
    loadClip: async (url) => (await clips.load(url)).arrayBuffer(),
  });
  if (typeof window !== "undefined") unlockOnFirstTap(parts, window);
  const access = createAccessStore({ connection: db, billingApi, clock });
  const metDays = createMetDaysStore(() => window.localStorage, clock);
  const context: RouterContext = {
    db,
    registerServiceWorker: () => void lineIsFree().then(registerServiceWorker),
    content: createContentCatalog(BUILD_MODE, committedLibrary),
    ...putThaiFirst(
      createHtmlAudioPlayer(undefined, parts, clips),
      createWebClickSounds({
        urls: { key: keySoundUrl, option: optionSoundUrl },
        random: () => Math.random(),
      }),
    ),
    clickSoundsSetting: createClickSoundsSetting(() => window.localStorage),
    englishFirst: createEnglishFirst(() => window.localStorage),
    meaningsSetting: createMeaningsSetting(() => window.localStorage),
    slower: createSlowerStore(),
    clock,
    billingApi,
    paddle: createBrowserPaddleAdapter(),
    access,
    lastAccess: createLastAccess({
      access,
      openStorage: () => window.localStorage,
      session,
      clock,
    }),
    saved: createSavedStore({
      connection: db,
      clock,
      openStorage: () => window.localStorage,
      inTurn: inTurnAcrossTabs("streetthai.saved"),
    }),
    firstSave: createFirstSave(() => window.localStorage),
    places: createPlaceStore(() => window.localStorage, metDays),
    metDays,
    missedAnswers: createMissedStore(() => window.localStorage),
    focusReturn: createFocusReturn(),
    listScroll: createListScroll(),
    stage: createStageMemory(),
    soundsMark: createSoundsMark(() => window.localStorage),
    conversationStore: createConversationStore(() => window.localStorage),
    movingPictures,
    seenPictures: createSeenPictures(() => window.localStorage),
  };
  const { audio } = context;
  const screenChange = typeof window === "undefined" ? undefined : createScreenChange(window);
  const asking = createAsking();
  const router = createRouter({
    routeTree,
    context: { ...context, audio: { ...audio, load: firstClip.watch(audio.load) } },
    scrollRestoration: true,
    ...(screenChange && { defaultViewTransition: screenChange }),
    defaultErrorComponent: () => <AppErrorView asking={asking} />,
    defaultNotFoundComponent: PageNotFound,
  });
  if (screenChange) router.subscribe("onRendered", landScreen);
  if (typeof window !== "undefined") {
    focusNewTitles(router);
    stayWithoutSignal(router, connection);
    changeVersionCalmly(
      router.history,
      createSurroundings({
        isSounding: () => context.audio.clipTime() !== undefined,
        onArrival: (tell) => router.subscribe("onResolved", tell),
        doesServerAnswer: connection.doesServerAnswer,
        onAsking: asking.set,
      }),
    );
  }
  return router;
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}

const loadDexieStorage = createClientOnlyFn(async () => {
  const { getRxStorageDexie } = await import("rxdb/plugins/storage-dexie");
  return getRxStorageDexie();
});

/** The plugin would reload the page as soon as a new version is stored. `changeVersionCalmly` waits. */
const registerServiceWorker = createClientOnlyFn(() => {
  void import("virtual:pwa-register").then(({ registerSW }) =>
    registerSW({ immediate: true, onNeedReload: () => {} }),
  );
});
