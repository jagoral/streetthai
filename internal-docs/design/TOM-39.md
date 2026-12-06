# TOM-39 hi-fi Home: five states, one tab bar, three slots

The hi-fi Home is direction A from TOM-38 ("Progress first") built out in every state Home owns, at 390pt. It lives in the Paper file "Street Thai" on the page "Home", in its own band (the page header lists every band). Other tasks may only fill its three card slots; they never add a section, move the meter or add a second filled button. The panel converged in round 2 at an average of 9.00.

Since TOM-64, the "Your Gym pack" link carries the 16 dumbbell mark, the slot cards take the 40 status tile, and the tab bars use the library bowl and settings cog; see `internal-docs/design/TOM-64.md`.

## The Home page holds these TOM-39 frames

| Frame | What it holds |
| --- | --- |
| `Home · review due` | The everyday Home: pack progress, meter, one ink Start review button, four rows, tab bar |
| `Home · review due · notes` | Lanes, press states, a11y, worst case, the "2 new" button variant at 100% and 200% text, references |
| `Home · nothing due` | "All caught up" status line, Listen hands-free as an unfilled pill, zero filled buttons |
| `Home · nothing due · notes` | Entry rule, Free and day-1 pill swap, a11y name, references |
| `Home · first-run` | "30 Gym phrases to get solid", Start your Gym pack, Slot A pack download, Slot B Lesson 0, tab bar pinned at 844 |
| `Home · first-run · notes` | Entry and exit rule, headline switch, offline readiness, references |
| `Home · offline` | Same layout, "Works offline" badge (updated by TOM-41), Add a phrase note "Saves now, Thai when you're online" |
| `Home · offline · notes` | What works offline, what TOM-41 owns, references |
| `Home · review in progress` | "Continue review · 6 left" in the same ink button |
| `Home · review in progress · notes` | Resume rules, references |
| `Pattern · tab bar` | Home · Phrases · Food · Settings, active and inactive states, size, tokens, press, a11y, references |
| `Home · slots` | The Home layout with all three slots filled (worst case), fold line at 844 |
| `Home · slots · rules` | Slot placement, priority, dismissal, small-screen shrink order, VoiceOver order, references |
| `Home · states` | DoD-7 states annotation, the state table, design skills applied |

On the page "Journeys", `J2.1 Home (hi-fi, TOM-39)` (J2 step 1) and `J4.1 Home (hi-fi, TOM-39)` (J4 lane A step 1) are clones of `Home · review due`, which is the DoD-8 exception for this task. J2.1's caption now reads "Your progress, then Start review. 'Order street food' starts this journey."; J4.1's caption still matched and was left alone.

## A state table decides which Home shows

Home picks one of four states, and offline combines with any of them. The rules come from the TOM-37 Decisions Log, 2026-12-06 entries D1, D2 and D4.

| State | Enters when | Leaves when and what it shows |
| --- | --- | --- |
| First-run | 0 phrases introduced, or a first session quit with 0 cards done | Leaves once 1 card is done (graded, or a new card started; the TOM-45 done rule). Shows Start your pack, Slot A "Pack audio downloading" until audio is cached, Lesson 0 in Slot B, no hands-free row, no offline badge |
| Review due | Due > 0, counting today's new phrases (D1) | Leaves when a session starts or due reaches 0 with the allowance used. Second line "11 phrases ready · about 2 min", or "11 phrases ready · 2 new · about 2 min" |
| Review in progress | A session was left with at least 1 card done (graded, or a new card started) and some left | Leaves when the set is finished or at the local 4 am rollover (fallback midnight); leftovers fold silently into the next Start review (D2). Slot B is hidden |
| Nothing due | Due = 0 and today's allowance used | Leaves at the rollover or when phrases come due. Pill is Listen hands-free for paid learners with 1+ solid phrase, Practise prices on Free or with 0 solid (D4) |
| Offline | A request fails or times out (about 8 s), never `navigator.onLine` alone | Same layout; the "Works offline" badge follows its cache rule, not the network; Add a phrase saves the English now and writes the Thai later (TOM-58 owns the queue) |

New pack phrases join Start review in pack order with a small daily allowance, so Home never has a separate "Learn new" action (D1). Home recomputes its state on `visibilitychange` and `focus`, so returning from a review or crossing the rollover updates the button without a reload.

The first-run headline shows the goal ("30 Gym phrases to get solid") rather than "0 of 30". After the first card is done (graded, or a new card started) Home becomes review due and the headline switches to "0 of 30 phrases solid" on purpose: the goal welcomes, the count tracks. If the pack audio is still downloading, Start your Gym pack starts with the clips already cached and waits for the rest (TOM-41 state).

## Three slots hold other tasks' cards, broken first

Slot priority is "broken first, then account state, then nudges" (TOM-37 Decisions Log 2026-12-06, D3, plus the first-run download entry). Each slot shows at most one card; a card that loses on priority waits for a later visit.

- **Slot A, notice, under the top bar.** In priority order: TOM-41 pack audio downloading (first-run), TOM-41 re-download audio, TOM-44 account state (pass expired, pass expiring or Day-80 extend, trial ending, Leaving pause active), later: TOM-54 Add to Home Screen reminder.
- **Slot B, next step, under the primary action.** Later: TOM-53 Lesson 0 card including its done state, then later: TOM-61 weekly challenge, then Pack 4 entry. It sits under the pill in nothing due and is hidden during review in progress.
- **Slot C, a card under "More ways to practise".** Later: TOM-61 Capture mode. It usually sits below the fold.

Slot cards use `min-height` and grow with their text, with no max-height; copy length is the limit. A dismissable card has an X with a 44pt target labelled "Dismiss <card title>". Dismissal lasts for that card instance until its condition changes, and focus then moves to the pack link. Slots are not live regions. VoiceOver reads offline status, Slot A, progress, primary action, Slot B, rows, Slot C, then tabs.

When Slot A shows, the hero top padding drops from 32 to 8 and the gap above the button from 32 to 24, so Start review still ends at about 503 of 844, inside the top 60%. On a 667pt iPhone SE the shrink order is hero padding, button gap, numeral (64 to 54), then meter gap. A two-line notice may still push Start review to about 460 there. This is accepted because Slot A only shows broken audio or account state, which the learner must read before practising.

## Every state shares lanes, a pinned tab bar and one filled button

- **Lanes.** Surfaces sit on the 16pt lane, free text on 24, leading content inside surfaces on 40. Trailing icons sit in a 24pt slot ending 16pt inside the surface (`--space-4`). The button arrow is 22 and row and pill chevrons are 18, with their centres on one vertical line.
- **Meter.** 30 equal segments, 28pt tall (`calc(var(--space-6) + var(--space-1))`), filled `--primary` against `--input` track (3.21:1). One `role="progressbar"` with `aria-valuetext`; the segments are `aria-hidden`.
- **No fixed heights on text.** Every text-bearing box uses `min-height`, including top bar 52, tab items 52, pack link 44 and offline badge 44, so 200% text grows the layout instead of clipping it.
- **One filled button per frame.** Start review (or Start your pack, or Continue review) is the only ink shape and the heaviest shape in every state; nothing due has none.
- **Tab bar is pinned.** It is fixed to the bottom of a `100dvh` shell. On screens taller than the viewport, content scrolls under it, and the scroll area pads its bottom by 52 plus `env(safe-area-inset-bottom)`. The current tab carries `aria-current="page"` inside `<nav aria-label="Main">`.
- **Motion.** There is no count-up and no tab-switch animation because Home is seen many times a day. Press feedback is `scale(0.97)` over 100ms ease-out on `:active`, and list rows use a background press instead.

## Offline keeps the layout and says what waits

Offline never replaces Home. The badge keeps one wording, "Works offline", and shows only when the pack audio is cached, so it never changes with the network; TOM-41 owns the badge component and its rules (TOM-37 Decisions Log, badge entry). The offline state shows only after a request fails or times out (about 8 s), never from `navigator.onLine`, because Thai street wifi and captive portals report online. Due counts, progress, review, hands-free and Order street food all work from local data and cached audio. Add a phrase saves the English now and writes the Thai when back online. Sync runs the next time StreetThai is open with a connection, because iOS gives web apps no background sync. On first-run the badge stays hidden until the pack audio is cached. Before that, TOM-41's download state shows in Slot A.

## Each state borrows from iOS references, and five design skills shaped them

All references are iOS screens from Mobbin, with links in each frame's References block:

- **First-run:** Babbel Today (course name over one dark start pill) and Coursera Learn (a calm empty track). Preply's setup checklist was rejected.
- **Offline:** LARQ (inline status on the affected item) and Alta (one sentence naming what cannot happen). Particle News and Qantas were rejected because their error screens replace the content.
- **Review in progress:** Noom and Mimo (continue plus how much is left). Quizlet's resume carousel was rejected.
- **Nothing due:** Ro (a done sentence inside the normal layout). Quizlet and Manus empty screens were rejected.
- **Tab bar:** Attio (flat bar, labelled tabs, filled active icon). Truecaller and Waymo floating pills, and Base's icon-only tabs, were rejected.
- **Slots:** Babbel's single slim notice. Mimo's stacked promo sections were rejected.
- **Review due:** carries direction A's references (Apple Books, Me+, Atoms, Babbel, Speak).

The skills applied were `apple-design` (one shared layout where only the changed part changes), `emil-design-eng` (no animation on surfaces seen many times a day), `mobile-native` (safe-area padding, `100dvh`, no tap highlight), `mobbin:search` (one screen type per query) and `break-ui` thinking (3-digit counts, 0 solid, 200% text, all slots filled).

## Copy gap 11 holds the new strings and three daily-allowance questions

Copy "Gaps for the owner" 11 lists every new English string on these frames, including "All caught up", "Hear your 18 solid phrases", "Gym phrases to get solid" and "Saves now, Thai when you're online". It also asks three D1 questions:

- the exact daily allowance of new phrases (designs assume 2);
- whether to offer "Learn 2 more" after the allowance is used;
- whether "Save phrase" adds a phrase to review.

Gap 10 and Read me first question 08 ("solid" versus "phrases you now know") still decide the progress word on both Home and the Done screen.

## Three follow-ups wait on Foundations, the Done screen and TOM-46

- Foundations has no display-size token. The 64px numeral stays `calc(var(--text-sound-lg) * 2 - var(--space-2))` until Read me first question 07 is answered.
- The Home meter (one row of 30 segments at 28pt) and the Done v3 grid (28pt cells) now differ in layout. The Done screen was not edited here.
- Practise prices is assumed to work offline on recorded price clips; TOM-46 confirms.

## Two panel rounds took the design from 8.18 to 9.00

| Round | owner | ux | a11y | adversary | visual | Avg |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 8.6 | 7.9 | 7.8 | 8.2 | 8.4 | 8.18 |
| 2 | 9.1 | 9.0 | 9.0 | 8.8 | 9.1 | 9.00 |

Bar: avg 8.5, floor 8.0.
