import { storeBundles, type Bundle } from "./store-bundles.ts";

declare const PRECACHE_BUNDLES: readonly Bundle[];

interface InstallEvent extends Event {
  waitUntil(stored: Promise<void>): void;
}

const { origin } = location;

// PLATFORM: workbox-precaching@7.4.1 stores one file after another, and Chromium gives an installing
// worker 3 requests at a time, so this stands before Workbox, fills its cache and stops its own install.
addEventListener("install", (event) => {
  event.stopImmediatePropagation();
  // SAFETY: a service worker gets an ExtendableEvent for "install", which the DOM types do not have.
  (event as InstallEvent).waitUntil(
    caches.open(`workbox-precache-v2-${origin}/`).then((cache) =>
      storeBundles({
        bundles: PRECACHE_BUNDLES,
        cache,
        origin,
        fetch: (address, init) => fetch(address, init),
      }),
    ),
  );
});
