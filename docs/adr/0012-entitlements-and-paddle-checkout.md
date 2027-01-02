# Paddle is the truth about who has paid, and our database keeps its newest word

`packages/entitlements` owns the **Entitlement** rules and the Drizzle Postgres schema. StreetThai sells one thing, the **Thailand Pass**: 7 free days with a card, then $9.99 a month until the **Learner** cancels. Signed Paddle webhooks at `POST /api/v1/webhooks/paddle` write to Neon Postgres. Our server also reads Paddle itself, so a lost message repairs itself. The PWA reads the checkout config at runtime, polls `GET /api/v1/learner/entitlement` after a checkout, and keeps an **Offline Allowance** behind a clock that never runs backwards.

```mermaid
flowchart LR
  UI["Paywall + Sign-In sheet (apps/web)"] -->|"GET /api/v1/checkout/config"| CFG["Runtime Paddle config (packages/api)"]
  UI -->|"tick, shown free days, time zone"| CO["POST /api/v1/learner/pass/checkout"]
  CO -->|"transaction id"| PDL["Our popup with Paddle's inline form"]
  PDL -->|"checkout.completed (poll ~15s)"| ME["GET /api/v1/learner/entitlement"]
  PDL -->|"Signed HMAC webhook"| WH["POST /api/v1/webhooks/paddle (parse: none)"]
  WH -->|"1 DB txn: event_id + transaction_id dedupe"| ENT["packages/entitlements -> Neon Postgres"]
  ME --> ENT
  ME -->|"snapshot + checkedAt"| RX["RxDB entitlement cache + highWaterAt (packages/db)"]
```

## A 90-day Pass from before runs to its end

The 90-day Pass is no longer sold. One that somebody has stays open to its end and does not renew. `packages/entitlements/lib/state-machine.ts` keeps its rules, because a late message or a refund can still arrive: a payment adds 90 days up to 365, and a refund takes 90 days away, but never more than are left. When its owner starts a monthly **Thailand Pass** before that end, the days left are the free days.

## 7 free days, then $9.99 a month until somebody cancels

Each message about a subscription carries its whole state, so we store the newest one and count nothing ourselves. `paddle_status`, `cancel_asked_at`, `reminded_at` and `time_zone` on `learner_entitlements` hold what the 90-day Pass did not need. Everything about "newer" uses Paddle's own `updated_at`.

| Paddle says | The app |
| :-- | :-- |
| `trialing` | open until the stated hour, without an **Offline Allowance** |
| `active` | open until the end of the paid month |
| cancel planned | open until that same end, then locked |
| `past_due` | locked, until Paddle has the money |
| `canceled`, `paused` | locked at the end that was paid for |

- **Our server makes the price for each checkout.** The amount, the currency and the month are one constant, `MONTHLY_PASS_PRICE`. Only the free days differ: 7 for an account that never had a Pass, the days left of a 90-day Pass that runs, and none otherwise. A page only says which number it showed, and a wrong one is refused. A row that has seen any payment message means no free days, also after a refund.
- **"Active" does not prove a payment.** On a payment day Paddle first says `active` with the new month, and two or three seconds later `past_due` when the card is refused. It moves the period on all the same. So a refused month ends where it began, and each look reads the state again.
- **The Pass stays open one hour longer while a payment is on its way,** because Paddle takes it a minute or two after its hour. That holds only while no refusal is known and nobody cancelled. The pages name the true hour. After that hour the server asks Paddle before it answers that somebody is locked out.
- **A cancel is written down first, and Paddle is asked after that.** A payment taken after the wish goes back. In the last 30 minutes before a payment Paddle refuses every change; the cancel counts all the same, and that payment goes back. When Paddle refuses for any other reason, such as a missing permission, the wish is taken out again, the **Learner** hears that nothing was changed, and we get an email.
- **"Turn it on again" asks Paddle first.** Only after its yes the wish is taken out of the row.
- **A look compares our rows with Paddle's list every hour,** and five minutes after each payment hour. It does one step at a time and looks again after each: first our row, then the money, then the end. A crash between two steps therefore leaves nothing half done, and Paddle refuses a second refund of the same payment.
- **One subscription for each account.** Of two checkouts in two tabs the first counts. The second is ended, and what it took goes back.
- **Only one place ends subscriptions.** The look runs where Railway's own `RAILWAY_ENVIRONMENT_NAME` is `staging` or `production`, and touches only checkouts that were made there. A preview shares the database of staging and neither sells nor looks. A Postgres advisory lock keeps two servers of one place from looking at the same time.
- **Three emails:** at the start, two days before the first payment, and after a cancel. Paddle sends the receipts. It also tries a refused card again, up to seven times within 30 days, and then ends the subscription. It ends it one day before the next payment if that is sooner, so two payments never meet (from its documentation).
- **Settings names every state in words.** [`passState`](../../apps/web/src/billing/pass-state.ts) turns the cached **Entitlement** into one of eight states, and the page of the Pass says for each what is taken next, when, and what a cancel means. A device that could not ask since the last payment was due says "Connect to the internet" and never that the Pass ended.
- **Cancel is one tap, without a question in between.** "Turn it on again" stands on the same page until the end.
- **Another card** goes to Paddle's own transaction for a change of card. After a refused payment that transaction takes the open month.
- **Live payments stay off** in `apps/web/src/server/api.ts` until Paddle and a lawyer have answered.

`specs/tla/PassMonthly.tla` models late, repeated and lost messages, crashes, two tabs, the 30 minutes, the unpaid "active" and a second place. `bun run verify:entitlements` takes out each of its rules, and the model must then fail. `packages/api/tests/monthly-pass.entitlements.verify.test.ts` plays 5,000 random stories against the real rules with a pretend Paddle that does what the sandbox showed.

### Deleting an account by hand

The row in `learner_entitlements` is the only proof that a subscription belonged to an account that is gone. A subscription without a row is not ended, because it could belong to another database, and Paddle would go on taking money. So the order matters:

1. Delete the account (the row in `user`). Leave `learner_entitlements` and `paddle_webhook_events` alone.
2. Wait for the next look, at most an hour. It ends the subscription at Paddle and gives back a payment that was taken after the deletion.
3. See in Paddle that the subscription is `canceled`. Only then delete the rows of this account in `learner_entitlements` and `paddle_webhook_events`.

A subscription without a row raises an alarm with its name. More than three deleted accounts with a running Pass at once also raise one, and nothing is ended for them, because that looks like the wrong database.

## The Thailand Pass unlocks the Topics labelled `pass`, and everything else stays free

Every **Topic** carries one access label, `free` or `pass`, so a **Learner** can tell what is free by its name. The loader stamps the label on each **Phrase Card** of the **Topic**, and one shared function combines it with the **Learner**'s **Entitlement** to decide whether the phrase is open. The owner sets the label in the library map, and a phrase becomes free or paid only by moving to another **Topic**. A free phrase includes its **Reply Variants**; dishes and the price drill have no **Topic** because they are always free.

**The page of a dish says its Order Changes for free, also those of a paid Topic.** Somebody who orders a dish needs "A bit less spicy, please." right there, so the line, its **Audio Clip** and its Thai for the vendor are open on that page. The **Phrase Card**, its **Reply Variants** and the **Topic** still need the **Thailand Pass**. Only the changes in `packages/content/lib/data/dish-tastes.ts` are open this way. The pipeline copies them into `src/content/order-lines.json`, so the page never loads the pack of a paid **Topic**.

**The Word Set "Thai dishes" is free, though its Topic is not.** Ten of its eleven dishes are free in Food, so the **Thailand Pass** would sell what is free. The set stays in "Street food and drinks" and ends on "One pad thai, please.", which still needs the Pass: that row has a lock and leads to the Paywall. The label stands in the library map with the owner's words, and one more such set needs the owner.

**A free Word Set says its Verb Uses for free, also those of a paid Topic.** Under "buy" in "Go, eat, sleep, buy" everybody hears "Where do I buy a ticket?", because no free phrase says that verb. Only the line and its **Audio Clip** are open there; the **Phrase Card**, its tip and its **Reply Variants** still need the **Thailand Pass**. The lines are the ones in `packages/content/lib/data/verb-uses.ts`, and a test names the eleven of a paid **Topic**. One more needs the owner. The note "mâi or mái?" on the free page "Question words" follows the same rule: everybody hears "Would you like a bag?", which the owner allowed, and its phrase in "Shopping" still needs the Pass. The pipeline copies them into `src/content/verb-lines.json`.

**The landing page says one phrase of every Topic for free, also of a paid one.** A name does not tell what a **Topic** teaches, and one real phrase does. Only the phrase, its **Word Meanings** and its **Audio Clip** are open there. The **Phrase Card**, its **Reply Variants** and the other phrases still need the **Thailand Pass**. The phrases are the ones in `packages/content/lib/data/topic-samples.ts`, and none is about allergies. The pipeline copies them into `src/content/topic-lines.json`, so the page never loads the pack of a paid **Topic**.

**The file of the talks holds lines of paid Topics too.** `loadTalkLines` takes them from `src/content/talk-lines.json` ([ADR-0009](0009-ai-generated-content-and-preview-audio.md)) and says for each whether it is free, needs the **Thailand Pass**, is a **Core Word** or was recorded only for the talks, by the **Topic**, the **Word Set** or the pack that holds it.

**The Daily Talk says every line for free, also those of a paid Topic.** A story can't leave out what somebody says in it, so the talk never looks at the label: a line plays there when its **Audio Clip** can, and without a signal when the phone has it. This is so inside the talk only. The **Phrase Card**, its tip, its **Reply Variants**, its **Build-up** and every list outside the talk decide by the label as before, and the free phrases stay the same ones.

**A paid line that a talk has asked for plays and shows under "Your lines".** The Learner has said it in the talk already, so the new *Phrases* (under `/new`) plays it and shows its Thai in that list, in that part of a place and in the search. Its page with the tip, the **Reply Variants** and the **Build-up** still needs the **Thailand Pass**, and every other list keeps its lock. Only a talk opens a line this way, and not a phrase that somebody learned while they had the Pass. [`line-gate.ts`](../../apps/web/src/features/lines/line-gate.ts) decides both, and one constant there would open the page too, which needs the owner.

**No build shows a wrong label or an incomplete offer.** The web build refuses phrases without a labelled **Topic**, an id used twice, and any label that differs from the list of free **Topics**, "Greetings and small talk", "Introducing yourself" and "First days". A live build also refuses to start when:

- a free **Topic** is missing or has no phrase to show;
- any pack with a phrase, price or dish is not whole, failed its automated checks or has no passed native spot-check, unless it is on the short list of packs that wait, `packages/content/lib/data/not-yet-live.ts`. A free **Topic** cannot wait. A paid one that was live must not, because buyers would lose it; no code knows what was live, so the owner checks that when merging a change to the list;
- nothing is left that the **Thailand Pass** opens.

The Paywall and the lock follow these rules:

- **Only what exists is sold.** The Paywall counts phrases, **Reply Variants**, **Word Sets** and **Build-ups** from the loaded content and lists nothing planned, because a **Learner** would treat a "coming soon" line as a promise.
- **Every payment stands before what the Learner gets.** The Paywall names what is paid today, the day and hour of the first payment, the reminder and the way to cancel, above the list of phrases. An account that had a Pass before reads that $9.99 is taken today.
- **Nobody with a Thailand Pass sees the offer.** The Paywall leads them to the page of their Pass, also after a refused payment.
- **The lock runs in the app only.** Phrase text ships in the bundle and clips have public URLs, so a technical person can bypass it. Gate 4 measures whether strangers pay, so server-side protection waits until after it.
- **A locked Topic can be read, and leads to the Paywall.** The Phrases list shows it after the free ones with a lock. Its page has its title, story, Scenes and meanings, with grey strokes and no audio or Sound Spelling, so a **Learner** sees what the **Thailand Pass** holds before paying. Its rows and its one button open the Paywall, and closing returns to the **Topic**. The direct link of a locked phrase, and its row in Saved, open the Paywall with that phrase on top; buying opens the phrase. No other screen prompts for payment.
- **Expiry returns the Learner to Free.** Phrases, **Word Sets** and **Build-ups** labelled `pass` lock again, free content is untouched, and the Phrases list shows the end date with the action "Get it again". After a refused payment it says so and leads to the page of the Pass. The API sends that date as `passEndedAt` and the phone caches it, because the effective **Entitlement** after expiry is Free with no expiry of its own. A full refund clears it. While the cached **Entitlement** loads, the list shows the last access this device knew (`apps/web/src/billing/last-access.ts`), and no locks when it knows none, so a paying **Learner** never sees them flash. That note never opens or plays anything.

## Offline Allowance extends paid access by seven days behind a monotonic clock floor

While offline, a paid **Thailand Pass** keeps its **Entitlement** up to `expiresAt + 7 days` (**Offline Allowance**), so an offline device is not locked out while a month is paid. Free days have none. `packages/db` persists the latest server snapshot (`status`, `expiresAt`, `checkedAt`) alongside a monotonic `highWaterAt` (`max(storedHighWaterAt, checkedAt, deviceNow)`), and offline checks evaluate against `max(deviceNow, highWaterAt)` so rolling the phone clock backward cannot extend access or revive an expired pass. Reconnecting replaces local state immediately with server truth from `GET /api/v1/learner/entitlement`.

## Webhook ingestion is strictly idempotent, and older messages never win

`POST /api/v1/webhooks/paddle` mounts with `{ parse: "none" }` in `packages/api` (matching `/auth/*` in [ADR-0005](0005-elysia-api-layer.md)) so HMAC verification reads the exact raw body before Zod parsing. Every accepted delivery runs inside one Postgres transaction that records `event_id` (unique key) and deduplicates **Thailand Pass** grants by `transaction_id`, ignoring events older than the stored `occurred_at` watermark so retries or out-of-order deliveries never double-stack `+90d` or regress state. Invalid HMAC signatures return `401`, transient database errors return `500` so Paddle retries, and valid signatures with an unknown `custom_data.learnerId` or irrelevant event type record the `event_id`, emit a wide-event anomaly, and return `200` to stop retry storms.

After `checkout.completed`, the client shows *"Starting your free days..."* while polling `GET /api/v1/learner/entitlement` for about 15 seconds. If the webhook is still in flight, a popup says *"This takes a little longer"* and leads to Settings.

## One payment at a time on a device

Before the app opens Paddle, it asks the server for the Pass. That check misses a payment whose webhook is late, so two more things on the device stand in front of it:

- **A payment is open in some tab.** The Paywall holds a Web Lock (`apps/web/src/lib/payment-hold.ts`) from the press of the button until the payment is over. While any tab holds it, *Sign out* changes nothing and says "A payment is open in another tab.", and another tab does not open a second checkout. The browser gives the lock back when the tab is closed, loads anew or crashes, so it cannot stay for ever.
- **A payment may have gone through.** A note for each account (`apps/web/src/billing/payment-note.ts`) is written when a payment starts and when Paddle says that it is paid. It goes when the server knows of the payment, when Paddle says that it failed, or when the **Learner** chose another method. It belongs to the device and not to the **Learner**'s area, which can be deleted after a sign-out. While it stands, the button waits for the webhook instead of opening Paddle. A paid one keeps saying "This takes a little longer", for at most three days, because Paddle repeats a webhook for about two. One that was only started leads to one check, then to "We could not see yet whether it worked", and then a new try is open.

The note is unknown to another device or browser. There the server is the last guard: it makes no second checkout for a running Pass, and of two that were open at once it ends the second and gives its money back.

## The payment form is Paddle's, inside our popup

The Paywall opens a popup of our own, a sheet on a phone and a dialog on a desktop, and Paddle.js puts its one-page form inside it (`displayMode: "inline"`). Paddle's own overlay ignores the colours and corners saved in the Paddle account, so it cannot look like StreetThai. Card details stay in Paddle's frame, and its "Sold by Paddle" line is always shown whole. The frame has a light and a dark style, chosen when it opens, so the popup keeps the theme it opened with.

- **The popup shows what Paddle charges.** The total, the tax and the price before tax come from Paddle's events. The first step of the popup, before the card, says what is paid today and from when $9.99 is taken, and holds the EU tick.
- **Close always works.** Escape and a swipe wait while a payment runs in the form; a PayPal payment runs in its own window, so they do not wait for it, and a press beside the popup does nothing.
- **Closing while a payment may still go through asks the server.** Paddle sends no event when a **Learner** closes PayPal's window or cancels the bank's check. The popup therefore treats every started payment as open until Paddle says that it failed, or the **Learner** chooses another method.
- **A form that does not load in 15 seconds closes the popup** with an error, and later events are ignored.

These settings live in the Paddle account, not in the code, so sandbox and live each need them: the default payment link, the saved checkout styles, and the product name "StreetThai". The price is not among them: our server makes it for each checkout, with the tax included (`tax_mode: internal`), so nobody pays more than the $9.99 on the Paywall.

Paddle reports a declined card as `checkout.payment.failed`, and its form says so and stays open. Only then does the Paywall, after the popup closes, say "nothing was taken". A `checkout.error` before the form has loaded only says that checkout did not open, because nobody could pay yet. After that it says nothing about the money, so the Paywall first polls the server for a pass and, when none arrives, asks the **Learner** to look at Settings again before trying once more.

## Runtime checkout config, sign-in handoff, and EU consent stay server-anchored

`GET /api/v1/checkout/config` serves the public Paddle environment (`sandbox` or `production`) and the client token, both validated at boot by `packages/env`, so one Railway image ([ADR-0007](0007-railway-neon-platform.md)) runs against sandbox on staging and live in production without `VITE_*` build-time duplication. An unauthenticated **Learner** tapping Buy opens a minimal email-code Sign-In sheet wired to the existing Better Auth `/api/v1/auth/*` routes ([ADR-0008](0008-better-auth-and-rxdb-sync.md)) and resumes once a `learnerId` exists. Signing in can show that the account had its free days, so the offer is then read again before anything opens. The popup requires the unchecked EU Art. 16(m) waiver checkbox before our server makes a checkout. The server writes `art16mConsentedAt` by its own clock, with `legalTextDate`, into `custom_data`, and persists both on webhook commit; Settings exposes the `paddle.net` and support-email refund/withdrawal link from `apps/web/src/legal/refund.ts`.

## TLA+ and CI verification gate entitlement code

`specs/tla/PassMonthly.tla` models the monthly Pass, and `specs/tla/Entitlements.tla` the 90-day Pass from before: purchase, activation, `+90d` stacking up to 365 days, refund subtraction, expiry, **Offline Allowance**, and untrusted device-clock steps; `bun run verify:entitlements` runs TLC (JDK 17+ against a pinned `tla2tools.jar`) alongside `packages/entitlements/tests/entitlements.verify.test.ts` in the Vitest `verify` project, enforced on entitlement-path PRs by `.github/workflows/verify.yml`. `apps/web/drizzle.config.ts` expands from a single schema string to an array covering both `packages/api/auth-schema.ts` and `packages/entitlements/schema.ts` so the existing boot migrator applies entitlement migrations automatically.

## Consequences

- **No RevenueCat in Phase 1:** Neon Postgres alone holds **Entitlement** truth for the PWA; RevenueCat REST sync waits for the Phase 2 NitroUI mobile app.
- **Legal pages promise only what works:** Terms, Refund and Privacy drop Google sign-in, in-app account deletion and the 24-month deletion email. Deletion is by email request, and a lawyer confirms that wording before live payments.
- **No offline claim:** Learn drops "Works offline" and the Paywall drops "offline practice", because the phone keeps only the **Audio Clips** it has loaded before ([ADR-0009](0009-ai-generated-content-and-preview-audio.md)). **Offline Allowance** still applies but is not advertised.
- **Deferred lifecycle controls:** Deleting an account inside the app and any dedicated EU C-234/25 withdrawal flow wait until after Gate 4.
