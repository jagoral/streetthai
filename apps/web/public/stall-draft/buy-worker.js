/** Keeps this draft and the clips it played on the phone. With a signal the page always comes fresh. */
const store = "buy-draft";
const page = ["buy.html", "buy.css", "buy.js", "buy-data.js", "data.js", "style.css"];

addEventListener("install", (event) => {
  event.waitUntil(caches.open(store).then((cache) => cache.addAll(page)));
  void self.skipWaiting();
});
addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));
addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || request.headers.has("range")) return;
  const isClip = request.url.endsWith(".mp3");
  const isOwn = request.url.startsWith(self.registration.scope);
  if (isClip || isOwn) event.respondWith(answer(request, isClip));
});

async function answer(request, isClip) {
  const cache = await caches.open(store);
  const kept = await cache.match(request, { ignoreSearch: true });
  if (isClip && kept) return kept;
  try {
    const fresh = await fetch(request);
    if (fresh.ok) await cache.put(request, fresh.clone());
    return fresh;
  } catch (error) {
    if (kept) return kept;
    throw error;
  }
}
