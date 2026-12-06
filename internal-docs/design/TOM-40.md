# TOM-40 hi-fi Phrases tab, Food tab root and four shared patterns

The Phrases tab (Free and Pro), the pack and topic screens, the Food tab root and the bottom sheet, toast, confirm dialog and top bar with back are designed hi-fi at 390pt. They live in the Paper file "Street Thai" on the page "Shell & Patterns". Other tasks reuse the four patterns instead of drawing their own. The panel converged in round 2 at an average of 8.72.

Since TOM-64, pack rows carry the 40 pack tile, Pack frames have a 40 pack header tile above the eyebrow, and locked pack rows show the counts and a separate nowrap "Included with Pro" in a wrapping meta line (row-gap 2, column-gap 8) whose " · " separator renders only when both share a line; see `internal-docs/design/TOM-64.md`.

## The Shell & Patterns page holds these frames

| Frame | What it holds |
| --- | --- |
| `Phrases · Free` | Your pack (Pack 2, "6 of 15 phrases solid", 15 capped meter segments), Packs 1 and 3 locked, Packs 4 and 5 "Coming soon", My cards row (later: TOM-58), tab bar with Phrases current |
| `Phrases · Pro` | Same layout, every launch pack open, "18 of 30 phrases solid" with one continuous bar |
| `Pack · Free` | Pack 2 header and four topics: Restaurants and Cafes and drinks open with progress, Street stalls and Counting and classifiers locked |
| `Topic` | Restaurants: four "You say" rows and one "They may say" row, each with a 44pt play button; the first row shows the playing state |
| `Food · root` | One ink "Order street food" button, then Allergy and diet cards and Your food profile rows, tab bar with Food current |
| `J2.2 · vegetarian on` | Clone of Journeys J2.2 with the vegetarian row ticked, 4 exclusion chips ticked and the stall warning drawn |
| `J2.2 · edit mode footer` | Clone of the J2.2 footer reading "Save", used when J2.2 opens from Food root |
| `Pattern · bottom sheet` | The phrase card More sheet over a scrim, with a visible 44pt Close, plus the spec |
| `Pattern · toast` | "Phrase saved" with Undo on Topic above the safe area (an example), plus the spec |
| `Pattern · confirm dialog` | "Delete this card?" at rest and a separate focus-ring variant, plus the spec |
| `Pattern · top bar with back` | Three variants (back and badge, back with "Save phrase" and More, long label truncated), plus the spec |
| `Phrases · states`, `Pack · states`, `Topic · states`, `Food · root · states` | DoD-7 state tables, rules, worst case, References and Design skills applied for each screen |

## Journeys changed in three places

Only the frames the Q7 follow-through needed were edited, in place:

- **J2.2 Food profile** shows the vegetarian row in its Off state: empty checkbox aligned to the title line, four muted unticked chips ("No fish sauce", "No oyster sauce", "No shrimp paste", "No dried shrimp") with an `--input` border, and the line "Ticking it also ticks these 4 and shows a stall warning." The frame is now `fit-content` with `min-height` 844, because the chips pushed the footer out of the fixed 844.
- **J2.4 Meat, fish or tofu** now offers "Show 2 more: fish, tofu". Vegetarian and jee moved out of step 4 into the food profile only.
- **The J2 storyboard End note** names all four exclusions and states the flag rule below.

## Six logged decisions shape these screens

All entries are in the TOM-37 Decisions Log, 2026-12-06.

- **Packs 4 and 5 before release (E1).** They show as quiet "Coming soon" rows with no date, no chevron, no lock and no press state, the same on Free and Pro. The pack list is therefore never empty.
- **Q7 follow-through (E2).** Ticking "Vegetarian, or jee" ticks all four exclusions and shows the stall warning. J2.4 drops vegetarian and jee.
- **The chosen Goal Pack is a variable (E3).** These frames use Pack 2 because Journey 5 (Restaurants) lives there, while Home uses Pack 3 (Gym). When the picker is skipped the default is Pack 1 (Q11). Both Phrases · states and Home · states say this.
- **Exclusions are one shared set of flags.** A learner sets one by hand only in J3.1 "What can't you eat?". The J2.2 chips are a read-out, not controls. Ticking Vegetarian or jee sets all four; unticking clears only the flags the row set and never removes one set in J3.1, so an exclusion is never removed silently. The ticked row has `aria-describedby` pointing at its chips and the warning. With a diet on, High protein keeps its dish order but never adds meat, fish or a fried egg.
- **Badge wording.** The badge stays the single-line "Works offline" from TOM-39, and it is truthful because it only shows when the relevant audio is cached. Its accessible name adds "once saved to your phone". The longer wording is logged in Copy gap 12 as a proposal for TOM-41's download state. A Pro pack that is not yet downloaded shows the TOM-41 download state reference instead.
- **Structure is Phrases > pack > topic > phrase (Q5).** Free opens phrases 1 to 15 and the first 5 vendor replies in pack order, so the first topics open and later ones lock. A topic that straddles phrase 15 opens, and its locked rows show the lock inside Topic.

## Screens follow the TOM-39 layout rules

- **Lanes and slots.** Surfaces sit on the 16pt lane, free text on 24 and content inside surfaces on 40. Every row has a fixed 24pt trailing slot ending 16 inside, so chevrons and TOM-44's future lock share one vertical line at x 346.
- **One row layout.** Pack rows read eyebrow (Pack N), title, then meta. Progress uses Home's word "solid". Up to 15 items the meter uses capped segments; above that it is one continuous bar, so a segment never gets thinner than 6pt. Meters are `aria-hidden` and the meta text carries the value.
- **Locks are placeholders.** TOM-44 owns the lock, so every locked row carries a single dashed 24pt slot named "lock - TOM-44" and keeps its counts. Tapping a locked row opens the paywall (TOM-43); TOM-44's limit-reached sheet opens only when the learner's decodes are used up.
- **Tab bar on roots only.** Phrases and Food clone `Pattern · tab bar` from page Home. Pack and Topic are pushed screens with the top bar with back and no tab bar.
- **Topic rows.** Play and the row link are siblings. Play is named "Play: <English line>" and carries `aria-pressed` while playing; the row is "<English line>, open phrase" and opens J5.1. A "They may say" row opens J5.1 already expanded on that exchange. The Sound Spelling line is `aria-hidden`, only one clip plays at a time, and audio stops when the learner leaves the screen. Thai and Sound Spelling come only from the Copy page and carry "placeholder - not audited".
- **Food root.** "Order street food" is the one filled button and starts J2 (J2.2 the first time, then J2.3). Allergy and diet cards opens J3.1. Your food profile opens J2.2 in edit mode with a "Save" footer that returns to Food. Screens opened from Food read "< Food". Nothing on this tab ever locks, because the builder and all allergy cards are free forever (ch.02 §1).
- **No fixed heights on text.** Every text box uses `min-height`; fixed heights remain only on icons, meter segments, the grabber and safe-area spacers.

## Four shared patterns replace per-screen sheets, toasts, dialogs and top bars

- **Bottom sheet.** Full width with one snap point at content height, capped at `calc(100dvh - 64px)`. It has a visible 44pt Close and is never drag-only. It enters on `cubic-bezier(0.32, 0.72, 0, 1)` over 500ms with the scrim linked to its position, and dismisses past 40% of its height or on a fast flick (Vaul). Opening pushes a history entry, so the VoiceOver scrub, the iOS edge swipe and Back close only the sheet. The title takes focus (`tabindex="-1"`), focus is trapped, and the sheet follows `visualViewport` above the keyboard. Reduced motion uses a 200ms cross-fade.
- **Toast.** One `--primary` surface with at most one text action, `role="status"` and `aria-live="polite"`. A toast without an action lasts 4 s. One with an action stays until it is used, dismissed, or the learner leaves the screen. While it shows, the scroll area gets bottom padding of the toast height + 12, and it clears on the learner's next action, so no gesture is ever required. It sits 12 above the safe area or tab bar, and above a sheet when one is open. Errors are never toasts (TOM-41).
- **Confirm dialog.** Only for destructive, irreversible actions. The title is a question, buttons are stacked, the destructive action uses `--destructive` (5.6:1), and the safe choice uses `--secondary` with the same width. Native `<dialog>` with `role="alertdialog"`. Initial focus goes to the safe button, and Escape or a scrim tap means keep. It scales from 0.96 over 200ms, with no swipe dismissal.
- **Top bar with back.** Min-height 52. The back label comes from navigation history and falls back to the route parent on a cold load; packs use a short-name field for it. The trailing slot holds the badge, or one labelled text action plus a 44pt More. The back label truncates first. The first-build motion is a plain View Transition cross-fade, and no transition under reduced motion.

## Each screen borrows from iOS references, and five design skills shaped them

All references are iOS screens from Mobbin, with links in each frame's References block:

- **Phrases:** borrowed from Noom Library (plain rows with section labels) and Uxcel Go (locked item in the same list). Rejected Duolingo's illustrated tiles and Ten Percent Happier's photo cards.
- **Pack:** borrowed from Bloom and Tolan (locked items listed in order with a trailing lock). Rejected Insight Timer's faded cards and Life Reset's path map.
- **Topic:** borrowed from Babbel All items, Speak Phrasebook and Headspace (one audio control per row). Rejected Quizlet's card per term.
- **Food root:** borrowed from Grab (dietary preferences as a plain row). Rejected Zomato, Snoonu and Grubhub's promos, carousels and search-first layouts.
- **Patterns:**
  - Sheet: borrowed from Perplexity and OpenTable; rejected Open.
  - Toast: borrowed from Linear Mobile and Faire; rejected Klarna.
  - Dialog: borrowed from Runna and Fabric; rejected Cash App.
  - Top bar: borrowed from Yuka and talabat; rejected Agoda.

Skills applied:

- `apple-design`: the common path first, and confirm only destructive actions.
- `emil-design-eng`: no animation on surfaces seen many times a day, dialogs start at scale(0.96), and exit is faster than enter.
- `gestures`: dismiss on distance or velocity, with the scrim linked to the drag.
- `mobile-native`: min-heights, safe-area insets, separate play and row targets.
- `break-ui` thinking: Pack 5's 59-character name, M10 counts, the longest Copy line and 200% text.

## Copy gap 12 waits on topic names and short pack names

Copy "Gaps for the owner" 12 lists every new English string on these frames and two owner questions:

- the topic names and how each pack splits into topics, which ch.07 §4A does not give;
- the short pack names proposed for back labels: "Essentials", "Street Food", "Gym", "Condo & Grab" and "Clinic & Visa".

It also logs "Works offline once saved to your phone" as a proposal for TOM-41's download state. The toast example's "Phrase saved" waits on Read me first question 03, which asks what Save phrase does.

## Four follow-ups belong to TOM-44, TOM-41, TOM-58 and Journeys

- TOM-44 replaces each "lock - TOM-44" slot with its lock component. A locked row opens the TOM-43 paywall, not the limit-reached sheet.
- TOM-41 adopts the badge visibility rule and the longer wording in its download state.
- TOM-58 owns the My cards list behind the Phrases row. Free sees the row because Free has 10 lifetime custom decodes.
- Journeys J2.3 and J3.1 still use fixed heights in their top bars. A later pass can move them to the `Pattern · top bar with back` spec.

## Two panel rounds took the design from 8.12 to 8.72

| Round | owner | a11y | adversary | ux | visual | Avg |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 8.4 | 7.4 | 8.2 | 8.2 | 8.4 | 8.12 |
| 2 | 8.8 | 8.6 | 8.7 | 8.8 | 8.7 | 8.72 |

Bar avg 8.5, floor 8.0.
