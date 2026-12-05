# Bun 1.4.5 runs the repo toolchain, Node runs the app

Bun 1.4.5 is the package manager, type checker, formatter, script runner and default test runner. It replaces pnpm, `tsc --noEmit`, the oxfmt binary and most of the Vitest `node` project. Node 24 still runs everything Bun cannot run yet: Vite and Nitro (dev, build and the Vercel `fra1` functions from [ADR-0001](0001-frontend-framework.md)), Vitest browser tests, Playwright and OXLint. Bun is pinned exactly through `packageManager` in `package.json`, which `oven-sh/setup-bun` reads in CI.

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

A test becomes `*.node.test.ts` only when Bun cannot run it. Two do today: `apps/web/tests/vite-config.node.test.ts` loads the Vite config, which calls `node:module` `findPackageJSON`, missing in Bun. `tools/oxlint/tests/no-bare-error.node.test.ts` uses OXLint's `RuleTester`, which refuses non-Node runtimes. Bun has no browser mode, so the browser project stays on Vitest.

## What stays on Node, and when to revisit

- **OXLint stays the linter.** `bun lint` exists only in the 1.4.6 canary, so it cannot be pinned. Replace OXLint once a stable Bun ships `bun lint` and runs the repo's custom plugin in `tools/oxlint/` with the same results.
- **Vite, Nitro and Vercel stay on Node.** `apps/web` scripts call the `vite` binary, which runs under Node. Revisit when Bun implements `findPackageJSON`, then check the Vite build and the Vercel functions under Bun before moving them.
- **Move a `*.node.test.ts` back to `*.test.ts`** as soon as `bun test` runs it, so the Vitest `node` project only shrinks.

## Consequences

- **Lockfile migrated, not re-resolved:** `bun.lock` was produced by Bun's `pnpm-lock.yaml` migration. A fresh resolve would have moved 39 transitive packages (for example `@babel/*` and `@oozcitak/dom` 2 to 3). Upgrade dependencies deliberately, not as a side effect of the switch.
- **Root scripts pass `--no-script`:** `bun check` and `bun fmt` run a same-named `package.json` script when one exists, so the root `typecheck`, `fmt` and `fmt:check` scripts call `bun check --no-script` and `bun fmt --no-script` to avoid calling `check` or `fmt` recursively.
- **PNG bytes changed, pixels did not:** Bun 1.4 uses zlib-ng, so `bun run pwa:icons` writes PWA icons a few bytes smaller with identical pixels. `apps/web/tests/pwa-icons.test.ts` compares decoded pixels, so either encoding passes.
- **Developers need Bun 1.4.5 and Node 24.** Install the pinned Bun with `curl -fsSL https://bun.com/install | bash -s "bun-v1.4.5"`; `.nvmrc` still selects Node.
