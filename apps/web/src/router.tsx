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
import { createFoodText } from "./features/food/food-text.ts";
import { createAccessStore } from "./billing/access-store.ts";
import { createHttpBillingApiClient } from "./billing/api-client.ts";
import { createSystemClock } from "./billing/clock.ts";
import { createLastAccess } from "./billing/last-access.ts";
import { createBrowserPaddleAdapter } from "./billing/paddle-adapter.ts";
import { createPaymentNotes } from "./billing/payment-note.ts";
import { createBrowserSessionStore, sessionKey } from "./billing/session-store.ts";
import { BUILD_MODE } from "./build-mode.ts";
import { AppErrorView } from "./components/app-error-view.tsx";
import { PageNotFound } from "./components/page-problem.tsx";
import { createDbConnection } from "./db/use-street-thai-db.ts";
import { createMissedStore } from "./features/answer-drill/missed-store.ts";
import { createConversationStore } from "./features/conversation/conversation-store.ts";
import { createFirstSave } from "./features/saved/first-save.ts";
import { createSavedStore } from "./features/saved/saved-store.ts";
import { createHighPoliteNote } from "./features/learner/high-polite-note.ts";
import { createSoundsMark } from "./features/sounds/sounds-mark.ts";
import { createMetDaysStore } from "./features/old-lines/met-days.ts";
import { createPlaceStore } from "./features/topics/places.ts";
import { createMeaningsSetting } from "./features/phrases/meanings-setting.ts";
import { createNumbersFirst } from "./features/price-drill/numbers-first.tsx";
import { createEnglishFirst } from "./features/words/english-first.ts";
import { movingPictures } from "./features/words/moving/moving-pictures.ts";
import type { SharedBrowser } from "./lib/area-owners.ts";
import { hasExchange, hasOwnedAreas } from "./lib/area-switch.ts";
import {
  createArea,
  isLeftHere,
  endForeignSession,
  followArea,
  noteStorage,
  whileKept,
  type Area,
} from "./lib/area.ts";
import { changeVersionCalmly, createAsking, createSurroundings } from "./lib/change-version.ts";
import { createFocusReturn } from "./lib/focus-return.ts";
import { askWorkerForLostFonts } from "./lib/fonts-from-worker.ts";
import { inTurnAcrossTabs } from "./lib/in-turn.ts";
import { createListScroll } from "./lib/list-scroll.ts";
import { createOpenWords } from "./features/words/open-words.ts";
import { createScreenChange, landScreen } from "./lib/screen-change.ts";
import { createConnection, stayWithoutSignal } from "./lib/stay-without-signal.ts";
import { routeTree } from "./routeTree.gen.ts";
import { focusNewTitles } from "./lib/title-focus.ts";
import { holdArea } from "./sync/area-hold.ts";
import { createLazySync, type ProgressSync } from "./sync/lazy-sync.ts";
import { createStallVisits } from "./features/stall/stall-visits.ts";
import { createLateDailyTalk } from "./features/talk-page/late-daily-talk.ts";
import { findLaterAreas } from "./sync/later-areas.ts";
import { createShowNews } from "./sync/show-news.ts";
import { createStageMemory } from "./stage/stage-memory.ts";
import type { RouterContext } from "./routes/__root.tsx";

/**
 * Composition root: builds the router and injects every app-wide dependency through its context.
 */
export function getRouter() {
  if (hasOwnedAreas && typeof window !== "undefined") {
    noteStorage(openDeviceStorage, () => crypto.randomUUID());
    void findLaterAreas(openDeviceStorage);
  }
  const area = createArea(openDeviceStorage, loadAnew);
  const session = createBrowserSessionStore(area.openStorage);
  const clock = createSystemClock();
  const connection = createConnection();
  const firstClip = createFirstClip({ sleep: clock.sleep, askWithin: 150, comeWithin: 2_000 });
  const lineIsFree = async () => {
    if (!connection.isAppStored()) await firstClip.isThere();
  };
  const db = createDbConnection({
    loadStorage: loadDexieStorage,
    whenToLoad: lineIsFree,
    get name() {
      return area.databaseName();
    },
    openStorage: area.openStorage,
    sleep: clock.sleep,
  });
  let progressSync: ProgressSync | undefined;
  const browser = hasOwnedAreas ? createSharedBrowser(area) : undefined;
  const sharedBrowser =
    browser && hasExchange
      ? {
          ...browser,
          sendLast: async () => (await progressSync?.sendLast()) ?? false,
          endSession: async (token: string) => progressSync?.endSession(token),
        }
      : browser;
  const billingApi = createHttpBillingApiClient({
    fetch: (input, init) => fetch(input, init),
    session,
    sharedBrowser,
  });
  let stayInArea: (() => void) | undefined;
  if (hasOwnedAreas && typeof window !== "undefined") {
    const hold = holdArea(window, area, () => navigator.locks);
    const keepToOwner = () => {
      endForeignSession(area, session);
      hold();
      void progressSync?.followEnd().catch(() => undefined);
    };
    keepToOwner();
    stayInArea = followArea(window, area, openDeviceStorage, loadAnew, keepToOwner);
    session.subscribe(hold);
    window.addEventListener("storage", ({ key }) => {
      if (key?.endsWith(sessionKey)) session.refresh();
    });
    window.addEventListener("pageshow", ({ persisted }) => {
      if (persisted) session.refresh();
    });
  }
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
  const metDays = createMetDaysStore(area.openStorage, clock);
  const context: RouterContext = {
    db,
    openStorage: area.openStorage,
    registerServiceWorker: () => void lineIsFree().then(registerServiceWorker),
    content: createContentCatalog(BUILD_MODE, committedLibrary),
    ...putThaiFirst(
      createHtmlAudioPlayer(undefined, parts, clips),
      createWebClickSounds({
        urls: { key: keySoundUrl, option: optionSoundUrl },
        random: () => Math.random(),
      }),
    ),
    clickSoundsSetting: createClickSoundsSetting(openDeviceStorage),
    englishFirst: createEnglishFirst(openDeviceStorage),
    numbersFirst: createNumbersFirst(openDeviceStorage),
    food: createFoodText(area.openStorage, hearOtherTabs),
    meaningsSetting: createMeaningsSetting(openDeviceStorage),
    slower: createSlowerStore(),
    clock,
    billingApi,
    paddle: createBrowserPaddleAdapter(),
    payments: createPaymentNotes(openDeviceStorage),
    access,
    lastAccess: createLastAccess({
      access,
      openStorage: area.openStorage,
      session,
      clock,
    }),
    saved: createSavedStore({
      connection: db,
      clock,
      openStorage: area.openStorage,
      inTurn: whileKept(area, inTurnAcrossTabs("streetthai.saved")),
      place() {
        if (!hasExchange) return "onDevice";
        if (session.read() !== null) return "inAccount";
        return isLeftHere(area) ? "ofLastAccount" : "onDevice";
      },
    }),
    firstSave: createFirstSave(area.openStorage),
    places: createPlaceStore(area.openStorage, metDays),
    metDays,
    missedAnswers: createMissedStore(area.openStorage),
    focusReturn: createFocusReturn(),
    listScroll: createListScroll(),
    openWords: createOpenWords(),
    stage: createStageMemory(),
    soundsMark: createSoundsMark(area.openStorage),
    highPoliteNote: createHighPoliteNote(area.openStorage),
    conversationStore: createConversationStore(area.openStorage),
    stallVisits: createStallVisits(area.openStorage),
    dailyTalk: createLateDailyTalk({
      openStorage: area.openStorage,
      openDeviceStorage,
      clock,
      metDays,
      clips,
      hearOtherTabs,
    }),
    movingPictures,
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
  if (stayInArea) router.subscribe("onResolved", stayInArea);
  if (hasExchange && sharedBrowser !== undefined && typeof window !== "undefined") {
    const onArrival = (tell: () => void) => void router.subscribe("onResolved", tell);
    const onNews = createShowNews({
      page: window,
      onArrival,
      refresh() {
        context.places.refresh();
        context.soundsMark.refresh();
        db.learner.refresh();
      },
    });
    progressSync = createLazySync(
      sharedBrowser,
      session,
      async () => {
        const { createBrowserSync } = await loadBrowserSync();
        return createBrowserSync({
          browser: sharedBrowser,
          session,
          openDb: async () => (await db.open({ canWait: true })).db,
          fetch: (input, init) => fetch(input, init),
          sleep: clock.sleep,
          surroundings: {
            onTap: (tell) => {
              for (const name of ["pointerup", "keyup"]) window.addEventListener(name, tell);
            },
            onSight: (tell) => {
              document.addEventListener("visibilitychange", () =>
                tell(document.visibilityState === "visible"),
              );
              window.addEventListener("focus", () => tell(true));
            },
            onSignal: (tell) => window.addEventListener("online", tell),
          },
          now: () => clock.now().getTime(),
          today: metDays.today,
          newId: () => crypto.randomUUID(),
          onNews,
        });
      },
      clock.sleep,
      lineIsFree,
      metDays.today,
      (id) => context.content.phrases.find((phrase) => phrase.id === id)?.meaning,
    );
    router.update({ context: { ...router.options.context, progressSync } });
    void progressSync.followEnd().catch(() => undefined);
  }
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

/** For the settings of the device. What belongs to a person goes through the area. */
const openDeviceStorage = () => window.localStorage;

const loadAnew = (address?: string) =>
  address === undefined ? window.location.reload() : window.location.assign(address);

const createSharedBrowser = (area: Area): SharedBrowser => ({
  area,
  openAll: openDeviceStorage,
  inTurn: inTurnAcrossTabs("streetthai.area"),
  newName: () => crypto.randomUUID(),
  loadAnew,
});

const loadDexieStorage = createClientOnlyFn(async () => {
  const { getRxStorageDexie } = await import("rxdb/plugins/storage-dexie");
  return getRxStorageDexie();
});

const loadBrowserSync = createClientOnlyFn(() => import("./sync/browser-sync.ts"));

/** The plugin would reload the page as soon as a new version is stored. `changeVersionCalmly` waits. */
const registerServiceWorker = createClientOnlyFn(() => {
  askWorkerForLostFonts();
  void import("virtual:pwa-register").then(({ registerSW }) =>
    registerSW({ immediate: true, onNeedReload: () => {} }),
  );
});

/** Tells of each key that another tab changes. On the server there are no other tabs. */
function hearOtherTabs(hear: (key: string | null) => void): void {
  if (typeof window !== "undefined") window.addEventListener("storage", ({ key }) => hear(key));
}
