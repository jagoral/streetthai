# Better Auth inside the Elysia API signs learners in, and one route joins their progress

Sign-in is Better Auth, running as a library inside the Elysia API at `/api/v1/auth/*` and storing users and sessions in Neon ([ADR-0007](0007-railway-neon-platform.md)). The app reads and writes a **Learner**'s progress on the device, so nothing waits for the network. One Elysia route, `POST /api/v1/learner/progress`, joins what the devices of one account know. Every synced write therefore passes through the same Zod validation, auth macro and error shape as the rest of the API ([ADR-0005](0005-elysia-api-layer.md)), and `bun run verify:sync` checks rules that this repo owns. The [TOM-65](https://linear.app/tomasz-goral/issue/TOM-65) spike passed the sign-in gate on a deployed preview; the evidence comment on that issue holds the raw numbers.

| ID | Gate | Result |
| -- | -- | -- |
| G3 | Better Auth signs in on a preview, the handoff works across storage boundaries, and protected routes return 401 in the error shape | PASS for the email code: a real code went out through Resend EU, sign-in returned a bearer token, and an anonymous call got `401 {error:{code:"unauthorized",...}}`. The handoff passed between two clients with no shared storage. Google sign-in was not run: the OAuth client waits for the privacy page ([TOM-47](https://linear.app/tomasz-goral/issue/TOM-47)) |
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

## Progress follows the account

The rules are pure functions in [`@streetthai/progress`](../../packages/progress/index.ts). The route and the device call the same ones. The exchange is not switched on yet: until it is, all progress stays on the device.

RxDB's replication protocol is not used. In it one side of a conflict wins, but progress made on two devices must be added together. Most of the progress is also not in RxDB: Home needs it before the database opens, so it is in `localStorage`.

| Kind | Rule when two devices differ |
| :-- | :-- |
| Phrases heard, built, started | A mark only ever becomes true. A retired id is mapped to the current one first. |
| Order of the phrases | The day of the last opening, then its turn: one more than the highest turn that the device knew. |
| Days on which a line was met | All days together, each once, at most the latest 30. A count from before days were kept stays beside them, one per area, and the largest total wins. |
| Saved phrases | One entry per save, with a random id. "Removed" only ever becomes true. |
| Old phrases offered on a day | The newer day wins. For one day, the lines and the end come from one device, the same one everywhere, and what was left behind on either counts. |
| Polite word, old phrases not remembered, later the missed answers | The account wins when both sides changed. The next change of the device that made the last one is never a conflict. |
| First conversation said to its end, sound intro done | A mark only ever becomes true. |

- **Missing is not removed.** A browser may drop its storage at any time. Only a removal that somebody tapped travels.
- **A removal ends the saves that the device showed, and no other.** A phrase that was saved again elsewhere stays saved. After an exchange has noted the removal, Undo is a new save in the old place. Before that it only takes back the tap, so a removal on another device still counts. An Undo has the time of the old save, so an Undo on another device can be the same phrase on the screen. A removal then ends both.
- **When in doubt a phrase stays saved.** If the app is closed in the milliseconds in which an exchange writes, one removal may have to be repeated: the phrase comes back once, and the **Learner** removes it again. No save is lost by this.
- **Taps and the exchange take turns, under the lock `streetthai.saved` that taps use already.** The notes that wait are carried out before a request, before its answer and before the Memory Bank is changed. Otherwise a waiting removal would end a save that nobody saw. The device then notes its own saves and removals, joins the answer, changes the Memory Bank, and only then notes what it shows. [`area-record.ts`](../../apps/web/src/sync/area-record.ts) takes these steps. The stores in `localStorage` are written just before the record, so that a choice from the account is never taken for one that was made here. Without Web Locks there is no exchange.
- **The record knows of each save whether the Memory Bank shows it.** Together with "removed" that gives the four states of the model. A phrase that was saved on two devices before they met keeps the time of each, so it can stand in another place of the two lists.
- **When it is exchanged** ([`exchange-moments.ts`](../../apps/web/src/sync/exchange-moments.ts)): at a start, once the page can be used, and after a sign-in, both times everything; when the app goes to the background and something waits; when the app or the signal comes back; when another page stands and the last exchange is over five minutes old; and once more at a sign-out, for three seconds at most. Not more than one a minute, except for a start, a sign-in, a sign-out, and what waits when the app goes to the background. There is no timer and no open connection. A laptop that lies open beside the phone does not change by itself.
- **News shows at once only on a page that nobody has touched** since it opened or since somebody came back to it ([`show-news.ts`](../../apps/web/src/sync/show-news.ts)). After a touch it waits for the next page, so that nothing changes under a finger. Saved phrases always show at once.
- **One exchange at a time in an area** ([`exchange.ts`](../../apps/web/src/sync/exchange.ts)), under a lock of its own, so that no tap waits for the network. A tab that does not get the lock leaves the exchange to the other one. A request is given up after 15 seconds. When it still reaches the account later, it changes nothing that a newer one said.
- **After a fault of the server** the device waits one, five and then thirty minutes. Without a signal it does not count. A request that the server cannot read is not repeated before the next start. When the server no longer knows the session, it ends, as it does today.
- **A device sends single entries, never a whole document**, so an old version of the app cannot erase what it does not know. The same request twice changes nothing.
- **Limits:** 500 entries and 64 KB per request, 5,000 entries per **Learner**, and no day later than tomorrow. A day from a wrong clock is dropped alone, and the marks beside it stay. One bad entry is refused alone. A full account takes no new entries, but those that it holds still change. Logs hold counts, never ids.
- **An answer means stored.** One table, `learner_progress`, holds one row per account, and a transaction locks that row, so two devices wait for each other. The entries are text that only `@streetthai/progress` reads. An entry that is missing from the answer was refused, and the device keeps it.
- **Each area keeps a record of what it knows and what still waits** ([`device.ts`](../../packages/progress/lib/device.ts)). An entry stops waiting when an answer holds it and it has not changed since it was sent. An area is confirmed when nothing waits and the account has answered at least once. An entry that a version of the app or of the server cannot read, because of a new kind or a new field, is kept as it is and handed on, and while it waits, the area is not confirmed. Beside such an entry the server takes nothing: it names it apart from the entries that it has read, and what the device sent goes on waiting. "Nothing joins twice" is held by the property tests of `packages/progress`, not by the models.
- **A device whose clock is more than a day slow** leaves out the newer days of other devices. They stay in the account, and the device gets them with the next full answer.
- **One day of a line can be missing in the account.** The stores of the app keep a count and the last day, and the record notes the days one by one. When a line is met again before its last day was noted, that day is lost. It only decides which old phrases come back first.
- **What stays on the device:** the name, the country, the chosen country and job, the unfinished place in the conversation, theme and sounds, marks of what was asked or seen once, such as why a line ends in `ká`, kept recordings, Food choices, and the session. `met-days` also holds the country and the job that the **Learner** said to Bee. So a line is only sent when everybody says it in the conversation, or when its phrase was heard on its own page, and a country never, except the example. A saved phrase travels, also one that names a country, because the **Learner** saved it on purpose. Today only the example has a page with Save, and it is saved under the id of the example whatever country the page says. [`area-stores.ts`](../../apps/web/src/sync/area-stores.ts) decides it.

## Each owner has an area in the browser

Several people can use one browser. An area is a set of storage keys, a database and a session. It belongs to nobody yet, or to one account. A pointer names the current one, and the keys and the database from before areas are the first one.

[`area.ts`](../../apps/web/src/lib/area.ts) hands each store its storage. A tab reads the pointer once, when it loads. [`area-owners.ts`](../../apps/web/src/lib/area-owners.ts) writes the owner and the pointer when somebody signs in, and also when somebody signs out once [`area-switch.ts`](../../apps/web/src/lib/area-switch.ts) turns the exchange on, which is off. Until then only an account that signs in after another one leaves the first area. Theme, sounds, and what a list shows first belong to the device, and are the same in every area.

- **Without an account nothing leaves the device.** On sign-in the owner is written into the area before there is a session, and then its progress is joined with the account. Anonymous server accounts are not created.
- **Storage that was lost in part is asked about.** This is not built yet, and the exchange must not go on without it: until then the phrases that are left belong to the next person who signs in, as they do without areas. A browser can drop `localStorage` and keep the database. When the app finds anything in the database that travels and none of its keys, it first writes a mark that lasts until the question is answered, and only then its other keys. Until somebody signs in, the app shows what is there, as today. When the database cannot be read, a sign-in treats the area as one that somebody may have used.
- **Sign-in decides under one lock**, and reads the owner again there. Another tab may have signed in meanwhile.
- **Names of areas are random and never used again.** What a tab that was left open still writes stays in its own area, and never reaches the next account. Such a tab loads the current area as soon as it notices.
- **Another account gets its own area, and sees only its own progress.** Progress that somebody made after a sign-out stays apart and unseen. Once somebody is signed in, the app asks "Is this yours?" and says what is there, such as the number of saved phrases, but no name and no email. Only a "yes" moves it into their account. The rules of the question ([`unclaimed.ts`](../../apps/web/src/sync/unclaimed.ts)):
  - It is asked only when a phrase was opened or saved there, not for the sound intro or the first conversation alone.
  - After a "no" that person is not asked again about what was there then. The next person is asked anew.
  - A wrong "no" can be undone. While such progress is on the device, Settings shows a row to whoever is signed in, which opens the same question. Closing it there changes no answer.
  - Progress that nobody claims is never deleted by the app. It stays in this browser until somebody says "yes" or removes the website data, or the browser removes it.
  - Closing it is a "no" for now. It comes once more on another day, and then never again for the same progress.
  - A "yes" copies first and marks the old area only then. After a stop in between, the question comes once more, and nothing counts twice, because the old area keeps the ids in a record of its own. What never travels, such as the name, comes along where this person has none. A choice that was made here stays. The marked area is noted once more before it is deleted. When something was learned in it since, as in a tab that did not notice, it is an area of nobody again and the question comes once more. The look for the question, the "yes" and the deletion take turns under the lock of the sign-in.
- **An area keeps its owner when the session ends by itself**, after 90 days without a visit, or because the server no longer knows it. The device goes on showing the progress of that owner, and whatever is learned there belongs to them. The cost: if somebody else learns there without signing in, those phrases reach the owner's account at their next sign-in, and that other person cannot take them along and is not asked. Nothing of the owner reaches the other account. Noting such progress apart would need a second place in every store, for a case that is rare.
- **A session from before areas names the owner of its area** at the first start with the switch on. An area whose session had ended before that names nobody, so it goes to the next person who signs in, as today.
- **What somebody has before they learn anything goes to whoever signs in:** that Start was pressed, and the polite word. Everything else in an area counts as learned.
- **Sign-out opens a new, empty area,** after it has tried to send what the account does not have. Without the exchange it empties nothing, because this device may hold the only copy: `browserToLeave` asks for `sendLast`. The next person sees nothing of this one, and nothing that somebody left unclaimed. The old area is deleted once the server has confirmed everything in it and no tab holds it. [`delete-old-areas.ts`](../../apps/web/src/sync/delete-old-areas.ts) does it at a start of the app, and notes the area once more before it, because something may have been tapped after the last exchange. A tab holds a lock on its area from the moment that area has an owner. A tab that holds a lock loads anew when somebody comes back to it with Back, so a tab in an area of nobody holds none, and such an area is never deleted. What never travels is then gone from this device. Somebody who learns without an account on a shared device therefore no longer sees that progress after another person has signed in and out. It is kept, and theirs again after a sign-in and a "yes".
- **Only a confirmed tap removes progress that was not sent.** When the session of an account has ended by itself, or the account was deleted, the device goes on showing its progress. Settings then offers to remove it. A new, empty area opens at once, and the old one is deleted as soon as no tab holds it. The question says when something has not reached the account. Such an area is never opened again, not even by its owner. Progress of nobody cannot be removed in this way, and neither can the progress of somebody who is signed in.
- **The switch goes on in two releases, at least 14 days apart.** With the first one, areas get their owners, and tabs hold and follow their area, but a sign-out empties nothing. The second one empties and deletes. A tab that is older than both knows only the first area. It loads the newest version when somebody comes back to it after five minutes, or at the next change of a tab. What is learned in it until then is noted before the deletion, or stays after it as progress of nobody, about which the app asks.
- **A deleted account is never filled again by a device.** The old session ends with the account, and an account made later with the same email is another owner. For a device this looks like any session that has ended: it goes on showing what it holds, until somebody signs in with another account. The route also locks the row of the user, so a request that was let in just before the deletion writes nothing.
- **A sign-out without a signal ends the session on this device only.** The token is gone from the device, so nobody there can use it, but the server keeps the session until it expires. The app does not keep the token to tell the server later, because the next person could use it.

## The models prove that each rule is needed

`bun run verify:sync-models` runs [`SavedSync.tla`](../../specs/tla/SavedSync.tla) for saved phrases on two devices, and [`AccountAreas.tla`](../../specs/tla/AccountAreas.tla) for people and tabs in one browser. [`check-rules.ts`](../../tools/tla/check-rules.ts) then takes out one rule after the other, and fails unless the model breaks the promise that this rule keeps. It also shows that the good endings can be reached, because a model in which nothing arrives would keep every promise. `bun run verify:sync-wide` checks larger bounds and takes some minutes, so do it in CI, not on a computer that somebody works on. CI runs both only when the rules or the models change, because the models read no other code. Three saves found errors that two did not. Outside CI, TLC uses two cores at a low priority and stops after five minutes. `bun run verify:sync` runs the same walk of two devices on the functions of `@streetthai/progress`.

## Two marks tell a page what the database cannot say in time

The database opens after the first paint, but the page must know at once which polite word the Learner says and whether they have started. [`learner-voice-store.ts`](../../apps/web/src/db/learner-voice-store.ts) therefore keeps two marks in `localStorage`, and it is the only code that writes the polite word.

| Mark | Holds | Written |
| :--- | :--- | :--- |
| `streetthai.polite-word.v1` | `krap` or `ka`, with `*` until the database has saved it | with every choice |
| `streetthai.started.v1` | `1` | when the Learner chooses on a screen of the app, or presses Start; once for a word saved before the marks existed |

- **The database wins over the mark**, except over one with `*`, which is saved again.
- **A change that the database reports never starts the app** and never replaces a word this tab has not saved yet.
- **Every page is prerendered with `kráp`.** For somebody who says `kâ`, the parts that depend on the voice (`useVoiced`) stay hidden, in their place, until the app has put them right. Nobody who says `kâ` is greeted with `kráp`.

## The days on which a line was met are counted on the device

So that old lines can come back, [`met-days.ts`](../../apps/web/src/features/old-lines/met-days.ts) keeps in `localStorage`, under `streetthai.met-days.v1`, for each phrase on how many different days the Learner has met it and the last of these days, and the last two days on which they met anything. It is sent only by the exchange above.

- **A phrase counts as met** when it was heard or left with Next, where it also becomes the Learner's place in a Topic. The Learner's own lines in the first conversation count at its end, the country only when it has a line.
- **A day begins at local midnight.** A day that is one ahead, after a flight to the west, counts as today. A day further ahead comes from a wrong clock and is ignored once the line is met again.
- **[`oldLines`](../../apps/web/src/features/old-lines/old-lines.ts) decides the order:** the lines met on the fewest days first, then those met the longest ago. How many of them a screen shows is up to the screen.
- **[`offerFrom`](../../apps/web/src/features/old-lines/offer.ts) chooses six of them for a day,** four before the new phrases and two after. Up to three that the Learner forgot come first. One place goes to a phrase that came back before and has rested, two days after the first time and four after a later one. The other places go to phrases that never came back. Among them, one that has waited three days goes first, because otherwise the new phrases of a conversation pass it every day: "I'm off, see you!" from day 4 would come back on day 10. After it, and among those that have rested, the phrases of a conversation come first: the Topic "Getting to know people" and the lines of the first talk. So, at one Scene a day, no phrase waits longer than three days for its first return, and every phrase of days 1 to 6 is back by day 7, but one at most, which is back by day 8. The price is that fewer come back twice, because six places cannot do both. The tests in [`old-lines.test.ts`](../../apps/web/tests/old-lines.test.ts) hold the promises for one week, two weeks and skipped days.

## The Memory Bank is one document per saved phrase

A saved phrase is one document, `{ id, savedAt }`, in the RxDB collection `memory_bank` ([`memory-bank.ts`](../../packages/db/lib/memory-bank.ts)). Removing a phrase leaves RxDB's deleted document, which tells a removal from a document that is missing.

- **A new collection leaves the old data alone.** Dexie storage keeps each collection in an IndexedDB database of its own, so adding one runs no migration on a Learner's settings or Pass. `memory-bank.browser.test.ts` proves it in real IndexedDB, from a copy of the schemas that shipped before.
- **The Memory Bank may fail alone.** On a phone without room for the new collection, settings and the Pass still open and saving reports an error, because a full disk must not lock out a **Learner** who paid.
- **`savedAt` only moves forward.** A save counts as at least 1 ms later than the newest save and tap that its tab knows of, so the last saved phrase stands first, even after an undo or when the device's clock went back. Only a save before the database is open can stand below older ones, when the clock went back since the last visit.
- **Ids are never rewritten.** A document keeps the id of the **Phrase Card** that was saved. `currentPhraseId` in `@streetthai/content` maps a retired id to its replacement at the moment of reading, so a wrong row in [`retired-phrases.ts`](../../packages/content/lib/data/retired-phrases.ts) can be corrected without touching what the Learner saved. The app hides an id it does not know and never deletes it.
- **A tap on Save is noted before the database is open.** The database loads after the page, on a slow line for seconds, and a phrase that the app shows as saved must outlive a close or a crash in that time. The tap writes a note to `localStorage` at once, one per phrase, with what the **Learner** last wanted ([`saved-notes.ts`](../../apps/web/src/features/saved/saved-notes.ts)). The database takes it over, and only then the note goes. The next start shows and carries out what is left. When the browser refuses a note, it lasts until the tab closes. When a new release has replaced the code of the database, or the signal is gone, the database never opens in that visit. The notes stay, the phrases show as saved, and the next start stores them.
- **Notes are safe to repeat, and one tab at a time carries them out.** A note holds the time of the save, so doing it twice changes nothing, and a Web Lock keeps a late write of one tab from undoing a tap in another. `bun run verify:sync` checks the order of these steps, in [`SavedNotes.tla`](../../specs/tla/SavedNotes.tla) and on the real code.
- **"Saved on this device" waits for the database.** A browser may write `localStorage` to the disk a moment later, so the words appear only once the Memory Bank holds the phrase.
- **One refused write never blocks the next.** RxDB's cached queries and `incrementalUpsert` keep a rejected promise until the app reloads. Settings, the Pass and the Memory Bank therefore read and write through [`documents.ts`](../../packages/db/lib/documents.ts) or the storage itself, in a queue per collection. Only a collection that IndexedDB refused to open stays closed until the app reloads.
- **Clearing browser data loses the phrases.** Until the exchange is switched on there is no second copy, and a browser may also evict the data of a site that is rarely opened. The Saved screen says that saves live on this device only.
- **`savedAt` orders the phrases, and nothing else.** One save under a clock that runs ahead moves every later save after it, so no rule of the exchange compares times to decide what is saved.

## Consequences

- **The handoff needs a confirmation code before launch.** Anyone can open the sign-in page with a handoff ID they made, so a phishing link could hand a victim's session to the attacker's app. Show the same short code in the app and in the Safari tab, and complete the handoff only after the learner confirms they match.
- **The handoff is not yet tested on a device.** The spike tested it between two clients with no shared storage, not from iOS Safari to a home-screen app.
- **The other device shows news once it is opened with a signal.** There is no permanent connection, so no sync state lives in the memory of a server, and a second replica needs nothing more.
- **Deleting an account deletes its synced progress**, through a foreign key to the user. It cannot reach data on the devices.
- **A new kind of progress needs a rule here first.** One that is neither a mark that becomes true nor a choice, such as a review log, needs its own model in `verify:sync-models`.
