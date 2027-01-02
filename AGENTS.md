# StreetThai (`thai-app`)

## Working with the owner

- **Every message works cold,** because the owner returns to it from several other threads. Open with what it is about in product words, where it stands and what you need. Big picture first, one screen, details when asked.
- **Before you ask the owner to decide,** hold the question against the ask filter in [`.agents/shared/pitch.md`](.agents/shared/pitch.md). Settle what fails it yourself.
- **Agreed work merges itself once green;** [`.agents/shared/owner-decides.md`](.agents/shared/owner-decides.md) says when, and what always waits for a yes. A thread that launches or messages another one says so in the first line, with a link to itself, because its message looks like the owner's.
- **Publish an Artifact only when the owner's own prompt asks for one.** Results go into the message, a local file or the PR.
- **A lasting lesson becomes a proposed `/add-rule <lesson>`,** and a private decision goes to the Linear document [Owner decisions and taste](https://linear.app/tomasz-goral/document/owner-decisions-and-taste-6bcde56f5094). Agent memory gets neither, because other threads cannot read it.
- **Before design, content or product work, read the sections of that document on your topic.** It holds what the owner chose, turned down and likes. The repo is public, so never copy from it into code, a PR or a commit.
- **When someone asks what they can do here,** answer from `internal-docs/how-we-work.md`.

## Tags in this file

- `[backlog: <target>]` = `<target>` is missing and must land before the feature code it governs; drop the tag once it exists and keep the rule.
- `[enforced-by: <target>]` = `<target>` will enforce this rule once it exists. Until then nothing checks it, so hold it by hand; drop each tag as its check lands, and delete the rule with its last tag.
- `<target>` is a repo path, `script <name>`, or `<file> rule <name>` (`<placeholder>` matches one segment); a tag covers every path in its bullet, paragraph, table row, or indented layout children.

## Context

- **Stack:** Turborepo + Bun workspace ([ADR-0003](docs/adr/0003-bun-toolchain.md); `apps/*` deployables, `packages/*` shared and domain modules, root `tests/` repo-level tests); every workspace extends `@streetthai/config` (TypeScript, OXLint, OXfmt). One TanStack Start PWA ([ADR-0001](docs/adr/0001-frontend-framework.md)) in `apps/web/` (a Bun server on Railway EU West behind Cloudflare, [ADR-0007](docs/adr/0007-railway-neon-platform.md)), with the Elysia 2 API mounted at `/api/v1` ([ADR-0005](docs/adr/0005-elysia-api-layer.md)), shadcn/ui on Base UI with Tailwind CSS plus the picks of the `pick-ui-library` skill ([ADR-0002](docs/adr/0002-ui-stack.md)), Neon Postgres through Drizzle, Better Auth inside the API, TanStack DB + RxDB + Dexie on the device, with progress joined through one API route ([ADR-0008](docs/adr/0008-better-auth-and-rxdb-sync.md)), Vercel AI SDK, build-time compiled Thai G2P Trie, Paddle.js + RevenueCat.
- **Runtime & commands:** Bun 1.4.5 (`packageManager` in `package.json`) installs, type checks, formats, runs scripts and `bun test`, and builds and runs Vite, Nitro and the production server (`bun --bun vite`); Node 24 LTS (`.nvmrc`) runs Vitest and Playwright; OXLint lints until `bun lint` ships in a stable Bun; JDK 17+ for TLC; Python + TLTK for the build-time G2P compiler (`[backlog: scripts/g2p/pyproject.toml]`). CI runs `bun run check` (types, lint, format, build, `test:bun`, `test:node`, `test:browser`; `lint:boundaries` `[backlog: .dependency-cruiser.cjs]` joins later) and `bun run test:e2e` on every push to a PR, drafts too, so push once, when the work is done; only the browser parts of `library-size.yml` (the whole library map) wait for ready for review. Before you push run the tests of the files you touched, `bun run typecheck`, `bun run lint` and any affected `bun run verify:<area>`. `bun run product:pull` reads `LINEAR_API_KEY` from the environment or a gitignored `.env.local` at the repo root.
- **Product source of truth:** business chapters 00-05 (`Product Vision 00 - Overview` through `Product Vision 05 - MVP Build Schedule & Validation Gates`) are Linear documents in project StreetThai. Read their gitignored mirror `.product-docs/` (index in its `README.md`), which a SessionStart hook (`.claude/settings.json`) keeps fresh; `bun run product:pull` forces a full refresh. Technical chapters 06-09 live in `internal-docs/product-vision/0[6-9]-*`. Ignore the archived `Archive (v13) - *` drafts. A chapter beats the 00 Overview; a newer ADR in `docs/adr/` beats a chapter; ask the owner when two chapters disagree.
- **Domain language & ADRs:** talk in the terms of [`GLOSSARY.md`](GLOSSARY.md). When the owner uses another word for one, answer with the term and teach it once, kindly, in half a sentence. Record every design decision as a concise ADR in `docs/adr/` (the `domain-modeling` skill), and correct an ADR or chapter 06-09 in the same PR that makes it wrong.
- **Issue tracker:** Linear project [StreetThai](https://linear.app/tomasz-goral/project/streetthai-fab86ba18a16), team `TOM`. Read the issue before you start and keep its state true, by [`.agents/shared/linear.md`](.agents/shared/linear.md).

## The owner's Mac

- Full suites and full builds run in CI.
- Stop only a process you started, by its number; `pkill` has stopped other threads and the owner's apps.
- Run a test file only through `bun test` or `bun run`. Plain `bun <file>` poisons the cache that all checkouts share.
- No test browser makes a sound on this Mac, ever. Playwright mutes only Chromium without a window; WebKit, Firefox and a window play the recordings out loud to the owner. So give every context that a script of yours opens `playNoSound` of `e2e/no-sound.ts` before its first page. The e2e flows have it through `e2e/network-guard.ts`.

## Technology values

**Fast, modern, trustworthy.** The values below are in priority order; when two conflict, the earlier one wins.

1. **Trustworthy checks.** No flaky test, ever: a flaky test is never retried, skipped or tolerated. When a test flakes or a check goes red, everyone stops and fixes it first, even when it is outside their task (**Interrupt order**).
2. **Modern, opinionated stack.** Prefer modern, fast-moving tools (today: Bun, Elysia, NitroUI, TanStack Start). RC and pre-1.0 versions are fine when they are pinned exactly, tested at our seams, and given a fallback in an ADR. Try new tools in gated spikes; spike code is never merged. The API has end-to-end types, validated input and output, one error shape, injected adapters, and no mocks.
3. **Fast everywhere.** The app, the repo and CI are extremely fast. A PR's CI finishes in under 3 minutes, within the per-suite budgets in **Layout & test routing**. Cut CI time before a budget breaks. Fix what measures slow; never retreat to an older stack because of it.
4. **Ship small, iterate.** Build what the issue asks for, no more. Fix cheap problems you notice (about 15 minutes of work) in place. File a follow-up only when it is clearly needed now; otherwise wait until we know more.

## Kill-conditions & formal verification

Load the `formal-verify` skill whenever creating or modifying code behind any row below:

| Invariant | Harm prevented | Verification method | Command |
| :--- | :--- | :--- | :--- |
| Allergy & dietary Thai text is exact and intact | Mistranslated or truncated **Allergy Cards** can cause physical harm | Exhaustive catalog + serialization invariant test | `bun run verify:allergy` `[backlog: script verify:allergy]` |
| Offline writes persist, and progress on two devices joins deterministically | Silent data loss or corruption at zero-signal street stalls, or one person's progress in another's account | TLA+ models of the notes that keep a tap on Save until the database holds it, of saved phrases on two devices (offline, lost answers, crashes, lost storage, removal and Undo), of the checks of a line on two devices (also beside an older version), and of accounts and tabs in one browser; each rule of the last three is also taken out, and the model must then fail; property tests on the real code, also of the **Daily Talk** in two tabs that stop between any two writes; browser IndexedDB sync tests run in the Vitest `browser` project; two devices in Chromium and WebKit against the production API on a real Postgres (`e2e/two-devices/`) | `bun run verify:sync`; after a change to the sync, the sign-in or the sign-out also `bun run verify:two-devices` (needs `DATABASE_URL` of a Postgres on this computer that may be thrown away; CI starts one); after a change to the rules or the models of the sync also `bun run verify:sync-models` |
| The monthly Thailand Pass takes nothing in the free days, at most one payment for each month and none after a cancel or a deletion, and access ends when it should; a 90-day Pass never renews | Charging somebody who owes nothing, or locking out somebody who paid | TLA+ models of the monthly Pass (lost messages, crashes, two tabs; each rule is also taken out, and the model must then fail) and of the 90-day Pass with the Offline Allowance; random stories on the real code | `bun run verify:entitlements` |
| Thai tones, Sound Spelling, Step-0 normalization, numeral verbalizer, and polite particles (`kráp`/`kâ`/`ká`) stay exact | Silent pedagogical or price-reading regressions | `fast-check` property tests + golden corpus against real G2P entry points | `bun run verify:g2p` (Step-0 normalization joins it with `[backlog: packages/nlp/index.ts]`) |

## Thai content provenance

- `[enforced-by: tools/oxlint/rules/thai-literals.ts]` Thai Unicode literals live only in `src/content/**`, `packages/*/lib/data/**`, `packages/nlp/lib/prompts/**`, `**/tests/**`, `**/*.test.{ts,tsx}`, and `e2e/**`; keep Thai lexical tables (numerals, acronyms, currency markers) in `lib/data/`.
- `[enforced-by: .dependency-cruiser.cjs rule inferred-thai-render-path]` Render Inferred Thai only through the `InferredThai` render path (Beta Tone Card UI, `internal-docs/product-vision/09-*`).

## Layout & test routing

```text
apps/
  web/                # TanStack Start PWA (`@streetthai/web`)
    components.json   # shadcn/ui CLI config (Base UI style, aliases)
    src/
      router.tsx      # Router factory (composition root)
      routes/         # TanStack Start file routes
      components/     # Shared cross-feature UI widgets and layout frames
        ui/           # shadcn/ui components, owned source (ADR-0002)
      features/       # Feature screens and feature-local logic (ADR-0002)
      service-worker/ # Bundles the files that the phone stores, and the worker's install step
      stage/          # Desktop layout from 1024px: window, large words, player and keys
      lib/utils.ts    # `cn` helper (clsx + tailwind-merge)
      legal/          # Legal page copy as typed data (Terms, Privacy, Refund) and seller facts
packages/
  config/             # Shared tsconfig, OXLint, and OXfmt config (`@streetthai/config`)
  ui/                 # Design tokens shared by apps/web and the NitroUI mobile app; no components (`@streetthai/ui`)
  <name>/             # Deep domain modules
    index.ts          # Public entry point (any root file in a package is public)
    lib/              # Private implementation (data/, parse/)
    tests/            # Package tests & fixtures (private)
tests/                # Repo-level tests workspace (`@streetthai/tests`)
src/content/          # Audited Thai, Sound Spelling, allergy data, and fixtures/
e2e/                  # Playwright Test flow specs and the `network-guard.ts` fixture
specs/tla/            # TLA+ models
scripts/g2p/          # [backlog: scripts/g2p/] Build-time Python/TLTK G2P Trie compiler
tools/oxlint/         # Custom repo-local lint plugins
tools/food-art/       # Food pictures drawn in code, and the script that writes them for the Food list
tools/topic-art/      # Pictures of Topics and Word Sets drawn in code, and the recipe for the next one
tools/street-art/     # Pictures of the street and the gecko drawn in code, and the rules for the next one
tools/pitch-check/    # Measures whether a new one-syllable clip has the tone of its word, before it is published
tools/library-size/   # Fills a checkout with the whole library map, to measure size and CI time (`library-size.yml`)
```

- **Deep-module boundaries (`[enforced-by: .dependency-cruiser.cjs rule deep-module-boundaries]` + `[enforced-by: .dependency-cruiser.cjs rule fixtures-test-only]` + `[enforced-by: .dependency-cruiser.cjs rule no-circular]`):** `lib/` imports freely within its package; external code and `tests/` import only root entry files; package tests live only in `packages/<name>/tests/`; only tests import `src/content/fixtures/`; zero cycles.
- **Property-test entry points:** expose domain operations (such as `syllabify`, `deriveTone`) on a package entry point when property tests need them.
- **`*.test.ts` (excluding `*.node.test.ts`, `*.browser.test.ts` and `*.verify.test.ts`) -> `bun test` (`bunfig.toml`; run the suite with `bun run test:bun`):** pure domain logic, G2P, `fast-check` with a fixed `seed`, and fast invariant tests; tests import `test` and `expect` from `vitest`, which `bun test` serves, so the OXLint test rules keep applying; CI suite total `< 30s`, the total `bun test` reports (`tools/bun/suite-budget.ts` fails the run over it; enforced at suite level, never as a per-test timeout).
- **`*.node.test.ts` -> Vitest `node` project (`vitest.config.ts`):** only tests that need the Node runtime, such as OXLint's `RuleTester` (rejects non-Node runtimes, [ADR-0003](docs/adr/0003-bun-toolchain.md#what-stays-on-node)); rename a test to `*.node.test.ts` only for such a runtime gap.
- **`*.verify.test.ts` -> Vitest `verify` project (`vitest.config.ts`, `.github/workflows/verify.yml`, `.github/workflows/verify-g2p.yml`):** invoked only via `bun run verify:<area>` where `<area>` is the filename prefix (e.g. `entitlements.verify.test.ts`), run in CI on changes to covered paths.
- **`*.test.tsx` and `*.browser.test.ts` -> Vitest `browser` project (`vitest.config.ts`):** Playwright Chromium headless with `timezoneId: "UTC"`, `locale: "en-US"`, `reducedMotion: "reduce"`, and a fixed clock via a `setClock` browser command (`page.clock`, `[backlog: tools/vitest/set-clock.ts]`) for UI and real IndexedDB/Dexie/RxDB (never `jsdom` or `happy-dom`); CI suite total `< 60s`, the `Duration` Vitest reports (`tools/vitest/suite-budget-reporter.ts` fails the run over it); CI splits the suite into ten parallel jobs of `< 90s` each. Set the size of the page before you mount, with one test per size, never back after a test: each change can stop Chromium for good. `tools/vitest/size-guard.ts` refuses a new size while the page shows something; only a test about the change itself uses `changeSize`, twice at most. `tools/vitest/stuck-suite-reporter.ts` ends a run whose page stopped answering.
- **`e2e/two-devices/*.devices.ts` -> Playwright Test (`playwright.two-devices.config.ts`, `.github/workflows/verify.yml`):** invoked only via `bun run verify:two-devices`, with the server in `apps/web/tests/two-devices-server.ts`; in CI one job for Chromium and two parallel jobs for WebKit, whose tests take `< 150s` each (`globalTimeout: 150_000`).
- **`e2e/*.spec.ts` -> Playwright Test (`playwright.config.ts`):** same context options as `browser`; CI suite total `< 60s` (`globalTimeout: 60_000`); CI runs them in two halves on two machines (`--shard`), the second one after the flow on the development server (`E2E_PROJECT`).

## Checks awaiting tooling

- **Zero flakiness:** keep `retry = 0` in `bunfig.toml` and `retry: 0` in `vitest.config.ts`, `retries: 0` and `forbidOnly: true` in Playwright (`playwright.config.ts`), and ban `.only`, `.skip`, `.todo`, and `page.waitForTimeout` in `packages/config/oxlintrc.json`. A browser test never counts real frames or looks at an animation that runs: it steps Motion with `advanceMotion`, or stops the others with `holdAnimations` before it acts (`apps/web/tests/stepped-motion.ts`).
- **Zero network in tests:** fail any request to a non-localhost origin in `bun test` (`tools/bun/localhost-only-fetch.ts`, preloaded by `bunfig.toml`), Vitest (`tools/vitest/localhost-only-fetch.ts` for `node`, the CSP header in `vitest.config.ts` for `browser`) and Playwright (`e2e/network-guard.ts`, imported by every spec instead of `@playwright/test`); inject fake AI, sync, and payment adapters.
- **Zero module mocking (`[enforced-by: tools/oxlint/rules/no-vi-mock.ts]`):** ban `vi.mock`, `vi.doMock`, `vi.importMock`, `vi.spyOn`, `vi.stubGlobal`, `vi.stubEnv`, `vi.useFakeTimers`, and `vi.setSystemTime`; pass fakes and adapters through function parameters.
- **No ambient nondeterminism (`[enforced-by: tools/oxlint/rules/no-ambient-nondeterminism.ts]`):** ban `Date.now`, `Date()`, `new Date()`, `performance.now`, `Temporal.Now`, `Math.random`, `crypto.randomUUID`, and `crypto.getRandomValues` in `packages/**` and `apps/web/src/components/**`; inject clocks and ID generators from the composition root `apps/web/src/router.tsx`.
- **Strict typing (`[enforced-by: tools/oxlint/rules/strict-typing.ts]`):** keep `strict`, `noUncheckedIndexedAccess`, and `exactOptionalPropertyTypes` in `packages/config/tsconfig.base.json` and `any` and non-null assertions (`x!`) banned in `packages/config/oxlintrc.json`; accept `unknown` only in input parsers (`packages/*/lib/parse/**` or `*.parse.ts`, narrowed with Zod) and `catch` clauses; write no `as` casts, except `as const` or an unavoidable `as` directly below `// SAFETY: <invariant>`.
- **Zero explanatory comments (`[enforced-by: tools/oxlint/rules/no-explanatory-comments.ts]`):** exempt generated files (`routeTree.gen.ts`); ban lint and TS suppressions (`oxlint-disable`, `@ts-ignore`, `@ts-expect-error`, `@ts-nocheck`); keep only legal headers, public-API doc comments, `// PLATFORM: <link or dep@version>`, `// SAFETY:`, and `// SHORTCUT: <ceiling>; <upgrade trigger>` (`PLATFORM`, `SAFETY`, and `SHORTCUT`: max 2 lines each; replace `TODO`/`FIXME` with `SHORTCUT:` or delete).
- **Public API first (`[enforced-by: tools/oxlint/rules/member-order.ts]`):** exports before non-exported declarations (except non-exported `const`, `let`, or `class` declarations an exported initializer reads at module load); class members public, protected, private.
- **E2E flow budget (`[enforced-by: tools/oxlint/rules/e2e-flow-budget.ts]`):** name each spec `e2e/<flow>.spec.ts` with `<flow>` from the rule's allowlist (`internal-docs/product-vision/07-*` sections 1-4 plus chapter 05 F3 Capture from `.product-docs/`) and max 1 `page.goto` per spec.
- **`AGENTS.md` freshness (`[backlog: tests/agents-md.test.ts]`):** fail if any `[backlog: <target>]` or `[enforced-by: <target>]` target already exists while its tag remains, or if any untagged path/glob or `bun run <script>` referenced here is missing. `tests/agent-skills.test.ts` already checks the skills.

## Unautomatable rules

- **Curated Thai provenance:** source learner-facing Thai, Sound Spelling, and allergy copy from `src/content/` only. Agents may generate Studio Pack content, Sound Spelling included, into the gitignored `.content-drafts/` through the content pipeline ([ADR-0009](docs/adr/0009-ai-generated-content-and-preview-audio.md)). The pipeline commits text that passed its checks, before it has audio, to `packages/content-pipeline/lib/data/library/`, where the app cannot import it. Agents approve content for testers only, through `bun run content:approve`, which writes AI Approvals into their own file; owner decisions, native verdicts and spot-checks change only in a PR the owner merges, and always outrank an AI Approval. One exception: the coordinator thread may merge a PR that only removes phrases the owner named in a chat, each recorded with `bun run content:decide --chat` ([ADR-0009](docs/adr/0009-ai-generated-content-and-preview-audio.md)). Use the owner's ElevenLabs and R2 keys only through `bun run content:voice` and `bun run content:publish`, which accept only items that passed the gate; never make library audio with another tool. AI never approves a line on allergies, and a line on health, medicine or danger only once its facts are checked against an official source. Only packs that passed the automated checks, plus owner-supplied cards marked `placeholder` for internal UI work, enter `src/content/`, and live builds load only packs whose texts the owner approved and that passed the native read and the native spot-check; never hand-author, machine-translate outside the pipeline, or hand-patch Thai there yourself, and never generate Allergy Card copy.
- **Staging holds the data of real testers.** Never fake a sign-in or a Thailand Pass there, not even inside a test browser. Look at paid pages in the local app or in browser tests with the fake server. Previews write to the same database and can't sign in ([ADR-0007](docs/adr/0007-railway-neon-platform.md)).
- **Before a content PR** run `bun run verify:g2p`, which `bun run check` does not contain. Then look for the old English of each changed line in `packages/content/lib/data/stall-talk.ts`, `apps/web/src/features/answer-drill/believable-answers.ts` and `apps/web/src/features/phrases/answers-to-questions.ts`, because they find a reply by its words. After phrases moved, read every full list, because a **Word Set** moves with the phrase it ends on.
- **No dish is ever called safe, healthy or without something** ([ADR-0014](docs/adr/0014-no-dish-is-ever-called-safe.md)).
- **Flaky test resolution:** fix root causes or refactor onto deterministic parameters/adapters, and replace an unfixable test with a deterministic one covering the same behavior (delete coverage only with owner approval), instead of inflating timeouts.
- **Property test regressions:** commit every failing `fast-check` seed and counterexample path as a fixed regression test in the suite that runs the property (`bun test`, or `verify`).
- **Literal unions:** derive literal unions from their typed source of truth instead of retyping them by hand.
- **Never weaken a check:** fix the code instead of loosening `oxlint`, TypeScript, `dependency-cruiser`, Vitest, or Playwright config or deleting tests (except as **Flaky test resolution** allows).

## Interrupt order

Flaky test > red check (any `bun run check`, `bun run test:e2e`, or `bun run verify:*` failure) > requested task.

When a higher-priority failure surfaces outside your current task, stop, report it to the owner, and fix it as a separate change before resuming the task, unless another thread already has it: then wait for that fix.

## Skills

Overrides (`.agents/skills/`):

- `design-taste-frontend` - the landing page (`apps/web/src/features/landing/`) and other public marketing pages only, never in-app PWA screens.
- `gh-stack` - for two or more dependent PRs, because separate squash merges force a rebase and a new CI run each. Open them ready for review (`--open`) and land them together with `gh stack merge <top PR> --yes --squash`, which takes every PR below along, so each one needs its yes.

Only the owner can start these four, and your skill list doesn't show them. Suggest `/ticket` for work that has no issue yet, `/steps` for work that needs several PRs, `/refine-streamlines` for what to build next, and `/add-rule` for a rule that should last.
