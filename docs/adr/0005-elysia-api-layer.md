# Elysia 2 in `packages/api`, mounted in TanStack Start on Bun, is the API layer

StreetThai's HTTP API is an Elysia 2 app built by `createApi(adapters)` in `packages/api` and served from one TanStack Start catch-all route in `apps/web` under `/api/v1`, on the Bun server that Railway runs in EU West behind Cloudflare ([ADR-0007](0007-railway-neon-platform.md)). `apps/web` builds and runs on Bun ([ADR-0003](0003-bun-toolchain.md)). The PWA and the Phase 2 NitroUI app call the same routes, and Eden Treaty gives both a typed client from the exported `type App`. The [TOM-29](https://linear.app/tomasz-goral/issue/TOM-29) spike tested this in [TOM-30](https://linear.app/tomasz-goral/issue/TOM-30) to [TOM-33](https://linear.app/tomasz-goral/issue/TOM-33). The handoff comments on those issues hold the raw evidence; no spike code was merged.

The stack follows the project's technology values: modern technology, an extremely fast repo and app, and an API built with mature, opinionated practices and excellent developer experience. Elysia (end-to-end types through Eden, validation and OpenAPI built in), Bun and NitroUI were picked for those values. Where the spike found a cost, such as the RC status, the decision accepts it and re-measures rather than dropping back to an older stack.

## Every Hard Gate passed, so the fallback did not run

The spike had four Hard Gates, G1-G4: rule R2 says any failure rules out the Elysia-on-Bun plan. Rule R3 is the fallback: if G1 or G2 failed, rerun on Node; if G3 or G4 failed, compare against Hono with `@hono/zod-openapi`. No gate failed, so R3 was not applied. The five Non-Gates, N1-N5, are quality criteria scored 0 to 3 that cannot rule the plan out.

| ID | Criterion | Result | Evidence |
| -- | -- | -- | -- |
| G1 | `apps/web` builds and runs on Bun with an offline PWA | PASS | `bun --bun vite build` exits 0 in about 3.3 s and precaches 16 entries; the service worker controls the page; e2e 5/5, offline specs 10/10 with `--repeat-each=5` (TOM-30) |
| G2 | The deployed API on Bun streams incrementally | PASS | `streamText` chunks arrived about 280-340 ms apart from an EU deploy on Bun 1.4 (TOM-31); SSE events arrive one by one through Cloudflare on Railway (TOM-65) |
| G3 | Zod 4 validation through Standard Schema, OpenAPI from it | PASS | Plain `z.object(...)` schemas, no TypeBox; OpenAPI 3.1.2 lists the errors each route declares, for example 200/422/500 on health, plus 401/404/409 on the phrase-card routes (TOM-32) |
| G4 | `bun test` through `app.handle`, fakes as parameters | PASS | 22 tests, no network, no module mocks, suite 103-114 ms (TOM-32) |
| N1 | Eden Treaty types under TypeScript 7 | 2 | Exact success, error-union, stream and `Blob` types; dates and the 422 union are wrong (below). `turbo run typecheck --force` 711 ms to 882 ms with 11 routes |
| N2 | Bearer auth as an Elysia macro | 3 | Injected verifier; missing, expired and invalid tokens return 401 in the error shape, typed in Eden |
| N3 | Cold start and bundle size, Bun vs Node | 1 | Bundle 673 KB vs 678 KB compressed and warm latency equal; on a scale-to-zero function Bun started about 300-500 ms slower (TOM-31). The Railway server stays up, so learners never hit a cold start |
| N4 | NitroUI client by absolute URL, including streaming | 2 | Typed calls work on the iOS 27.2 Simulator; the stream needs SSE, Hermes needs a `Blob`/`File` shim, and `type App` needs the DOM lib (TOM-33) |
| N5 | OXLint strict rules on idiomatic Elysia | 2 | `oxlint --deny-warnings` clean with no `as` casts; Eden bracket chains need a `const` to dodge `no-unexpected-multiline`, and the custom rules were checked by hand |

Before building `packages/api`, read the [TOM-32](https://linear.app/tomasz-goral/issue/TOM-32) handoff: it lists the Elysia 1 to 2 breaking changes and the OpenAPI gaps the spike hit.

## One catch-all route mounts the whole API

`apps/web/src/routes/api/$.ts` declares `server.handlers.ANY`, which passes the request to `api.fetch(request)`. The Elysia app owns the `/api/v1` prefix, so routing, validation, auth and errors all live in `packages/api`, and TanStack Start only forwards. Elysia lands only in the server bundle (0 client files), and the service worker precaches no `/api` URL.

The app has no server functions of TanStack Start. Their client would still go to every page, 11 kB compressed with the code that packs the answers, because an adapter inside TanStack Start can ask for it. So [`no-server-functions.ts`](../../apps/web/src/no-server-functions.ts) leaves it out of the build. The build stops when somebody writes a server function, and when a new version of TanStack Start keeps that client in another place.

```mermaid
flowchart LR
  PWA["apps/web PWA"] -->|"same-origin /api/v1"| R["apps/web src/routes/api/$.ts (ANY)"]
  N["NitroUI app"] -->|"Eden treaty, absolute API URL"| R
  R --> A["createApi(adapters).fetch(request)"]
  C["apps/web/src/server/api.ts (composition root)"] -->|"now, generateId, logger, auth"| A
```

`packages/api` exports `createApi(adapters)` and `type App = ReturnType<typeof createApi>`. `ApiAdapters` holds every side effect as `{ now, generateId, logger, auth: { database, emailSender, emailFrom, secret, baseURL } }`: the clock, the ID generator, the wide event logger, and what Better Auth needs to store sessions and send sign-in codes ([ADR-0008](0008-better-auth-and-rxdb-sync.md)). The AI SDK `LanguageModel` and the sync stores join it when their routes land. The composition root in `apps/web/src/server/api.ts` passes production adapters, and tests pass fakes through a `createTestApi(overrides)` helper, which keeps handler tests inside the zero-mocking and no-ambient-nondeterminism rules in `AGENTS.md`.

Pin `elysia`, `@elysia/eden` and `@elysia/openapi` exactly through `workspaces.catalog` in `package.json` (`2.0.0-rc.9`, `2.0.0-rc.1`, `2.0.0-rc.1`; the spike ran Elysia `2.0.0-rc.7`), along with the peer dependencies Elysia 2 needs even with Zod only: `typebox`, `exact-mirror` and `openapi-types`.

## Auth is a bearer session that Better Auth checks directly

A route opts in with `{ auth: true }`. The `auth` macro passes the request headers to Better Auth's `auth.api.getSession`, derives `learner` (`{ learnerId, email }`), sets `learnerId` on the request's wide event and declares the 401 response. There is no verifier port: Better Auth already takes its storage through the injected `auth.database`, so tests run real Better Auth on `memoryAuthDatabase()` through `app.handle` and still need no mocks ([ADR-0008](0008-better-auth-and-rxdb-sync.md)). A request without a token answers 401 `unauthorized` in the error shape, and one with an expired or unknown token 401 `session-ended`, after which a device hides the progress of the account ([ADR-0008](0008-better-auth-and-rxdb-sync.md)).

## Every error has the shape `{ error: { code, message, issues } }`

One `errorTranslator` plugin maps each domain error class and Elysia's `NotFound`, `ParseError` and `ValidationError` to a closed `apiErrorCodes` union (`unauthorized`, `not-found`, `conflict`, `validation`, `bad-request`, `internal`), with the status in `apiErrorStatus`. `issues` is always an array of `{ path, message }`, filled from Zod on a 422. Anything unmapped is masked as a 500 `internal`, so no stack or message leaks. This replaces Elysia 2's default RFC 9457 `application/problem+json` body.

Elysia 2 does not infer error responses from `throw` or from `onError` mappings, so a status reaches the OpenAPI and the Eden types only when it is declared. The macro declares 401, each route declares its own 404 or 409, and the translator declares 422 and 500 once through `guard({ schema: "merge", response })`.

## Streaming routes use SSE

Stream routes answer `text/event-stream` through Elysia `sse()`, not a plain `text/plain` generator, because the plain stream fails on NitroUI. `curl -sN` received the plain stream incrementally from a deploy (TOM-31) and from the built Bun server (TOM-32), but not on NitroUI. Long-lived streams send an event at least every 8 s, because Bun closes a connection idle for 10 s ([ADR-0007](0007-railway-neon-platform.md)). On NitroUI it failed twice. iOS NSURLSession content sniffing holds back a `text/plain` body with no `nosniff` header until it ends, and Eden `2.0.0-rc.1` streams a `text/*` response only when `transfer-encoding` is `chunked`, which NitroUI's fetch reports as `Identity`, so Eden returned one string. Against a local Bun server sending the same three chunks 300 ms apart, Eden on NitroUI yielded `{"data":"Sa"}`, `{"data":"wat"}` and `{"data":"dee"}` over SSE at +2, +304 and +606 ms.

## Eden clients must handle two type mismatches

- **Dates arrive as `Date`, typed as `string`.** Eden converts ISO datetime strings to `Date` objects at runtime, but the inferred type stays `string`. Treat datetime fields as `Date | string` at the call site, or parse them with the route's Zod schema.
- **The 422 body is a union.** `error.status === 422` narrows the error, but on routes without a `response` schema `error.value` is `ValidationProblem | { error: ... }`, so callers need an extra `"error" in value` check. Declaring a `response` schema on every route removes the extra member.

## The NitroUI app needs a shim and DOM-free contract types

NitroUI 0.3.0's Hermes runtime has `fetch`, `Headers`, `ReadableStream`, `TextDecoder` and `AbortController`, but no `Blob`, `File`, `FormData`, `Request`, `Response`, `EventSource` or `WebSocket`. Every Eden call with a body throws `ReferenceError: Property 'Blob' doesn't exist` until the app installs a two-line `Blob`/`File` stub.

Importing `type App` from `packages/api/index.ts` needs `allowImportingTsExtensions` and `lib: DOM` in the native app's tsconfig. Without the DOM lib, Elysia's handler types silently become `any`. With it, the type checker no longer catches globals Hermes lacks. The 406 KB Release bundle carried no Elysia, `jose` or OpenAPI code, so the type import leaks no server code.

## Move the API to a standalone `apps/api` when it outgrows the PWA

The API stays inside `apps/web` while it ships with the PWA. Move it to its own deployable `apps/api`, still built by `createApi`, when any of these happen:

- The NitroUI app needs API releases on its own schedule, separate from PWA deploys.
- Streaming, sync or webhooks need their own scaling, separate from the PWA's server rendering.

Because the app lives in `packages/api` and takes its adapters as parameters, the move adds a new composition root and changes no route code.

## Consequences

- **Release candidate:** Elysia 2 is `2.0.0-rc.9` and Eden and OpenAPI are `2.0.0-rc.1`. The RC already changed APIs without notice (the hook order and `.error`), so upgrade one pinned version at a time and rerun the handler and Eden type tests.
- **Eden rc.1 `transfer-encoding` check:** Eden reads a `text/*` body as a stream only on `transfer-encoding: chunked`, which breaks plain streams on NitroUI. SSE avoids it; report it upstream.
- **Bundle weight:** the spike server output was 2.9 MB, including elysia 743 kB, typebox 297 kB and zod 205 kB.
- **Follow-ups:**
  - Before Phase 2, emit a DOM-free `.d.ts` contract from `packages/api`, and have the native app call it through a small client wrapper that installs the `Blob`/`File` shim and narrows the 422 union.
  - Run N4 on a real device.
  - Build the custom OXLint rules for member order, no `as` and no explanatory comments, so N5 is checked automatically.
