# Bun 1.4.5 runs the repo toolchain, and runs the app once the PWA plugin is replaced

**Status:** accepted, amended 2026-12-05 by [ADR-0005](0005-elysia-api-layer.md) and the [TOM-29](https://linear.app/tomasz-goral/issue/TOM-29) spike. The original decision kept the app on Node; the amendment moves the app to Bun once [TOM-35](https://linear.app/tomasz-goral/issue/TOM-35) lands.

Bun 1.4.5 is the package manager, type checker, formatter, script runner and default test runner. It replaces pnpm, `tsc --noEmit`, the oxfmt binary and most of the Vitest `node` project. Bun will also build and run `apps/web` once [TOM-35](https://linear.app/tomasz-goral/issue/TOM-35) replaces `@vite-pwa/tanstack` with `vite-plugin-pwa` and pins `bunVersion` in `vercel.json`: Vite and Nitro in dev and build, and the Vercel `fra1` function from [ADR-0001](0001-frontend-framework.md). Until then Vite, Nitro and the Vercel function run on Node 24, for the reason in [The PWA plugin, not Vite, kept the app on Node](#the-pwa-plugin-not-vite-kept-the-app-on-node). Node 24 also runs Vitest, Playwright and OXLint. Bun is pinned exactly through `packageManager` in `package.json`, which `oven-sh/setup-bun` reads in CI.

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

A test becomes `*.node.test.ts` only when Bun cannot run it. Two do today: `apps/web/tests/vite-config.node.test.ts` loads the Vite config, which still uses `@vite-pwa/tanstack` ([why Bun cannot load it](#the-pwa-plugin-not-vite-kept-the-app-on-node)); it moves to `bun test` with [TOM-35](https://linear.app/tomasz-goral/issue/TOM-35). `tools/oxlint/tests/no-bare-error.node.test.ts` uses OXLint's `RuleTester`, which refuses non-Node runtimes. Bun has no browser mode, so the browser project stays on Vitest.

## What stays on Node

- **OXLint stays the linter.** `bun lint` exists only in the 1.4.6 canary, so it cannot be pinned. Replace OXLint once a stable Bun ships `bun lint` and runs the repo's custom plugin in `tools/oxlint/` with the same results.
- **Vitest browser tests and Playwright stay on Node.** Bun has no browser mode, and both drive Playwright Chromium.
- **OXLint's `RuleTester` stays on Node.** It refuses non-Node runtimes, so `tools/oxlint/tests/*.node.test.ts` keep running in the Vitest `node` project.
- **Move a `*.node.test.ts` back to `*.test.ts`** as soon as `bun test` runs it, so the Vitest `node` project only shrinks.

## The PWA plugin, not Vite, kept the app on Node

The [TOM-29](https://linear.app/tomasz-goral/issue/TOM-29) spike found that the `findPackageJSON` blocker came from the PWA plugin, not from Vite, Nitro or TanStack Start. `bun --bun vite build` fails with `Export named 'findPackageJSON' not found in module 'node:module'`, and only `@vite-pwa/workbox-build@8.0.15` and `@unplugin-pwa/core@0.0.8`, both pulled in by `@vite-pwa/tanstack`, import it. Both wrap the call in `try/catch`, but a named ESM import fails when the module loads, before that code runs.

With the plugin replaced, everything passed on Bun ([TOM-30](https://linear.app/tomasz-goral/issue/TOM-30), [TOM-31](https://linear.app/tomasz-goral/issue/TOM-31)). Plain `vite-plugin-pwa@2.0.0` (Workbox 7.4.1) builds under `bun --bun vite build`, the built server runs on `bun .output/server/index.mjs`, the service worker controls the page, and the offline e2e specs pass. A scan of the 355 packages in the `vite-plugin-pwa` dependency tree found no `findPackageJSON` import, and all 192 named imports from Node built-ins in that tree exist in Bun 1.4.5. On Vercel, the `vercel` preset plus `"bunVersion": "1.4.x"` runs the function on Bun 1.4.x in `fra1` (Vercel picks the patch version; 1.4.4 was observed) and streams incrementally. `NITRO_PRESET=bun` is wrong for Vercel, because it emits a standalone server and no `.vercel/output`.

The owner chose Bun everywhere: one runtime across local, CI and prod, accepting a slower Vercel cold start than on Node. [ADR-0005](0005-elysia-api-layer.md) holds the cold-start measurements and the one-line `vercel.json` switch back to Node.

The PWA plugin becomes plain `vite-plugin-pwa`, with the service worker generated in Nitro's `vite:compile:before` hook. The plugin's own service worker step runs before Nitro prerenders the HTML, so the hook generates it after the prerender and before the server bundle, pointed at Nitro's output folder. The Workbox options must set `clientsClaim` and `skipWaiting`, or the worker activates without controlling the page, and still need a `manifestTransforms` entry that keys each `index.html` by its route, or an offline `/settings` misses the cache. Until [TOM-35](https://linear.app/tomasz-goral/issue/TOM-35) lands, `apps/web` keeps `@vite-pwa/tanstack`, its scripts run Vite under Node, and `vite-config.node.test.ts` stays in the Vitest `node` project.

## Consequences

- **Lockfile migrated, not re-resolved:** `bun.lock` was produced by Bun's `pnpm-lock.yaml` migration. A fresh resolve would have moved 39 transitive packages (for example `@babel/*` and `@oozcitak/dom` 2 to 3). Upgrade dependencies deliberately, not as a side effect of the switch.
- **Root scripts pass `--no-script`:** `bun check` and `bun fmt` run a same-named `package.json` script when one exists, so the root `typecheck`, `fmt` and `fmt:check` scripts call `bun check --no-script` and `bun fmt --no-script` to avoid calling `check` or `fmt` recursively.
- **PNG bytes changed, pixels did not:** Bun 1.4 uses zlib-ng, so `bun run pwa:icons` writes PWA icons a few bytes smaller with identical pixels. `apps/web/tests/pwa-icons.test.ts` compares decoded pixels, so either encoding passes.
- **Developers need Bun 1.4.5 and Node 24.** Install the pinned Bun with `curl -fsSL https://bun.com/install | bash -s "bun-v1.4.5"`; `.nvmrc` still selects Node.
