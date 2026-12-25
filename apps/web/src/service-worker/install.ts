import { storePacks, type Pack } from "./store-packs.ts";

declare const PRECACHE_PACKS: readonly Pack[];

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
      storePacks({
        packs: PRECACHE_PACKS,
        cache,
        origin,
        fetch: (address, init) => fetch(address, init),
      }),
    ),
  );
});
