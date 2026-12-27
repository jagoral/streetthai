# Better Auth inside the Elysia API signs learners in, and RxDB replicates through Elysia routes

Sign-in is Better Auth, running as a library inside the Elysia API at `/api/v1/auth/*` and storing users and sessions in Neon ([ADR-0007](0007-railway-neon-platform.md)). Learner data replicates through three Elysia routes per collection, which implement RxDB's HTTP replication protocol: a checkpointed pull, a push that detects conflicts, and an SSE change stream. Every replicated write therefore passes through the same Zod validation, auth macro and error shape as the rest of the API ([ADR-0005](0005-elysia-api-layer.md)), and the `verify:sync` model describes a protocol this repo owns. The [TOM-65](https://linear.app/tomasz-goral/issue/TOM-65) spike passed both gates on a deployed preview; the evidence comment on that issue holds the raw numbers.

| ID | Gate | Result |
| -- | -- | -- |
| G3 | Better Auth signs in on a preview, the handoff works across storage boundaries, and protected routes return 401 in the error shape | PASS for the email code: a real code went out through Resend EU, sign-in returned a bearer token, and an anonymous call got `401 {error:{code:"unauthorized",...}}`. The handoff passed between two clients with no shared storage. Google sign-in was not run: the OAuth client waits for the privacy page ([TOM-47](https://linear.app/tomasz-goral/issue/TOM-47)) |
| G4 | `learner_settings` syncs through Elysia and survives offline edits and reconnect | PASS: a Vitest browser test with real IndexedDB (Dexie storage) against a real Bun server covers offline edits, a close and reopen with a pending push, a delete against a stale edit, and ABA, 100 runs with no failure. The same routes ran on Neon in staging and in the preview |
| N5 | OXLint strict rules on Better Auth and Drizzle code | 2: no `as` casts were needed. First-pass code hit `no-underscore-dangle` on RxDB's `_deleted` (fixed with a destructuring rename), plus `no-shadow`, `consistent-function-scoping`, `no-bare-error` and `no-array-sort`, all fixed without a suppression |

## Sessions are bearer tokens, for the PWA and the NitroUI app alike

Better Auth runs with the `bearer`, `emailOTP` and `oneTimeToken` plugins, plus Google as a social provider once its client exists. A successful sign-in returns the session token in the `set-auth-token` header. Both clients store it and send `Authorization: Bearer <token>`, because a cookie does not reach the NitroUI app and the API keeps one auth path. The `auth` macro passes the request headers straight to Better Auth's `auth.api.getSession` and derives `learner` as `{ learnerId, email }`, with no verifier port in between. Tests pass real Better Auth on `memoryAuthDatabase()` through `app.handle`, so the 401 path is tested without mocks. A sign-in lasts 90 days from the last visit, as long as a **Thailand Pass**, so that nobody has to ask for a code in the middle of a trip. Better Auth's handler is mounted with `parse: "none"` so Elysia leaves the request body to it.

Sign-in methods for the PWA MVP are Google and a 6-digit email code that expires after 10 minutes. Sign in with Apple waits for the NitroUI iOS app, where App Store Guideline 4.8 requires it.

## The installed app signs in through a one-time-token handoff

An iOS home-screen app shares no cookies or storage with Safari, so Google sign-in that ends in a Safari tab cannot reach the app directly. The handoff closes that gap:

```mermaid
sequenceDiagram
  participant App as Installed PWA
  participant Safari as Safari tab
  participant API as Elysia API
  App->>App: pick a random handoff ID (at least 32 chars)
  App->>Safari: open sign-in with the handoff ID
  Safari->>API: sign in (Google or email code)
  Safari->>API: POST /auth-handoff/:id/complete (bearer)
  API->>API: store a hashed one-time token for 3 minutes
  App->>API: POST /auth-handoff/:id/claim
  API-->>App: one-time token, exactly once
  App->>API: POST /auth/one-time-token/verify
  API-->>App: set-auth-token
```

The server stores only the SHA-256 of the handoff ID, and a claim deletes the row, so a second claim returns 404. Better Auth's verify returns the same session the Safari tab holds, not a new one, so signing out in either place signs out both.

## Replication is RxDB's HTTP protocol over three routes

| Route | Body | Answer |
| -- | -- | -- |
| `POST /api/v1/sync/learner-settings/pull` | `{ checkpoint: { id, updatedAt } \| null, limit }` | Documents changed after the checkpoint, oldest first, and the new checkpoint |
| `POST /api/v1/sync/learner-settings/push` | `[{ assumedMasterState?, newDocumentState }]` | The current server document for each conflict; an empty array means every write applied |
| `GET /api/v1/sync/learner-settings/stream` | none | SSE: `ready` on connect (the client answers with a resync), `change` with a pull-shaped batch, and `heartbeat` every 8 s |

All three require `{ auth: true }` and scope every query to the session's learner. The server alone sets `updatedAt`, as `max(now, last + 1)` per learner inside the push transaction, with the learner's rows locked `FOR UPDATE`, so a `(updatedAt, id)` checkpoint never skips a change. `updatedAt` lives only on the server and in the checkpoint, so the client RxDB schema in `@streetthai/db` stays unchanged. A push conflicts when the server document differs from `assumedMasterState`, and RxDB's default handler lets the server version win. Clients read the stream with `fetch` and a stream parser, not `EventSource`, because `EventSource` cannot send an `Authorization` header and Hermes has no `EventSource`.

## A guest keeps data on the device until first sign-in

A learner without an account writes only to local RxDB, and nothing replicates. On first sign-in, replication starts. Local documents the server has never seen are pushed without an `assumedMasterState` and applied. A document that already exists on the server, because the learner used the app on another device first, conflicts and the server version wins. Anonymous server accounts are not created, so the API never holds data for someone who has not signed in.

## Two marks tell a page what the database cannot say in time

The database opens after the first paint, but the page must know at once which polite word the Learner says and whether they have started. [`learner-voice-store.ts`](../../apps/web/src/db/learner-voice-store.ts) therefore keeps two marks in `localStorage`, and it is the only code that writes the polite word.

| Mark | Holds | Written |
| :--- | :--- | :--- |
| `streetthai.polite-word.v1` | `krap` or `ka`, with `*` until the database has saved it | with every choice |
| `streetthai.started.v1` | `1` | when the Learner chooses on a screen of the app, or presses Start; once for a word saved before the marks existed |

- **The database wins over the mark**, except over one with `*`, which is saved again.
- **A change that the database reports never starts the app** and never replaces a word this tab has not saved yet.
- **Every page is prerendered with `kráp`.** For somebody who says `kâ`, the parts that depend on the voice (`useVoiced`) stay hidden, in their place, until the app has put them right. Nobody who says `kâ` is greeted with `kráp`.

## The days on which a line was met stay on the device

So that old lines can come back, [`met-days.ts`](../../apps/web/src/features/old-lines/met-days.ts) keeps in `localStorage`, under `streetthai.met-days.v1`, for each phrase on how many different days the Learner has met it and the last of these days, and the last two days on which they met anything. It is not replicated.

- **A phrase counts as met** when it was heard or left with Next, where it also becomes the Learner's place in a Topic. The Learner's own lines in the first conversation count at its end, the country only when it has a line.
- **A day begins at local midnight.** A day that is one ahead, after a flight to the west, counts as today. A day further ahead comes from a wrong clock and is ignored once the line is met again.
- **[`oldLines`](../../apps/web/src/features/old-lines/old-lines.ts) decides the order:** the lines met on the fewest days first, then those met the longest ago. How many of them a screen shows is up to the screen.

## The Memory Bank is one document per saved phrase, on the device only

A saved phrase is one document, `{ id, savedAt }`, in the RxDB collection `memory_bank` ([`memory-bank.ts`](../../packages/db/lib/memory-bank.ts)). It has no replication routes yet, so it never leaves the device. Two devices that save different phrases touch different documents, and removing a phrase leaves RxDB's deleted document as a tombstone, so a later push can tell the server about the removal instead of the server's copy bringing the phrase back.

- **A new collection leaves the old data alone.** Dexie storage keeps each collection in an IndexedDB database of its own, so adding one runs no migration on a Learner's settings or Pass. `memory-bank.browser.test.ts` proves it in real IndexedDB, from a copy of the schemas that shipped before.
- **The Memory Bank may fail alone.** On a phone without room for the new collection, settings and the Pass still open and saving reports an error, because a full disk must not lock out a **Learner** who paid.
- **`savedAt` only moves forward.** A save counts as at least 1 ms later than the newest save and tap that its tab knows of, so the last saved phrase stands first, even after an undo or when the device's clock went back. Only a save before the database is open can stand below older ones, when the clock went back since the last visit.
- **Ids are never rewritten.** A document keeps the id of the **Phrase Card** that was saved. `currentPhraseId` in `@streetthai/content` maps a retired id to its replacement at the moment of reading, so a wrong row in [`retired-phrases.ts`](../../packages/content/lib/data/retired-phrases.ts) can be corrected without touching what the Learner saved. The app hides an id it does not know and never deletes it.
- **A tap on Save is noted before the database is open.** The database loads after the page, on a slow line for seconds, and a phrase that the app shows as saved must outlive a close or a crash in that time. The tap writes a note to `localStorage` at once, one per phrase, with what the **Learner** last wanted ([`saved-notes.ts`](../../apps/web/src/features/saved/saved-notes.ts)). The database takes it over, and only then the note goes. The next start shows and carries out what is left. When the browser refuses a note, it lasts until the tab closes. When a new release has replaced the code of the database, or the signal is gone, the database never opens in that visit. The notes stay, the phrases show as saved, and the next start stores them.
- **Notes are safe to repeat, and one tab at a time carries them out.** A note holds the time of the save, so doing it twice changes nothing, and a Web Lock keeps a late write of one tab from undoing a tap in another. `bun run verify:sync` checks the order of these steps, in [`SavedNotes.tla`](../../specs/tla/SavedNotes.tla) and on the real code.
- **"Saved on this device" waits for the database.** A browser may write `localStorage` to the disk a moment later, so the words appear only once the Memory Bank holds the phrase.
- **One refused write never blocks the next.** RxDB's cached queries and `incrementalUpsert` keep a rejected promise until the app reloads. Settings, the Pass and the Memory Bank therefore read and write through [`documents.ts`](../../packages/db/lib/documents.ts) or the storage itself, in a queue per collection. Only a collection that IndexedDB refused to open stays closed until the app reloads.
- **Clearing browser data loses the phrases.** Until replication exists there is no second copy, and a browser may also evict the data of a site that is rarely opened. The Saved screen says that saves live on this device only.
- **Replication needs a conflict rule of its own.** With RxDB's default handler the server wins, so a phrase a guest saves again would be lost at first sign-in when the server holds its tombstone. Settle that rule, and model it in `verify:sync`, together with the routes. `savedAt` orders the phrases of one device and is not a trustworthy time: one save under a clock that runs ahead moves every later save after it.

## Consequences

- **Content equality cannot catch ABA.** A server value that changes and changes back looks unchanged to an offline client, so its stale edit is accepted. That is fine for `learner_settings`. Collections where last-writer detection matters, such as review logs, must replicate a server revision field, and the `verify:sync` TLA+ model must cover it.
- **The handoff needs a confirmation code before launch.** Anyone can open the sign-in page with a handoff ID they made, so a phishing link could hand a victim's session to the attacker's app. Show the same short code in the app and in the Safari tab, and complete the handoff only after the learner confirms they match.
- **The handoff is not yet tested on a device.** The spike tested it between two clients with no shared storage, not from iOS Safari to a home-screen app.
- **Sync fan-out is in-process.** The Postgres store notifies listeners in the same process, which works with one Railway replica. Move to `LISTEN/NOTIFY` or a broker before adding a replica.
- **`@streetthai/db` must expose its RxDB collections** (or accept a replication hook) so the app can start replication; the spike's browser test declared the schema inline.
- **Guest merge is per document.** A learner who onboarded as a guest on a second device keeps the first device's settings after signing in. Revisit if learners report lost choices.
