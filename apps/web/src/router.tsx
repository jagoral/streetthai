import { createContentCatalog } from "@streetthai/content";
import { designTokensCss } from "@streetthai/ui";
import { createRouter } from "@tanstack/react-router";
import { createClientOnlyFn } from "@tanstack/react-start";
import { createHtmlAudioPlayer } from "./audio/audio-player.ts";
import { BUILD_MODE } from "./build-mode.ts";
import { AppErrorView } from "./components/app-error-view.tsx";
import { createDbConnection } from "./db/use-street-thai-db.ts";
import { routeTree } from "./routeTree.gen.ts";
import type { RouterContext } from "./routes/__root.tsx";

/**
 * Composition root: builds the router and injects every app-wide dependency through its context.
 */
export function getRouter() {
  const context: RouterContext = {
    designTokensCss,
    db: createDbConnection({ loadStorage: loadDexieStorage }),
    registerServiceWorker,
    content: createContentCatalog(BUILD_MODE),
    audio: createHtmlAudioPlayer(),
  };
  return createRouter({
    routeTree,
    context,
    scrollRestoration: true,
    defaultErrorComponent: AppErrorView,
  });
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

const registerServiceWorker = createClientOnlyFn(() => {
  void import("virtual:pwa-register").then(({ registerSW }) => registerSW({ immediate: true }));
});
