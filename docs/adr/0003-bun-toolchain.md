# Bun 1.4.5 runs the repo toolchain and the app

Bun 1.4.5 is the package manager, type checker, formatter, script runner and default test runner. It replaces pnpm, `tsc --noEmit`, the oxfmt binary and most of the Vitest `node` project. Bun also builds and runs `apps/web`: Vite and Nitro in dev and build (`bun --bun vite`), and the production server that Railway runs ([ADR-0007](0007-railway-neon-platform.md)). That took replacing `@vite-pwa/tanstack` with `vite-plugin-pwa`, for the reason in [The PWA plugin, not Vite, kept the app on Node](#the-pwa-plugin-not-vite-kept-the-app-on-node). Node 24 runs Vitest, Playwright and OXLint. Bun is pinned exactly through `packageManager` in `package.json`, which `oven-sh/setup-bun` reads in CI.

## Bun replaces a tool only where it measured equal or faster

Each Bun command was run next to the tool it replaces on this repo, on an M-series Mac with warm caches.

| Job | Before | After | Result |
| -- | -- | -- | -- |
| Install, warm cache | `pnpm install` 5.5 s | `bun install` 0.4 s | Same 253 packages, versions migrated from `pnpm-lock.yaml` |
| Type check, 4 projects | `tsc --noEmit` (TypeScript 7) 0.90 s | `bun check` 0.46 s | Same zero errors; `bun check` reports TypeScript 7 errors |
| Format check, 76 files | `oxfmt --check` 0.18 s | `bun fmt --check` 0.28 s | Same result from the same `oxfmt.config.ts` |
| Node-runtime tests | Vitest `node` 2.0 s | `bun test` 0.5 s | Same tests, unchanged `vitest` imports |

`bun fmt` is slightly slower than oxfmt here. It was taken anyway because it reads the existing `oxfmt.config.ts` natively, so one fewer dependency and binary has to be pinned.

Old way: `pnpm check`, `pnpm-workspace.yaml` catalog, `pnpm-lock.yaml`.
New way: `bun run check`, `workspaces.catalog` in `package.json`, `bun.lock`.

## Tests route by runtime

```mermaid
flowchart LR
  T["*.test.ts"] --> B["bun test (bunfig.toml)"]
  N["*.node.test.ts"] --> VN["Vitest node project"]
  W["*.test.tsx, *.browser.test.ts"] --> VB["Vitest browser project (Playwright Chromium)"]
  E["e2e/*.spec.ts"] --> P["Playwright Test"]
```

Tests keep importing `test` and `expect` from `vitest`. `bun test` serves those imports, and OXLint's `vitest/*` rules (no `.only`, `.skip` or `.todo`) still apply. `bunfig.toml` sets `retry = 0`, preloads `tools/bun/localhost-only-fetch.ts` to block non-localhost requests, and ignores every file the other runners own.

A test becomes `*.node.test.ts` only when Bun cannot run it. One does today: `tools/oxlint/tests/no-bare-error.node.test.ts` uses OXLint's `RuleTester`, which refuses non-Node runtimes. `apps/web/tests/vite-config.test.ts` loads the Vite config under `bun test`. Bun has no browser mode, so the browser project stays on Vitest.

## The build, `bun test` and the browser suite take turns

`turbo.json` makes `bun test` wait for the web build and the browser suite wait for `bun test`, because the three compete for the same CPUs: in a CPU-limited container, sharing them doubled the time of `bun test` and added about 40% to the browser suite. The short tasks (type check, lint, format check, `test:node`) still run alongside the build.

- **`bun test` runs in four processes:** alone it uses one of the four CPUs of a CI machine. `tools/bun/suite-budget.ts` passes `--parallel=4 --no-isolate`. The files of a process share their modules, as all files do without the flag, so each process reads the library once. Without `--no-isolate` every file starts afresh, which costs on CI as much as the four processes bring. No test may lean on another file, because the files of a process change from run to run. The files keep their usual order: with `--timings` the slowest ones start first, but files that share modules then land in different processes, and on four cores that took more CPU time and was no faster.
- **`bun test` leaves out the last compiler:** JavaScriptCore compiles hot code up to three times, and the last compiler (FTL) pays off only in code that runs for long. `tools/bun/suite-budget.ts` sets `BUN_JSC_useFTLJIT=0`, which saved 6 to 14% of the processor time in paired runs of the whole suite. The tests check the same things, but never code that FTL compiled, which the production server does run. Bun calls the switch unstable and meant for debugging. `bun test` refuses to start with one that it does not know, so an update that drops it fails at once, and the line can then go. `BUN_JSC_useFTLJIT=1 bun run test:bun` runs the suite with FTL.
- **No flow waits for the development server:** Playwright starts the flows once Vite listens. `e2e/hydration.dev.spec.ts` waits for the first compile by itself, and stands first, so that the wait overlaps with the other flows. Three workers run them: on the four CPUs of a CI machine a fourth one saves nothing more.
- **On CI the development server has a machine of its own:** it compiles the whole app, and on a shared machine that took about a quarter of the time of all flows. The same flows take up to 1.6 times as long on one processor that GitHub hands out as on the next, so the slowest one ran into the limit of 60 seconds by chance. The run with the whole library map splits them in the same way. `E2E_PROJECT` names the one Playwright project to run, with only its server. Without it `bun run test:e2e` runs both.
- **One browser worker fewer than CPUs:** that is Vitest's default, and the `browser` project keeps it, because the browser itself and Vite need a CPU too. With a page for each of the four CPUs of a CI machine each test of over half a second took 1.2 to 1.5 times as long, and a part ended only about 6% sooner. One test then needed 4.9 of its 5 seconds on a slow machine.
- **A suite's total is the number its runner reports:** `bun test`'s own total and Vitest's `Duration`. `tools/bun/suite-budget.ts` and `tools/vitest/suite-budget-reporter.ts` fail a run whose total is over the budget in `AGENTS.md`. The budget of `bun test` is 30 seconds: the same tests take 8 to 14 seconds, depending on the machine that GitHub hands out, and a slow machine alone must not fail a run.
- **CI splits the browser suite over seven machines:** the same tests take up to twice as long on one processor that GitHub hands out as on the next, so on one machine a healthy PR can fail its budget by chance. With the whole library map the tests that read the packs run on three machines. Its budget is 90, wide enough that a slow machine alone does not fail a PR. `tools/vitest/even-sequencer.ts` gives each part the same work, by times that `tools/vitest/read-times.ts` reads from green runs, and starts each part with its longest file. Vitest starts with the file of the most bytes, and a short file of long tests then ran alone at the end, for up to 16 seconds. The required check `bun run check` passes only when every part and all other checks pass.

## What stays on Node

- **OXLint stays the linter.** `bun lint` exists only in the 1.4.6 canary, so it cannot be pinned. Replace OXLint once a stable Bun ships `bun lint` and runs the repo's custom plugin in `tools/oxlint/` with the same results.
- **Vitest browser tests and Playwright stay on Node.** Bun has no browser mode, and both drive Playwright Chromium.
- **OXLint's `RuleTester` stays on Node.** It refuses non-Node runtimes, so `tools/oxlint/tests/*.node.test.ts` keep running in the Vitest `node` project.
- **Move a `*.node.test.ts` back to `*.test.ts`** as soon as `bun test` runs it, so the Vitest `node` project only shrinks.

## The PWA plugin, not Vite, kept the app on Node

The [TOM-29](https://linear.app/tomasz-goral/issue/TOM-29) spike found that the `findPackageJSON` blocker came from the PWA plugin, not from Vite, Nitro or TanStack Start. `bun --bun vite build` fails with `Export named 'findPackageJSON' not found in module 'node:module'`, and only `@vite-pwa/workbox-build@8.0.15` and `@unplugin-pwa/core@0.0.8`, both pulled in by `@vite-pwa/tanstack`, import it. Both wrap the call in `try/catch`, but a named ESM import fails when the module loads, before that code runs.

With the plugin replaced, everything passed on Bun ([TOM-30](https://linear.app/tomasz-goral/issue/TOM-30), [TOM-65](https://linear.app/tomasz-goral/issue/TOM-65)). Plain `vite-plugin-pwa@2.0.0` (Workbox 7.4.1) builds under `bun --bun vite build`, the built server runs on `bun .output/server/index.mjs`, the service worker controls the page, and the offline e2e specs pass. A scan of the 355 packages in the `vite-plugin-pwa` dependency tree found no `findPackageJSON` import, and all 192 named imports from Node built-ins in that tree exist in Bun 1.4.5. Nitro's `bun` preset (set in `nitroOptions`) emits that standalone server, and Railway runs it as `bun apps/web/scripts/start.ts`, which migrates the database and then imports `.output/server/index.mjs`.

The owner chose Bun everywhere: one runtime across local, CI and prod. The production server is long-lived, so Bun's slower start than Node's ([ADR-0005](0005-elysia-api-layer.md), N3) costs one boot per deploy, not a delay for learners.

The PWA plugin is plain `vite-plugin-pwa`, with the service worker generated in Nitro's `vite:compile:before` hook. The plugin's own service worker step runs before Nitro prerenders the HTML, so the hook generates it after the prerender and before the server bundle, pointed at Nitro's output folder. The Workbox options must set `clientsClaim` and `skipWaiting`, or the worker activates without controlling the page, and still need a `manifestTransforms` entry that keys each `index.html` by its route, or an offline `/settings` misses the cache. The hook throws a `ServiceWorkerBuildError` instead of silently skipping when Nitro has not set its output folder yet. The server tells browsers how long they may keep an answer (`apps/web/src/server/cache-answers.ts`): they ask for pages and `/sw.js` each time, keep files with a hash in their name for a year and pictures without one for a day, and never keep a failed answer. Only the tag of a file says that it is unchanged, because Nitro takes any newer date as unchanged too, which after a return to an older build keeps the pages of the wrong one.

The same hook then puts the files that the worker stores into bundles of about 2 MB (`apps/web/src/service-worker/`). Workbox stores one file after another, and Chromium gives an installing worker only 3 requests at a time, so storing hundreds of files alone took about 90 seconds on a fast line, and a **Learner** who lost the signal before that could not open the app. An install step before Workbox in `sw.js` loads the bundles into Workbox's own cache; Workbox still answers every request and deletes old files. A version is stored completely or not at all.

- **Pages, code, media and icons have bundles of their own.** Pages are nearly the same, so they compress far better together, and an update changes them all. Of the code it changes a part, which the worker loads file by file. The build writes each bundle in Brotli as well, and Nitro sends that file: Railway and Cloudflare would use gzip, which looks back only 32 kB and misses that the pages are alike.
- **The code of the start is split by what changes together** (`apps/web/src/code-files.ts`). The name of a file has a hash, so a change also renames every file that names the changed one, and the phone loads them all again. The libraries, the code that single pages share, their routes and the list of all phrases therefore have a file each, and no file names the start file. The sound with the ball that rides on it, and the pages of the new *Phrases*, have one each too: a page that needs only a part of such code would otherwise cut it into small files for every page.
- **A new version never reloads the page under a Learner.** The plugin would do so as soon as the version is stored, in the middle of a phrase. `apps/web/src/lib/change-version.ts` loads the page anew only while nobody has touched it: within 20 seconds of opening the app, or of a return after 5 minutes or more away from a page without progress in memory. The app looks for a new version once the page has loaded, at each return, when the signal is back, and every 15 minutes. After a touch it waits for the next tap from one tab to another, with no sound and no open window. The move changes the address first and then loads that tab from the new version. Every other move leaves something that is only in memory, such as the place in a list or the sound a click asked for. The new worker has deleted the old files by then, so a page that lacks one loads anew at once. Only an open window and a text field hold that back.
- **The step uses private names of Workbox:** its cache name and its `__WB_REVISION__` keys. `tests/web-service-worker.test.ts` runs the built worker and fails when a Workbox upgrade changes them, or when an install needs more than 15 requests. `injectManifest` with a worker of our own would avoid the private names, but needs three more Workbox packages and a second build.

## Consequences

- **Lockfile migrated, not re-resolved:** `bun.lock` was produced by Bun's `pnpm-lock.yaml` migration. A fresh resolve would have moved 39 transitive packages (for example `@babel/*` and `@oozcitak/dom` 2 to 3). Upgrade dependencies deliberately, not as a side effect of the switch.
- **Root scripts pass `--no-script`:** `bun check` and `bun fmt` run a same-named `package.json` script when one exists, so the root `typecheck:root`, `fmt` and `fmt:check` scripts call `bun check --no-script` and `bun fmt --no-script` to avoid calling `check` or `fmt` recursively.
- **Root `typecheck` and `lint` cover every workspace:** they run the workspaces through Turborepo next to `typecheck:root` and `lint:root`, which check the files outside the workspaces. Turborepo would call a root task of the same name again and again, so those two have names of their own.
- **PNG bytes changed, pixels did not:** Bun 1.4 uses zlib-ng, so `bun run pwa:icons` writes PWA icons a few bytes smaller with identical pixels. `apps/web/tests/pwa-icons.test.ts` compares decoded pixels, so either encoding passes.
- **Developers need Bun 1.4.5 and Node 24.** Install the pinned Bun with `curl -fsSL https://bun.com/install | bash -s "bun-v1.4.5"`; `.nvmrc` selects Node for Vitest, Playwright and OXLint.
