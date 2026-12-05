# Elysia 2 in `packages/api`, mounted in TanStack Start on Bun, is the API layer

StreetThai's HTTP API is an Elysia 2 app built by `createApi(adapters)` in `packages/api` and served from one TanStack Start catch-all route in `apps/web` under `/api/v1`, on the Bun runtime in Vercel `fra1`. The PWA and the Phase 2 NitroUI app call the same routes, and Eden Treaty gives both a typed client from the exported `type App`. The [TOM-29](https://linear.app/tomasz-goral/issue/TOM-29) spike checked this against four Hard Gates and five scored Non-Gates in [TOM-30](https://linear.app/tomasz-goral/issue/TOM-30) to [TOM-33](https://linear.app/tomasz-goral/issue/TOM-33). The handoff comments on those issues hold the raw evidence; no spike code was merged.

## Every Hard Gate passed, so the fallback did not run

TOM-29 rule R2 rules out the Elysia-on-Bun plan if any gate G1-G4 fails, and rule R3 then falls back to Elysia on Node or to Hono with `@hono/zod-openapi`. No gate failed, so R3 was not applied. Non-Gates N1-N5 score 0 to 3.

| ID | Criterion | Result | Evidence |
| -- | -- | -- | -- |
| G1 | `apps/web` builds and runs on Bun with an offline PWA | PASS | `bun --bun vite build` exits 0 in about 3.3 s and precaches 16 entries; the service worker controls the page; e2e 5/5, offline specs 10/10 with `--repeat-each=5` (TOM-30) |
| G2 | Vercel `fra1` on Bun, AI SDK stream arrives incrementally | PASS | `bun1.4.x` runtime, `::fra1::` in `x-vercel-id`; `streamText` chunks arrive about 280-340 ms apart (TOM-31) |
| G3 | Zod 4 validation through Standard Schema, OpenAPI from it | PASS | Plain `z.object(...)` schemas, no TypeBox; OpenAPI 3.1.2 lists 401, 404, 409, 422 and 500 per route (TOM-32) |
| G4 | `bun test` through `app.handle`, fakes as parameters | PASS | 22 tests, no network, no module mocks, suite 103-114 ms (TOM-32) |
| N1 | Eden Treaty types under TypeScript 7 | 2 | Exact success, error-union, stream and `Blob` types; dates and the 422 union are wrong (below). `turbo run typecheck --force` 711 ms to 882 ms with 11 routes |
| N2 | Supabase JWT auth as an Elysia macro | 3 | Injected verifier; missing, expired, wrong-issuer and wrong-signature tokens return 401 in the error shape, typed in Eden |
| N3 | Cold start and bundle size, Bun vs Node | 1 | Bundle 673 KB vs 678 KB compressed and warm latency equal; Bun cold start about 300-500 ms slower (TOM-31) |
| N4 | NitroUI client by absolute URL, including streaming | 2 | Typed calls work on the iOS 27.2 Simulator; the stream needs SSE, Hermes needs a `Blob`/`File` shim, and `type App` needs the DOM lib (TOM-33) |
| N5 | OXLint strict rules on idiomatic Elysia | 2 | `oxlint --deny-warnings` clean with no `as` casts; Eden bracket chains need a `const` to dodge `no-unexpected-multiline`, and the custom rules were checked by hand |

## One catch-all route mounts the whole API

`apps/web/src/routes/api/$.ts` declares `server.handlers.ANY`, which passes the request to `api.fetch(request)`. The Elysia app owns the `/api/v1` prefix, so routing, validation, auth and errors all live in `packages/api`, and TanStack Start only forwards. Elysia lands only in the server bundle (0 client files), and the service worker precaches no `/api` URL.

```mermaid
flowchart LR
  PWA["apps/web PWA"] -->|"same-origin /api/v1"| R["apps/web src/routes/api/$.ts (ANY)"]
  N["NitroUI app"] -->|"Eden treaty, absolute fra1 URL"| R
  R --> A["createApi(adapters).fetch(request)"]
  C["apps/web/src/server/api.ts (composition root)"] -->|"now, generateId, languageModel, verifyAccessToken"| A
```

`packages/api` exports `createApi(adapters)` and `type App = ReturnType<typeof createApi>`. `ApiAdapters` holds every side effect: the clock, the ID generator, the AI SDK `LanguageModel` and the access-token verifier. The composition root in `apps/web/src/server/api.ts` passes production adapters, and tests pass fakes through a `createTestApi(overrides)` helper, which keeps handler tests inside the zero-mocking and no-ambient-nondeterminism rules in `AGENTS.md`.

Pin `elysia`, `@elysia/eden` and `@elysia/openapi` exactly through `workspaces.catalog` in `package.json` (spike: `2.0.0-rc.7`, `2.0.0-rc.1`, `2.0.0-rc.1`), along with the peer dependencies Elysia 2 needs even with Zod only: `typebox`, `exact-mirror` and `openapi-types`.

## Auth is a Supabase JWT checked by an injected verifier

A route opts in with `{ auth: true }`. The `auth` macro reads `Authorization: Bearer <token>`, calls the injected `AccessTokenVerifier`, derives `learner` (`{ learnerId, isAnonymous }`), declares the 401 response and adds `bearerAuth` security to the OpenAPI. `createSupabaseAccessTokenVerifier` wraps `jose` `jwtVerify` with the Supabase issuer and audience `authenticated`. Tests pass it an HS256 key with a test secret, and production can pass a JWKS getter from `createRemoteJWKSet` without touching the macro.

## Every error has the shape `{ error: { code, message, issues } }`

One `errorTranslator` plugin maps each domain error class and Elysia's `NotFound`, `ParseError` and `ValidationError` to a closed `apiErrorCodes` union (`unauthorized`, `not-found`, `conflict`, `validation`, `bad-request`, `internal`), with the status in `apiErrorStatus`. `issues` is always an array of `{ path, message }`, filled from Zod on a 422. Anything unmapped is masked as a 500 `internal`, so no stack or message leaks. This replaces Elysia 2's default RFC 9457 `application/problem+json` body.

Elysia 2 does not infer error responses from `throw` or from `onError` mappings, so a status reaches the OpenAPI and the Eden types only when it is declared. The macro declares 401, each route declares its own 404 or 409, and the translator declares 422 and 500 once through `guard({ schema: "merge", response })`.

## Streaming routes use SSE

Stream routes answer `text/event-stream` through Elysia `sse()`, not a plain `text/plain` generator. The plain stream worked in browsers and through Vercel, but on NitroUI it failed twice. iOS NSURLSession content sniffing holds back a `text/plain` body with no `nosniff` header until it ends, and Eden `2.0.0-rc.1` streams a `text/*` response only when `transfer-encoding` is `chunked`, which NitroUI's fetch reports as `Identity`, so Eden returned one string. Over SSE, Eden on NitroUI yielded `{"data":"Sa"}`, `{"data":"wat"}` and `{"data":"dee"}` at +2, +304 and +606 ms.

## Eden clients must handle two type mismatches

- **Dates arrive as `Date`, typed as `string`.** Eden converts ISO datetime strings to `Date` objects at runtime, but the inferred type stays `string`. Treat datetime fields as `Date | string` at the call site, or parse them with the route's Zod schema, until the contract types are fixed.
- **The 422 body is a union.** `error.status === 422` narrows the error, but on routes without a `response` schema `error.value` is `ValidationProblem | { error: ... }`, so callers need an extra `"error" in value` check. Declaring a `response` schema on every route removes the extra member.

Kebab-case path segments need bracket access (`api["memory-bank"]["phrase-cards"]`). Bind such a chain to a `const` before calling it, because oxfmt wraps it in a way that OXLint's `no-unexpected-multiline` flags.

## The NitroUI app needs a shim and DOM-free contract types

NitroUI 0.3.0's Hermes runtime has `fetch`, `Headers`, `ReadableStream`, `TextDecoder` and `AbortController`, but no `Blob`, `File`, `FormData`, `Request`, `Response`, `EventSource` or `WebSocket`. Every Eden call with a body throws `ReferenceError: Property 'Blob' doesn't exist` until the app installs a two-line `Blob`/`File` stub.

Importing `type App` from `packages/api/index.ts` needs `allowImportingTsExtensions` and `lib: DOM` in the native app's tsconfig. Without the DOM lib, Elysia's handler types silently become `any`. With it, the type checker no longer catches globals Hermes lacks. The 406 KB Release bundle carried no Elysia, `jose` or OpenAPI code, so the type import leaks no server code. Before Phase 2, `packages/api` should emit a DOM-free `.d.ts` contract, and the native app should call it through a small client wrapper that installs the shim and narrows the 422 union.

## Elysia 1 habits break on Elysia 2

- Route hooks go before the handler: `(path, hook, handler)`. The 1.x order `(path, handler, hook)` throws a "legacy order" error, which surfaces as a failed prerender.
- Error mappers are `.onError(Class, fn)`. The `.error(Class, fn)` from the release post is undefined in rc.7.
- `guard({ schema: "standalone" })` throws; use `"merge"`.
- Macros are `.macro({ name: def })` with `derive`, not `.macro(name, def)` with `resolve`.
- Plugin scope is `.as("plugin" | "global")`, not `{ as: "scoped" }`.
- Plugins moved to `@elysia/eden` and `@elysia/openapi`; the `@elysiajs/*` packages are still 1.x.
- The OpenAPI document is served under the app prefix, at `/api/v1/openapi/json`.

## Move the API to a standalone `apps/api` when it outgrows the PWA

The API stays inside `apps/web` while it ships with the PWA. Move it to its own deployable `apps/api`, still built by `createApi`, when any of these happen:

- The NitroUI app needs API releases on its own schedule, separate from PWA deploys.
- Streaming or webhooks outgrow the Vercel function limits of the shared deployment.
- API cold starts slow the PWA's server rendering.

Because the app lives in `packages/api` and takes its adapters as parameters, the move adds a new composition root and changes no route code.

## Consequences

- **Release candidate:** Elysia 2 is `2.0.0-rc.7` and Eden and OpenAPI are `2.0.0-rc.1`. The RC already changed APIs without notice (the hook order and `.error`), so upgrade one pinned version at a time and rerun the handler and Eden type tests.
- **Bun cold-start penalty:** on Vercel, a Bun cold start costs about 300-500 ms more than Node (first-request medians 1350 ms on Bun 1.4.x and 1061 ms on Node 24, both including about 500 ms of round trip from a `cle1` edge). We accept it for one runtime across local, CI and prod, per the Bun-everywhere decision in [ADR-0003](0003-bun-toolchain.md). Re-measure an idle-wait cold start from near `fra1`; if the penalty holds, switch the function to Node by removing `bunVersion` from `apps/web/vercel.json`.
- **Eden rc.1 `transfer-encoding` check:** Eden reads a `text/*` body as a stream only on `transfer-encoding: chunked`, which breaks plain streams on NitroUI. SSE avoids it; report it upstream.
- **`engines.node` alone disables `bunVersion`:** Vercel ignores `bunVersion` in `vercel.json` when the deployed `package.json` sets `engines.node` without `engines.bun`. Pin `"bunVersion": "1.4.x"`; `"1.x"` ran Bun 1.3.14.
- **OpenAPI gaps:** a generator route gets no 200 entry, and a binary 200 in `detail.responses` is dropped when the route also sets `response`. Document stream and binary responses another way, for example through the OpenAPI `references` option.
- **Bundle weight:** the spike server output was 2.9 MB, including elysia 743 kB, typebox 297 kB and zod 205 kB.
- **Follow-up checks:** run N4 on a real device, and build the custom OXLint rules for member order, no `as` and no explanatory comments so N5 is checked automatically.
