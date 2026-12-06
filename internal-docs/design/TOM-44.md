# TOM-44 hi-fi access states: locks, limits, trial and pass at 390pt

Access is drawn with one quiet lock, one limit sheet and one plan-status card, and every access state derives from a single stored entitlement: the pass end time, the trial end, or the subscription period. The frames live in the Paper file "Street Thai" on the page "Account & Checkout", in six group artboards in its own band, separate from the [TOM-42](TOM-42.md) and [TOM-43](TOM-43.md) bands (the page header lists every band). The panel reached an average of 8.92 in round 2.

Since [TOM-64](TOM-64.md), locked pack rows carry the 40 pack tile and the locked pack meta line that TOM-64 specifies, and Home cards carry a status tile.

## The Account & Checkout page holds these TOM-44 frames

**Group · Lock and limits:** `Pattern · lock`, `Pattern · locked row`, `Pattern · limit reached`, `Limit reached · Pro at 0`, `Paywall - later: TOM-43`, `Lock and limits · notes`.

**Group · Locked surfaces:** `Phrases · unchosen Goal Packs locked`, `Pack · unchosen Goal Pack`, `Phrases · Pack 4 released, locked`, `Pack · items 16-30 locked`, `Prices · 16-30 locked`, `Street Mode · locked`, `Home · hands-free locked`, `Word-by-Word · Pitch Compare locked`, `Phrases · Quick-Copy locked`, `Capture · Weekly Capture locked`, `Settings · Leaving pause locked`, `Locked surfaces · notes`.

**Group · Decode counter:** `Add a phrase · Free · 3 of 10 left`, `Add a phrase · Free · 0 of 10`, `Add a phrase · back from Not now`, `Settings · Plan · Pro 140 of 150`, `Decode counter · notes`.

**Group · Pass:** `Settings · Plan · pass active`, `Home · Day-80 extend prompt`, `Pass · extension confirmed`, `Phrases · pass ended`, `Pack · paused (pass ended)`, `Settings · Plan · Offline Allowance`, `Home · Offline Allowance ended`, `Pass · notes`.

**Group · Trial and subscription:** `Settings · Plan · trial active`, `Home · trial ending`, `Settings · Plan · trial ended`, `Settings · Plan · cancelled`, `Trial and subscription · notes`.

**Group · Home cards:** `Home · pass expiring`, `Home · pass expired`, `Home · Leaving pause active`, `Home cards · notes`.

**Annotations (in the band's annotation row):** `Access · index` maps every acceptance criterion to its frames, and `Access · states` is the DoD-7 table for each screen.

The paywall is a labelled placeholder. Every lock, every "See Pro", and every locked item inside a paused pack opens it and passes the row title as the reason, so TOM-43 can say what the learner tapped.

## TOM-40 placeholders on Shell & Patterns now point at the TOM-44 lock

Four notes on "Shell & Patterns" were edited in place and marked "(updated by TOM-44)":

- `Phrases · states` points at `Pattern · lock` and `Pattern · locked row`, keeps the "30 phrases · 10 replies" meta with " · Included with Pro", and states that Coming soon rows are plain text, never locked.
- Both `Pack · states` notes say topics past phrase 15 and reply 5 carry the TOM-44 locked row in the 24 trailing slot.
- `Topic · states` says rows past phrase 15 or reply 5 in a straddling topic show the TOM-44 locked row, English title only, with no play button.

[TOM-40](TOM-40.md)'s note "a locked pack opens the limit-reached sheet" is superseded: a lock opens the paywall (TOM-37 Decisions Log, Access states).

## Learner names are Free, Pro and Free trial, and four doc contradictions are resolved

The learner sees three plan names: Free, Pro (Monthly, Annual or 90-Day Pass) and Free trial. These four contradictions between product chapters were resolved and logged in the TOM-37 Decisions Log:

- **Quick-Copy is Pro.** ch.02's tier table wins over the ch.07 §3 heading, because ch.02 is the only tier table.
- **Hold: A/B stays free.** Recording yourself and comparing stays free on any phrase the learner can open. Only the Word-by-Word Pitch Compare overlay is Pro, so the learning core from ch.07 §1C is never gated.
- **Weekly challenges are free, and the Weekly Capture ritual is Pro.**
- **The Custom Panic Bar is not drawn,** because ch.07 §1B says there is no Panic button.

The trial is also resolved: there is one 7-day free trial of Pro per account and the plan is chosen later. ch.02 lists the trial under both Monthly and Annual, and the Pass never offers one.

## The lock is a status, not a badge

The lock is a 16px outline glyph in `--muted-foreground` at stroke 2. It sits in the 24 trailing slot, centred on x 346, where open rows carry the chevron. The row keeps its height, lanes and readable title, and nothing fades, so a locked row reads as content first. The lock never animates, because it sits on a high-frequency surface.

`Pattern · locked row` defines four kinds:

1. **List row** (pack, topic, price set). Counts stay and " · Included with Pro" is appended.
2. **Item row, phrases 16 to 30.** English title only, an empty 44 play slot that keeps the text lane, no Thai and no Sound Spelling. The free 15 stay the only playable items.
3. **Feature row with an icon** (hands-free, Street Mode, Capture, pause). The meta line is just "Included with Pro".
4. **Paused row.** "Paused" plus a chevron and no lock. It appears only where the learner has progress or added cards, and it opens the pack.

Kinds 1 to 3 are one button that opens the paywall. While entitlement is still unknown (a new phone, first load), the trailing slot stays empty and a tap waits for the server, so a paying learner never sees a false lock or a paywall.

## Paused is what you earned, Locked is what you never had

When a pass or trial ends, any pack with progress shows "Paused" instead of a lock. Untouched Pro packs keep "Included with Pro" plus the lock. The learner sees what they own before any paywall.

`Pack · paused (pass ended)` shows how this works inside a pack:

- **Free topics stay open:** Restaurants and Cafes and drinks.
- **The paused topic expands in place:** Street stalls, "3 of 8 phrases solid · Paused".
- **Solid phrases still play.** Its 3 solid phrases still play with English and Sound Spelling, but they get no new reviews.
- **Unlearned phrases are kind-2 locked rows.** The 5 phrases never learned show English only with a lock and open the paywall.
- **One quiet text action:** the header has "Extend pass" (or "See Pro" after a trial), and the frame has no filled button.

The sample phrase names carry a visible "placeholder - not audited" label on the frame.

Paused meter segments never rely on colour alone. They use a `--card` fill with a 1.5px `--muted-foreground` outline on every meter, and the progressbar reads "18 phrases solid, 15 in Free, 3 paused". Phrases 16 to 30 that the learner never earned are not drawn.

## The limit sheet is about how many, and Not now keeps the typed English

A lock is about what the learner can open. The limit sheet is about how many phrases they can add, and it opens only when the learner taps Make card with nothing left. It uses the TOM-40 bottom sheet with the TOM-42 reason-line header:

- **Free:** "You've added 10 phrases of your own", one filled "See Pro" and a text "Not now".
- **Pro at 0:** no upsell, the reset date and one "OK".

"Not now" returns to `Add a phrase · back from Not now` with the English still in the input, so the learner loses nothing by declining. Only a finished card counts. A failed or offline-queued add does not, so the sheet never opens offline for a phrase that was never made.

## One counter pattern, worded as phrases you can add

The counter says "phrases you can add" because "Add a phrase" is the learner's word and ch.07 never shows "decode" to learners. Pack progress keeps "free phrases", so the two counts never share a word.

- **Footer:** shows only when 3 or fewer remain: "3 more phrases you can add" on Free, or "3 more this month - resets 8 Dec" on Pro.
- **Settings > Plan:** always shows "Phrases you can add" with "140 of 150 left this month - resets 8 Dec" on Pro, or "7 of 10 left" on Free.

The Free 10 are lifetime, include `/try` and never reset. Pro's 150 reset monthly from the plan start day, and Pro use never spends the Free 10. The line is plain text read after the input, not a live region.

## The pass is one stored end time and never auto-renews

The pass end is one stored instant: activation plus 90 x 24 h. Every surface derives from it and none keeps its own count. This is the AGENTS.md kill condition: the pass never auto-renews or miscomputes expiry.

- **Days left are calendar days in the phone's timezone, never hours.** The labels are "Ends today at 14:05", "Ends tomorrow at 08:00", or "N days left - until 6 Feb". There are no timers. Dates use a non-breaking space and tabular numbers, and they add the year when the end is 11 or more months away.
- **One example runs through every frame.** The pass started 8 Nov and ends 6 Feb, and the counter resets 8 Dec. The Day-80 card on 27 Jan says "Your pass ends in 10 days, on 6 Feb."
- **Extensions stack.** The new end is the current end plus 90 x 24 h, or now plus 90 x 24 h if the pass already ended. The sheet shows "12 days left + 90 days" above "Now ends 7 May - 102 days left", and it opens only after checkout returns the server's new end.
- **The date is never computed by hand.** It is derived from the new end time in the phone's timezone, because 90 x 24 h can shift the clock time across a DST change.
- **"Your pass does not renew."** repeats on the plan card and the extension sheet.

The Settings root plan card header was restyled by [TOM-55](TOM-55.md): the plan name is now a small muted label above the status line, which is the large line. The copy is unchanged.

[TOM-56](TOM-56.md) adds a "Pro ended" plan card state for a subscription cancelled by a delete that did not finish; it has no Cancel or Keep Pro rows and says "You won't be charged again."

## Offline Allowance starts from a missing entitlement check

The Offline Allowance trigger is "no successful entitlement check since the end time", because the app cannot know whether the phone was offline. Pro keeps working for up to 7 days past the end. Settings says "Your pass ended on 6 Feb. Pro stays on offline until 13 Feb.", and the counter row is hidden there.

After 13 Feb, Pro pauses like an ended pass, and Home Slot A says "Connect once to check for an extension." with "Check again". When the phone is online, the server's answer wins. The clock guard never trusts a device time earlier than the last server time, so winding the clock back cannot stretch the allowance. "Works offline" stays on that Home because the pack audio is cached.

## Trial, cancelled and Keep Pro state their result before the tap

- **Trial active:** Settings says "6 days left - until 12 Dec" with the same day rule as the pass. Home shows a card only on the last day.
- **Trial ended:** the learner goes back to Free with no screen in the way. Rows with progress read as paused, cards made during the trial stay in reviews, and the Free count is untouched ("7 of 10 left"). No copy says "no card", because that belongs to TOM-43 checkout.
- **Cancelled:** "Pro until 6 Feb. It won't renew." with a bold date and no red. One text action, "Keep Pro", shows its result under the row before the tap ("Renews on 6 Feb at your current price").
  - On success the status updates in place to "Pro renews on 6 Feb" inside a polite `role=status`, and focus moves to it.
  - On failure [TOM-41](TOM-41.md)'s inline error shows and focus stays on Keep Pro.

## Home shows one-off cards and keeps the number the learner earned

Account cards use the [TOM-39](TOM-39.md) Slot A anatomy:

- a neutral `--card` surface;
- one sentence;
- one underlined text action;
- a 44 dismiss X;
- no yellow, no red and no icon.

Only one card shows at a time. The order is TOM-41 downloads, then pass expired, pass expiring, trial ending and Leaving pause, then TOM-54. A dismissed card stays gone until its condition changes, and Home never shows a standing countdown.

After a pass ends, Home keeps "18 phrases solid" with "15 in Free · 3 paused" and never drops to "9 of 15". The card says "Pass ended. Your phrases stay in your reviews." because solid and captured cards really do stay in reviews.

Free Home carries no upsell. When nothing is due it promotes Practise prices, not hands-free. The hands-free row stays visible and locked, and Weekly Capture is locked only at the capture entry, with no capture card on Home.

## The pause card says reviews wait and has no X

The Leaving pause card reads "Reviews wait while you're away - back 3 Mar." with "Resume now". It has no dismiss X, so the way out is always on screen. The held Home body replaces Start review with "Reviews are on hold" and "Nothing comes due until 3 Mar. Resume now in the card above, or in Settings > Learning."

Resume now acts with no confirm, because the action is reversible. The card is replaced by a polite `role=status` "Pause ended" for 4 s, and focus moves to the pack link. A pause started on Pro stays on after the plan ends until the learner ends it. No copy anywhere promises that progress is "safe".

## Copy gap 15 asks five questions, one already decided by the coordinator

Copy "Gaps for the owner" 15 holds every English string on these frames and asks five questions:

- (a) confirm the learner word for decodes, drawn as "phrases of your own" and "phrases you can add" (fallback: keep);
- (b) the Pack 3 sample names and the Pack 2 locked and paused items are invented placeholders whose Thai and Sound Spelling need the studio script;
- (c) the Pro allowance during the 7-day trial, drawn as 150 with no reset line;
- (d) decided by the coordinator: during a pause Home holds the review-due body and Resume now is the action;
- (e) entry placement for Quick-Copy (TOM-57), Street Mode (TOM-46) and Weekly Capture (TOM-61), all provisional; the count 5 in "Capture 5 real phrases" is a placeholder. Quick-Copy is resolved by [TOM-57](TOM-57.md): the row sits under Phrases > Your own, and after buying from the locked row the learner lands in `Quick-Copy · list`.

## Each group borrows from iOS references, and six design skills shaped them

All references are iOS screens from Mobbin, with links in each group's notes frame:

- **Lock and limits:**
  - Borrowed: Tolan (outline lock in a fixed trailing slot), Uxcel (lock shares the done-check slot), Insight Timer (locked rows keep titles and counts), Fuse (count sentence with a quiet secondary) and Brainly (what happened first, one primary).
  - Rejected: Insight Timer's fading, Brainly's shouting headline and Speak's inline "Get Full Access" card.
- **Locked surfaces:** borrowed Waking Up, Uxcel and Insight Timer (plain rows that read as content first); rejected Speak's full-width upsell card.
- **Decode counter:**
  - Borrowed: Recime ("remaining, resets in 3 days"), ChatGPT (a flat row with a plain reset line) and Photoroom (counters as list rows).
  - Rejected: icon meters, percentages for a discrete count and donut charts.
- **Pass:**
  - Borrowed: Uber Eats (inline days left with the exact date), Savee (reassurance before the ask) and Check (a plain "Expires on" row).
  - Rejected: Swiggy's streak guilt and WHOOP's silently auto-renewing "extension".
- **Trial and subscription:**
  - Borrowed: DoorDash and Structured (the trial end as a plain status line), LinkedIn (bold end date in one sentence) and Pillow (promise first).
  - Rejected: confetti and red "You have cancelled" headers.
- **Home cards:**
  - Borrowed: Uber Eats (one inline sentence), Savee (reassurance first) and Babbel (one slim notice above the course).
  - Rejected: Swiggy's "EXPIRED" tag.

Skills applied:

- `apple-design`: show the common path first, with one primary and "Not now" beside it.
- `emil-design-eng`: the lock never animates, and the sheet keeps TOM-40's 500ms curve with a 200ms cross-fade under reduced motion.
- `gestures`: sheets dismiss on distance or velocity, never drag-only.
- `mobile-native`: whole-row targets, a 44 Close and a 34 safe area under the actions.
- `formal-verify`: the clock guard and the single stored end time.
- `break-ui` thinking: long pack names wrap, and every group annotates 200% text.

## Two panel rounds took the design from 8.3 to 8.92

| Round | Version | owner | ux | a11y | adversary | visual | Avg | Gates |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | r1 | 8.6 | 8.3 | 7.8 | 8.4 | 8.4 | 8.3 | 8/8 pass |
| 2 | r2 | 9.1 | 8.8 | 9 | 8.9 | 8.8 | 8.92 | 9/9 pass |

The round-2 blockers were fixed in Paper before approval: paused segments became outlined, the `Pack · paused (pass ended)` frame was drawn, and every date was aligned to one example.

## Follow-up: the entitlement rules need the AGENTS.md formal check

The Offline Allowance trigger, the clock guard, extension stacking and pass expiry are drawn here but not yet verified. They need the AGENTS.md entitlements formal check (TLA+ or exhaustive invariants via `formal-verify`) before the 90-Day Pass is built.
