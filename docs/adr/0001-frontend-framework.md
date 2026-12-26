# TanStack Start is the frontend framework for `apps/web`

StreetThai builds its one PWA in `apps/web/` on TanStack Start (`@tanstack/react-start` 1.169.7 at spike time, on Vite 8 + Nitro 3 RC, served by Nitro's `bun` preset on Railway EU West per [ADR-0007](0007-railway-neon-platform.md)), not Next.js 16.4.6. The [TOM-7](https://linear.app/tomasz-goral/issue/TOM-7) spike built the same throwaway app against `@streetthai/db` in both frameworks ([TOM-13](https://linear.app/tomasz-goral/issue/TOM-13) Next.js, [TOM-14](https://linear.app/tomasz-goral/issue/TOM-14) TanStack Start), checked both on a real iPhone ([TOM-15](https://linear.app/tomasz-goral/issue/TOM-15)), and scored them on the TOM-7 rubric. The handoff comments on those issues hold the raw evidence; no spike code was merged.

## The rubric ties, and fit with this app decides

TOM-7 scores seven criteria from 0 to 3 against written anchors (listed on the issue), weighted to a maximum of 48. C1-C4 are Hard Gates (a 0 disqualifies), C5-C7 are not, and rule R3 sends an exact tie to TanStack Start because the rest of the stack is TanStack.

| ID | Criterion (weight) | Next.js | TanStack Start |
| -- | -- | -- | -- |
| C1 | Static SEO prerendering (x2) | 3 | 2 |
| C2 | Offline PWA shell + iOS A2HS (x3) | 2 | 2 |
| C3 | `@streetthai/db` reactivity + client boundary (x3) | 3 | 3 |
| C4 | Deployed EU route + streaming (x2) | 2 | 2 |
| C5 | Monorepo toolchain, TS 7 + OXLint (x2) | 2 | 2 |
| C6 | Capacitor static bundle (x2) | 2 | 3 |
| C7 | Solo-builder DX + build speed (x2) | 2 | 2 |
| | **Weighted total (max 48)** | **37** | **37** |

Neither framework hit a Hard Gate 0. TanStack Start's C1 is 2 because each prerendered route is declared in both Nitro `routeRules` and the Start config. Both C5 scores are 2: Next.js needs `next typegen` for `.next/types`, and TanStack Start's generated `routeTree.gen.ts` needs a generated-file exemption. C6 is TanStack Start's only clear rubric win: `NITRO_PRESET=static` builds the Capacitor bundle with no config change, while Next.js `output: "export"` fails while an API route exists and needs a file-rename convention plus a second `pageExtensions` mode that silently drops its rewrites and headers.

Moving any weight-2 criterion by one step (two weighted points) moves this result, so the score is a near-tie, not a verdict. Readings range from Next.js 37 to 34 (TanStack Start C2 read as 1, because its service worker never activates without the `manifestTransforms` workaround) up to TanStack Start 39 to 37 (its C1 read as 3, since the second declaration exists only for the PWA plugin). Reading both C2 scores as 1 gives 34 to 34, which R3 sends to TanStack Start. The one-sided C2 reading was rejected because Next.js needed equal intervention to work offline: custom `additionalPrecacheEntries`, a `/sw.js` rewrite with hand-written `headers()`, and disabling the default `reloadOnOnline`, which otherwise broke offline navigation.

What decides it is the shape of this app, which the rubric does not weigh:

- **Offline navigation.** Most screens are client-rendered over local RxDB data, and learners use them offline at a street stall. In the desktop offline runs, TanStack Start completed every link with 0 failed requests. Next.js App Router could not fetch its RSC payloads, so each offline link tap fell back to a full page reload from the precache, logging 9-17 failed `_rsc` requests per run. Both apps passed the iPhone check, so nothing breaks, but on Next.js every offline tap is a full reload, which means the screen blanks, in-memory state is lost, and RxDB reopens (the expected effect of a reload, not measured in the spike). The TanStack Start result holds only while offline routes avoid server-function loaders, which the "Database stays client-only" consequence below keeps true. React Server Components only help the few SEO dish pages, which is the one criterion (C1) where Next.js scored higher.
- **TanStack ecosystem fit.** `@streetthai/db` is TanStack DB, and the app will add more TanStack packages such as TanStack Query. TanStack Router's type-safe loaders and search params share that model. Start server routes return a standard `ReadableStream`, which streamed three chunks about 300 ms apart from an EU deploy (as did Next.js), so either the Vercel AI SDK named in `AGENTS.md` or TanStack AI can stream through them. This fit was not spiked. It is the same consideration R3 already encodes, not a second independent reason, so the qualitative case rests mainly on offline navigation.

Both frameworks can render a route client-only (`next/dynamic({ ssr: false })` in Next.js, route `ssr: false` in Start). The difference is C6: Start's SPA shell (`spa: { enabled: true }`) and static preset build alongside its server routes without a second build mode.

## Both apps worked offline on a real iPhone

Installed with Add to Home Screen in standalone mode and run in Airplane Mode, both apps handled `/` to `/dishes/pad-kra-pao` and back, a reload, and the `kráp`/`kâ` toggle. The Next.js home-screen icon rendered as a blank tile, most likely because the spike shipped no `apple-touch-icon` (iOS ignores manifest icons). That is a setup gap either framework can hit, so it is not scored, and `apps/web` ships an `apple-touch-icon` either way.

![iOS home screen: TanStack Start icon shows "ST" on red, Next.js icon is a blank tile](./assets/0001-ios-a2hs-icons.png)

## What choosing TanStack Start gives up

Next.js is the more mature option with the larger ecosystem and documentation, and it had the cleaner prerender API (C1). TanStack Start itself is on a stable 1.x line, but Nitro v3 around it is a release candidate, and the TanStack PWA plugin it started with (`@vite-pwa/tanstack@0.0.5`) had a bug that silently broke the service worker and had to be replaced with plain `vite-plugin-pwa`. That immaturity is the main cost accepted here.

Revisit this decision if any of these happen:

- TanStack Start or its PWA path hits a Hard Gate blocker in `apps/web`.
- Plain `vite-plugin-pwa` stops working with Nitro's `vite:compile:before` hook.
- A Nitro v3 release breaks the `bun` preset or streaming.
- Next.js gains working offline client navigation, for example by precaching RSC payloads.

A fifth trigger, Capacitor leaving the roadmap, has fired. The next section records that review.

## Capacitor left the roadmap, and TanStack Start stays

The Phase 2 mobile app is now a native app built with [NitroUI](https://nitro-ui.com) (Margelo and Callstack), not a Capacitor shell around the `apps/web` static bundle. NitroUI renders React components to native views, so no web build ships inside the mobile app and criterion C6 no longer applies.

Dropping C6 moves the rubric to Next.js 33 and TanStack Start 31 out of 42. That gap is one step on one weight-2 criterion, which is inside the near-tie range described above, so the rubric still does not decide. The two reasons that did decide still hold, because both concern the web app alone. Offline navigation without full reloads matters at the street stall whether or not a native app exists. The TanStack DB fit is unchanged. Moving `apps/web` to Next.js now would also mean rebuilding the shipped TOM-8 shell for a two-point rubric difference. TanStack Start therefore stays for `apps/web`.

The mobile app changes what the web app owes it:

- **No static bundle requirement.** `NITRO_PRESET=static` and the SPA shell are no longer needed for mobile. Keep them only where the PWA uses them.
- **Shared code lives in framework-free packages.** The NitroUI app cannot import React DOM components or TanStack Router routes. Domain logic such as `ts-fsrs` scheduling, Sound Spelling and tone rules, and allergy card assembly belongs in workspace packages that import neither, so `apps/web` and a future `apps/mobile` both use them.
- **Storage differs per platform.** `@streetthai/db` uses `getRxStorageDexie()`, which needs IndexedDB. The native app needs a different RxDB storage behind the same collections and the same replication routes ([ADR-0008](0008-better-auth-and-rxdb-sync.md)).
- **The API is called by absolute URL.** The native app calls the deployed API directly. Browser CORS rules do not apply to a native HTTP client, so the CORS question the Capacitor plan raised goes away.

## Consequences

- **PWA precache keys:** `apps/web` uses plain `vite-plugin-pwa` ([ADR-0003](0003-bun-toolchain.md)). `@vite-pwa/tanstack@0.0.5` mapped a nested `a/b/index.html` to precache URL `a`, so the service worker never activated; plain Workbox does not have that bug ([TOM-30](https://linear.app/tomasz-goral/issue/TOM-30)), but it keys `settings/index.html` only for `/settings/`, so an offline `/settings` misses the cache. A `workbox.manifestTransforms` entry under a `// PLATFORM: workbox-build@7.4.1` comment keys each `index.html` by its route, and e2e specs assert that the worker controls the page and that `/settings` loads offline.

  ```ts
  manifestTransforms: [
    async (entries) => ({
      manifest: entries.map((entry) => ({
        ...entry,
        url: entry.url === "index.html" ? "/" : entry.url.replace(/^(.+)\/index\.html$/, "$1"),
      })),
      warnings: [],
    }),
  ],
  ```

- **A failed code file needs a full load on an iPhone:** when a file that several parts share fails once, WebKit 27.2 never asks for it again until the page loads anew, while Chromium 159 and Firefox do. A retry after a failed dynamic import must therefore reload the page or lead to another page, never only repeat the import.
- **Undocumented PWA setup:** the plugin's own service worker step (`closeBundle`) runs before Nitro prerenders the HTML, so `apps/web` drops it and generates the worker in Nitro's `vite:compile:before` hook instead. Workbox needs `clientsClaim` and `skipWaiting`, or the worker activates without controlling the page, and `includeManifestIcons: false`.
- **Double prerender declaration:** list each prerendered route in both Nitro `routeRules` (`prerender: true`) and `tanstackStart({ prerender, pages })`.
- **Database stays client-only:** the spike's SSR bundle carried RxDB and Dexie (319 kB) into the server bundle and rendered the default `kráp` before the stored setting loaded. Database-backed routes use `ssr: false` and load `@streetthai/db` through a dynamic import in the client hook, so it leaves the server bundle; TOM-8 checks the server output no longer contains RxDB. Either framework would need this boundary, so it does not change C3.
- **Pinned versions:** pin Nitro and the PWA plugin exactly through the `workspaces.catalog` in `package.json` and upgrade deliberately. `vite-plugin-pwa` and `workbox-window` are pinned there too.
- **NitroUI calls:** [TOM-33](https://linear.app/tomasz-goral/issue/TOM-33) tested the NitroUI app calling the deployed API by absolute URL on the iOS Simulator: typed calls work once a `Blob`/`File` shim is installed in Hermes, and streaming needs SSE ([ADR-0005](0005-elysia-api-layer.md)).
