# Paddle webhooks are the sole Entitlement truth, bounded by a TLA+-verified state machine and monotonic Offline Allowance

`packages/entitlements` owns the pure **Entitlement** state machine and Drizzle Postgres schema, verified by `specs/tla/Entitlements.tla` (`bun run verify:entitlements`) before any checkout or webhook code lands. Verified Paddle webhooks at `POST /api/v1/webhooks/paddle` are the only path that writes paid **Entitlement** state to Neon Postgres; the PWA reads server-provided checkout config at runtime, polls `GET /api/v1/learner/entitlement` after checkout, and caches **Offline Allowance** in RxDB behind a monotonic clock floor. One write path keeps TLA+ correspondence tight, prevents webhook-vs-REST double grants, and guarantees a **Thailand Pass** never auto-renews or miscomputes expiry.

```mermaid
flowchart LR
  UI["Paywall + Sign-In sheet (apps/web)"] -->|"GET /api/v1/checkout/config"| CFG["Runtime Paddle config (packages/api)"]
  UI -->|"art16mConsentedAt + custom_data.learnerId"| PDL["Paddle.js overlay"]
  PDL -->|"checkout.completed (poll ~15s)"| ME["GET /api/v1/learner/entitlement"]
  PDL -->|"Signed HMAC webhook"| WH["POST /api/v1/webhooks/paddle (parse: none)"]
  WH -->|"1 DB txn: event_id + transaction_id dedupe"| ENT["packages/entitlements -> Neon Postgres"]
  ME --> ENT
  ME -->|"snapshot + checkedAt"| RX["RxDB entitlement cache + highWaterAt (packages/db)"]
```

## Thailand Pass stacks up to 365 days and stays mutually exclusive with Subscription in the UI

Each **Thailand Pass** purchase adds 90 days to `max(now, currentExpiresAt)`, capped at 365 total banked days (at most four stacked passes) so repeated taps or accidental re-purchases cannot create multi-year liabilities. Refunding a stacked pass subtracts 90 days from `expiresAt` clamped to `now`, preserving earlier unrefunded days instead of wiping the whole pass. The Paywall blocks purchasing a **Subscription** while a **Thailand Pass** is active (offering pass extension instead) and blocks purchasing a **Thailand Pass** while a **Subscription** is active. If concurrent checkouts or out-of-order webhooks still deliver both for the same **Learner**, the server reducer preserves the longer paid expiry so a paying **Learner** is never silently locked out and emits a wide-event anomaly for manual resolution.

## Offline Allowance extends both paid states by seven days behind a monotonic clock floor

While offline, both **Thailand Pass** and **Subscription** retain paid **Entitlement** up to `expiresAt + 7 days` (**Offline Allowance**), so an offline device is not locked out during a **Subscription** renewal or a **Thailand Pass** extended on another device. `packages/db` persists the latest server snapshot (`status`, `expiresAt`, `checkedAt`) alongside a monotonic `highWaterAt` (`max(storedHighWaterAt, checkedAt, deviceNow)`), and offline checks evaluate against `max(deviceNow, highWaterAt)` so rolling the phone clock backward cannot extend access or revive an expired pass. Reconnecting replaces local state immediately with server truth from `GET /api/v1/learner/entitlement`.

## Webhook ingestion is strictly idempotent, ordered by occurred_at, and sole truth

`POST /api/v1/webhooks/paddle` mounts with `{ parse: "none" }` in `packages/api` (matching `/auth/*` in [ADR-0005](0005-elysia-api-layer.md)) so HMAC verification reads the exact raw body before Zod parsing. Every accepted delivery runs inside one Postgres transaction that records `event_id` (unique key) and deduplicates **Thailand Pass** grants by `transaction_id`, ignoring events older than the stored `occurred_at` watermark so retries or out-of-order deliveries never double-stack `+90d` or regress state. Invalid HMAC signatures return `401`, transient database errors return `500` so Paddle retries, and valid signatures with an unknown `custom_data.learnerId` or irrelevant event type record the `event_id`, emit a wide-event anomaly, and return `200` to stop retry storms.

After `checkout.completed`, the client shows the *"Activating your pass"* state while polling `GET /api/v1/learner/entitlement` for about 15 seconds, then falls back to *"We'll email you when it's ready"* if the webhook is still in flight.

## Runtime checkout config, sign-in handoff, and EU consent stay server-anchored

`GET /api/v1/checkout/config` serves the public Paddle environment (`sandbox` or `production`), client token, and three price IDs validated at boot by `packages/env`, so one Railway image ([ADR-0007](0007-railway-neon-platform.md)) runs against sandbox on staging and live in production without `VITE_*` build-time duplication. An unauthenticated **Learner** tapping Buy opens a minimal email-code Sign-In sheet wired to the existing Better Auth `/api/v1/auth/*` routes ([ADR-0008](0008-better-auth-and-rxdb-sync.md)) and resumes checkout once a `learnerId` exists for `custom_data.learnerId`. The Paywall requires the unchecked EU Art. 16(m) waiver checkbox before opening Paddle.js, forwards `art16mConsentedAt` and `legalTextDate` in `custom_data`, and persists both on webhook commit; Settings exposes the `paddle.net` and support-email refund/withdrawal link from `apps/web/src/legal/refund.ts`.

## TLA+ and CI verification gate entitlement code

`specs/tla/Entitlements.tla` models purchase, activation, `+90d` stacking up to 365 days, refund subtraction, expiry, **Offline Allowance**, and untrusted device-clock steps; `bun run verify:entitlements` runs TLC (JDK 17+ against a pinned `tla2tools.jar`) alongside `packages/entitlements/tests/entitlements.verify.test.ts` in the Vitest `verify` project, enforced on entitlement-path PRs by `.github/workflows/verify.yml`. `apps/web/drizzle.config.ts` expands from a single schema string to an array covering both `packages/api/auth-schema.ts` and `packages/entitlements/schema.ts` so the existing boot migrator applies entitlement migrations automatically.

## Consequences

- **No RevenueCat in Phase 1:** Neon Postgres alone holds **Entitlement** truth for the PWA; RevenueCat REST sync waits for the Phase 2 NitroUI mobile app.
- **No Early Access deferred-start in Gate 3:** Checkout sells only the standard **Thailand Pass** (`$19.99`) and Monthly/Annual **Subscriptions** (`$9.99/mo`, `$59.99/yr`) matching `apps/web/src/legal/terms.ts`; deferred-start dates require unified legal copy first.
- **Deferred F1 lifecycle controls:** Opt-in 7-day trial, 1-click Cancel in Settings, Day-80/358 reminder emails, `Delete Account` cascade, and any dedicated EU C-234/25 withdrawal flow stay scoped to F1 (`TOM-75`).
- **Two-PR delivery for `TOM-71`:** PR 1 lands `specs/tla/Entitlements.tla`, `verify:entitlements`, `.github/workflows/verify.yml`, `packages/entitlements`, multi-schema Drizzle migrations, and the three `/api/v1` routes; PR 2 lands the RxDB **Offline Allowance** cache, minimal email-code Sign-In sheet, Paywall + Paddle.js overlay, Settings status, and Playwright checkout flow with an injected fake Paddle adapter.
