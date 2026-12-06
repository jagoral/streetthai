# TOM-55 hi-fi Settings and plan management at 390

Settings is the cog tab root plus every screen it pushes: Account, Manage plan with Cancel, the Leaving pause, Reminders while paused, Offline storage, Polite word, Voice and Licences. Every row is the TOM-64 setting row, every confirm is one neutral TOM-40 dialog, and billing changes go through Paddle on the server. The frames live in the Paper file "Street Thai" on page "Settings". The panel reached an average of 8.78 in round 2, and a polish pass followed before approval.

## The Settings page holds one band with twenty-two screens

**Band · TOM-55 · Settings** sits under the page header. Screens run in one row in group order, and insets and annotations sit directly under the screen they explain.

- **Root:** `Settings · root` (Pro Monthly), `Settings · root · Free`, `Settings · root · Pass`, `Settings · root · unsynced`
- **Account and sign out:** `Settings · Account`, `Settings · Sign out confirm`, `Settings · Sign out confirm · unsynced`
- **Plan:** `Settings · Manage plan · Monthly`, `Settings · Manage plan · Monthly · cancelled`, `Settings · Cancel confirm`, `Settings · Manage plan · Pass`
- **Learning:** `Settings · Polite word`, `Settings · Voice`
- **Pause:** `Settings · Leaving pause · set`, `Settings · Leaving pause · set · Pass`, `Settings · Leaving pause · active`, `Settings · Returning in 2 weeks`, `Settings · Returning in 2 weeks · refresher active`, `Settings · Reminders while paused`
- **Storage and about:** `Settings · Offline storage`, `Settings · Offline storage · removed`, `Settings · Licences`
- **Insets:** `Settings · Account · Delete row · dark`, `Settings · Sign out confirm · checking`, `Settings · Cancel confirm · pending`, `Settings · Cancel confirm · offline`, `Settings · Cancel confirm · timeout`
- **Annotations:** `Settings · root · annotations`, `Settings · Account · annotations`, `Settings · Manage plan · annotations`, `Settings · Polite word and Voice · annotations`, `Settings · Offline storage · annotations`, `Settings · states` (the DoD-7 table) and `Settings · notes`

Every screen is a clone where a source exists:

| Part | Source (cloned) |
| --- | --- |
| Root shell, account row, Reminders block | `Settings · Reminders block` ([TOM-54](TOM-54.md), page First run) |
| Plan cards | `Settings · Plan · Pro 140 of 150` and `Settings · Plan · pass active` ([TOM-44](TOM-44.md)) |
| Free lock on Pause | TOM-44 lock pattern; the locked screen stays `Settings · Leaving pause locked` |
| Dialogs, toasts, top bar with back | [TOM-40](TOM-40.md) patterns |
| Polite word cards | `First run · polite word · selected` ([TOM-48](TOM-48.md)) |
| Download, re-download and storage full rows | [TOM-41](TOM-41.md) Pack states |

The dashed "later" placeholders on the First run and Account & Checkout pages now read "See page Settings (TOM-55)".

## Groups are white cards and every action row carries one glyph

The root shows groups in AC order: Account, Plan, Learning, Reminders, Offline storage, About & legal, then Sign out alone in the last card and the version as plain text. Groups are `--card` cards on cream with 16 gutters and `--radius-2xl`, with no border or shadow, and the h2 label sits outside the card.

- **Setting row:** the glyph, gap and inset come from the bare row glyph slot in [TOM-64](TOM-64.md). Settings adds a title at 16 medium, a subline at 14 muted, a trailing chevron in a 24 slot and a minimum height of 56.
- **Hairline:** on the text lane only, `calc(100% - var(--space-13) - var(--space-1))`, never after the last row and never edge to edge.
- **Exceptions:** choice rows (pause presets, voices) keep a 16 check lane instead of a glyph; plan headers and the Licences fact rows are text only and use the 24 hairline.
- **Titles:** root and pushed screens share the 23 `--text-ui-lg` medium inline H1. A pushed screen is marked by the TOM-40 top bar "Settings" back link and by having no tab bar. Each push is one history entry; dialogs add none.

## Selected choices use the shared soft selection inside one card

Pause presets and voices sit in one card and use the [TOM-52](TOM-52.md) soft selection on the card surface. Unselected rows keep the empty check slot so labels share one lane. Paper renders it as `backgroundColor` plus a `linear-gradient` of the `color-mix`, because a bare `color-mix` background is dropped. A change applies at once and shows the TOM-40 toast with Undo.

## The Learning group shows the free pack, polite word, voice and food profile

- **Your free pack:** a read-only text row, "Your free pack · Gym" with the subline "Chosen at the start. It stays yours.", with no chevron and no action, because the free pack never changes (owner answer Q6 in TOM-37).
- **Food profile:** a link row that opens the J2.2 food profile (page Journeys) in edit mode.
- **Polite word and Voice:** pushed screens, `Settings · Polite word` and `Settings · Voice`, both using the soft selection above.

## One glyph means one thing

Each meaning has its own library glyph, so a returning learner can scan by shape:

| Meaning | Glyph |
| --- | --- |
| Refunds | receipt |
| Terms, licences | document |
| Keep Pro | check |
| Refresher | headphones |
| Dates, Change date, the "Back on" badge | calendar |
| Phrases you can add | cards |
| Payment method, receipts, Withdraw from contract | payment card |
| Delete Account & Data | trash |
| Sign out | sign out |

sign out, trash, payment card, receipt and document are new and marked "added by TOM-55", so they are added to the [TOM-64](TOM-64.md) library (see its glyph table). Icons never use destructive colours, so the trash glyph and the Delete label are `--foreground` (`--dark-foreground` in dark).

## The plan card header is restyled on top of TOM-44

The Settings root plan card keeps the TOM-44 rows and copy but changes the header hierarchy: the plan name is a small muted label and the status line is the large line ("Pro renews on 6 Jan", or "62 days left - until 6 Feb" with "Your pass does not renew."). The layers are named "Plan card (TOM-44, header restyled by TOM-55)", and TOM-44 records the change.

[TOM-56](TOM-56.md) adds a "Pro ended" state to this card, shown when a delete cancelled the plan but did not finish: no Cancel or Keep Pro rows, and Settings · Account shows "Deleting didn't finish" with Finish deleting.

## Cancel is one neutral confirm, and the server decides the result

Manage plan shows status, Billing (Paddle portal and Refunds) and Cancel Pro. Cancel Pro opens one TOM-40 dialog that states the end date, with two neutral `--secondary` buttons at equal width: Cancel Pro and Keep Pro. There is no red, no survey and no offer. The server calls Paddle and writes the entitlement from its answer, so the screen shows cancelled only after the server confirms.

```mermaid
stateDiagram-v2
  [*] --> Confirm: tap Cancel Pro
  Confirm --> Offline: navigator.onLine false
  Confirm --> Pending: tap Cancel Pro (online)
  Pending --> Cancelled: server confirms
  Pending --> Refetch: fails or 8 s timeout
  Refetch --> Cancelled: plan reads cancelled
  Refetch --> Timeout: plan still active, or refetch failed
  Timeout --> Pending: Try again (same request key)
  Offline --> Confirm: Try again
```

- **Pending:** a polite live region outside the dialog says "Cancelling..." once. Cancel Pro is `aria-disabled`, Keep Pro is inert, `aria-busy` sits on the button group only, and the back gesture, Escape and scrim do nothing.
- **Offline, one rule:** only when `navigator.onLine` is false before sending does the dialog say "Cancelling needs a connection. Nothing changed.", because nothing was sent. Try again and Close.
- **Timeout:** anything that fails after sending refetches the plan first. If it still reads active: "We couldn't confirm that. Close this to see your plan as it is now." If the refetch fails too: "We couldn't check your plan. Try again in a moment." Try again reuses the same request key, so it can never cancel twice.
- **Cancelled:** `Settings · Manage plan · Monthly · cancelled` uses the TOM-44 copy with this plan's date, "Pro until 6 Jan" and "It won't renew." Keep Pro becomes a one-tap row with the check glyph and no chevron; it turns renewal back on in place and announces "Pro renews on 6 Jan".

## The pass can always be extended, and Annual is Monthly plus one line

- **Pass:** `Settings · Manage plan · Pass` shows the TOM-44 days-left status ("62 days left - until 6 Feb", "Your pass does not renew.") and an "Extend by 90 days" row that is visible on every day of the pass, not only near the end. It opens the TOM-43 extend sheet, and the result is the [TOM-44](TOM-44.md) frame `Pass · extension confirmed` on page Account & Checkout, so this screen only ever shows one end date.
- **Annual:** it has no frame of its own. It is `Settings · Manage plan · Monthly` with "Pro · Annual", the renewal date with its year, and the added subline "We'll email you 7 days before it renews.", drawn as an annotation in `Settings · Manage plan · annotations`.

## The Paddle portal opens inside the tap

Payment method and receipts (Receipts and invoices for the pass) open Paddle's portal. The portal link is fetched when Manage plan opens and again on every `visibilitychange` back to visible, so the tap opens a fresh link synchronously; an iOS home-screen PWA blocks a window opened after an `await`. The same event refetches the plan, so a change made in the portal shows on return. Offline the row is disabled and its subline reads "Needs a connection". Refunds and Withdraw link to the [TOM-47](TOM-47.md) Refund page, and the app never computes eligibility.

## The Leaving pause holds reviews, never billing

The pause is Pro only and holds reviews only; Monthly still renews and a pass keeps its end date. The return date is a plain date, and the pause ends at 4 am in the phone's current time zone.

- **Set:** presets In 2 weeks, In a month and Pick a date (native date input), nothing preselected. The "What happens" line updates with the date.
- **Pass warning:** `Settings · Leaving pause · set · Pass` adds a full-weight line "Your pass ends 6 Feb, before you're back." with Extend by 90 days.
- **Refresher:** it runs on the five days before return, 26 Feb to 2 Mar for a 3 Mar return, and push and email resume on its first day. Within the last two weeks the learner can start it early (`Settings · Returning in 2 weeks`), and day 1 of 5 is drawn in `· refresher active`. On return every due date moves by the pause length.
- **Reminders:** while paused the TOM-54 block reads "Reminders stop now and come back on 26 Feb, when your refresher starts. Your calendar event can't pause."
- **Resume now:** acts with no confirm and announces "Pause ended" (TOM-44).
- **Free:** the root Pause row keeps its title, reads "Included with Pro" and shows the 16 lock; it opens `Settings · Leaving pause locked`.

## Storage reads the manifest and says what the browser can do

Sizes and the total come from our manifest on each download record, never `storage.estimate()`. Remove has no confirm, because the pack can be downloaded again, and focus stays on the row's new Download again. `navigator.storage.persist()` runs on the first download tap and its result is never shown. The footnote is honest about eviction: low space can clear everything the app keeps on the phone, and a Safari tab clears it after 7 days without a visit; progress already saved to the account stays.

## Sign out checks first and warns only when progress would be lost

The dialog opens at once with "Checking your progress..." (`· checking`) while pending changes are pushed, then resolves in place. The plain variant says progress stays in the account and the phone keeps pack audio; sign out clears the local reviews, saved phrases and plan. The unsynced variant leads with "Some progress is only on this phone. Signing out now loses it." and makes Stay signed in the filled button. Offline it resolves straight to unsynced. The unsynced sync line under the account row is conditional and drawn once, in `Settings · root · unsynced`.

## Account puts Withdraw and Delete one level down under Your rights

`Settings · Account` shows the email and sign-in method, then a "Your rights" card: Withdraw from contract links to the TOM-47 Refund page section, and Delete Account & Data is the entry to the TOM-56 delete flow. Neither sits next to Sign out on the root. Seriousness comes from that placement and the TOM-56 flow, not from red.

## Accessibility rules are shared by every Settings screen

- **Structure:** H1, then an h2 and `ul role=list` per group. Pushed screens are links named title then value ("Voice, Female voice"); dialog openers are buttons with `aria-haspopup=dialog`. Glyphs and chevrons are `aria-hidden`.
- **Live regions:** pending and error lines speak through one polite region outside the dialog, announced once.
- **Focus:** dialogs open on the button that changes nothing (Keep Pro, Stay signed in). Back returns focus to the row that opened the screen, and a change announces the new value.
- **200%:** values move under the title and wrap, never truncate; trailing Play and Remove drop under the text; chevrons keep their 24 slot.
- **Contrast:** no red text anywhere in Settings; the dark Delete row is drawn in `Settings · Account · Delete row · dark`.

## Copy gap 29 holds the Settings strings

Copy "Gaps for the owner" 29 lists every new English line and asks:

- (b) which voices ship at launch; the Voice row hides while one preview voice ships
- (c) the longest pause allowed and the refresher size
- (d) pack audio sizes, placeholders until the manifest exists
- (e) the real audio credits for Licences
- (f) whether stacked pass extensions have a cap
- (g) the "Withdraw from contract" label and whether a link to the Refund page is enough
- (h) "About & legal" with the ampersand
- (i) the Paddle portal label, and whether pass buyers get the portal
- (j) Cancel uses the Monthly renewal date; TOM-44's example uses 6 Feb

## Each group borrows from Mobbin references, and the design skills shaped it

Links are in `Settings · notes`.

- **Root:** Speak (white cards, value in the subline), Monzo (account card, Log out alone, version footer), Liven (glyph lane, labels outside cards). Rejected: tinted icon tiles, outlined cards.
- **Plan:** Blackbird (status rows, renewal note), Prime Video (one confirm stating the end date). Rejected: a red Cancel pill, guilt headlines, reason surveys.
- **Pause:** Atoms Snooze (tinted selected row with a check), Dave (Paused pill, resume date, one Resume). Rejected: hollow radios, "days left are frozen".
- **Storage:** WhatsApp (large used figure, sized rows), Spotify (trailing Remove pill). Rejected: a red clear bar.
- **Voice:** Vocabulary and Replika (Play in every row, selected state named). Rejected: hollow radios and heavy outlines.
- **Sign out and delete:** Instacart (short confirm, two pills), Thumbtack (delete one level down). Rejected: delete next to Log out, "will miss you".

Skills applied:

- `apple-design`: confirm only what can't be undone; Remove and Resume act at once.
- `emil-design-eng`: Settings rows never animate; dialogs scale from 0.96 over 200 ms and exit faster.
- `mobile-native`: whole-row 56+ targets, 44 Remove and Play, native date input at 16px, `env(safe-area-inset-bottom)` under toasts.
- `break-ui` thinking: a 66-character email wraps, five saved packs make five rows, 200% text reflows.
- `mobbin:search`: one screen type per query.

## Two panel rounds took the design from 7.76 to 8.78

| Reviewer | r1 | r2 |
| --- | --- | --- |
| owner | 7.6 | 8.8 |
| ux | 8.2 | 9.0 |
| visual | 7.8 | 9.0 |
| a11y | 7.8 | 8.8 |
| adversary | 7.4 | 8.3 |
| average | 7.76 | 8.78 |

A polish pass followed round 2. It gave each meaning its own glyph, moved the unsynced warning to its own frame, restored the TOM-44 copy on the plan card and the cancelled state, set one offline rule for Cancel, moved live regions outside the dialogs, fixed the refresher dates to 26 Feb to 2 Mar, and separated two overlapping insets.

## Follow-ups go to the owner and device testing

- **Copy gap 29:** the owner questions (b) to (j) above.
- **Device:** the portal opening inside the tap in an installed iOS PWA, and the 4 am pause end across a time zone change.
