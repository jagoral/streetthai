# TOM-38 Home directions: progress first (A) is the provisional pick

Direction A, "Progress first", is the panel's provisional pick for the returning-visit Home, with a round 2 average of 8.92 against a bar of avg 8.5 and floor 8.0. The owner may override it before TOM-39 (hi-fi Home) is final. The frames live in the Paper file "Street Thai" on the page "Home". They answer the J2.1 baseline but do not replace it: DoD-8 gives that to TOM-39, which replaced J2.1 and J4.1 on the Journeys page with its hi-fi Home.

## The Home page holds the baseline, three directions and the tab decision

The page "Home" contains these frames, left to right:

| Frame                          | What it holds                                                                                                                                   |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `Home · baseline notes`        | A clone of J2.1 annotated with the owner's three Q10 complaints, and a table of how each direction answers them                                   |
| `Home · direction A`           | Progress first, 390 x 844, review-due state                                                                                                     |
| `Home · direction A · notes`   | Rationale, first glance vs one tap away, progress a11y label, nothing-due and resume behaviour, worst case, `Home · states`, references, skills |
| `Home · direction B`           | One focus card ("Hear it first")                                                                                                                |
| `Home · direction B · notes`   | B's rationale and states                                                                                                                        |
| `Home · direction C`           | Calm canvas with a composer                                                                                                                     |
| `Home · direction C · notes`   | C's rationale and states                                                                                                                        |
| `Navigation · decision`        | The tab set each direction uses                                                                                                                 |

The Q10 complaints were that J2.1 felt boring (four equal white cards), that its hierarchy did not show the preferred action (Start review and Listen hands-free drawn as equals), and that it showed no learning progress.

## A leads with pack progress, then one ink button

A answers all three complaints through hierarchy and scale contrast rather than decoration:

- **Pack progress comes first.** "Your Gym pack ›" opens the pack, then a 64px "18" sits beside "of 30 phrases solid". "Solid" is the unit the Done screen (J4.4) already uses. The pack name is a variable; a learner who skipped the picker sees Pack 1 Essentials.
- **The meter is 30 equal segments.** 18 are filled with `--primary` and 12 with `--input`, with no outlines, because the approved direction G fills states instead of outlining them. `--input` reaches 3.21:1 on the background and `--primary` vs `--input` is 4.63:1, so the 18th segment ends at 59.5% of the width and the bar reads as 18/30. The meter is one `role="progressbar"` with `aria-valuetext="18 of 30 phrases solid in your Gym pack"`. On Free it counts the 15 free phrases and never draws locked 16-30 (TOM-44 owns locks).
- **Start review is the only filled button.** It is an ink pill with min-height 64, a second line "11 phrases ready · about 2 min" and a trailing arrow instead of a play glyph, so it never reads as "play audio". It ends at 456pt of 844, inside the top 60%.
- **The other four entry points are plain-language rows.** Listen hands-free, Order street food, Practise prices and Add a phrase sit on one white card with icon, the TOM-6 label and a chevron, 56pt tall.
- **Tabs stay Home · Phrases · Food · Settings,** cloned from J2.1 (ch.07 §1B, TOM-6 rename). No direction gave a Home-tied reason to change them; `Navigation · decision` records this.

The `Home · direction A · notes` frame states the rules TOM-39 builds on: nothing due swaps the button for a plain line and promotes hands-free to an unfilled pill (superseded by the Home slot priority decision: on Free, nothing due promotes Practise prices instead, and TOM-39 is the source of truth), resume shows "Continue review · 6 left", the numeral caps at 1.25x at 200% text, and on a 667pt iPhone SE the padding, numeral and meter shrink so Start review still ends near 380pt.

## B and C were not picked

B, "One focus card", showed today's first due phrase in Sound Spelling with a play button above Start review. It was dropped after round 1 because previewing a due phrase spoils recall, and it hid four entry points behind a sheet.

C, "Calm canvas with a composer", put progress in a status sentence and a ring, one centred Start review, and an "Add a phrase" composer near the tab bar. It ranked second in both rounds, mainly because its progress was less legible than A's meter.

## Two panel rounds took A from 8.24 to 8.92

| Candidate | Round | owner | ux | visual | a11y | adversary | Avg |
| --- | --- | --- | --- | --- | --- | --- | --- |
| A | 1 | 8.4 | 8.6 | 7.6 | 8.8 | 7.8 | 8.24 |
| A | 2 | 8.9 | 9.1 | 8.9 | 8.9 | 8.8 | 8.92 |
| B | 1 (dropped) | 7.6 | 7.4 | 8.1 | 7.6 | 7.6 | 7.66 |
| C | 1 | 8.1 | 8.4 | 7.1 | 8.4 | 7.2 | 7.84 |
| C | 2 (dropped) | 8.2 | 8.6 | 7.8 | 8.6 | 7.9 | 8.22 |

Bar: avg 8.5, floor 8.0.

## A borrows from five iOS references and four design skills

The Mobbin references are listed with links in the References block of `Home · direction A · notes`:

- Apple Books, Reading Goals: the goal visual first, then one black pill whose second line carries the context, which moved the due count into Start review.
- Me+, Today: a bare fraction as the hero with one dark pill under it.
- Atoms, Progress: a large numeral beside a plain sentence, with a chunky bar right under.
- Babbel, Learning plan: the pack name and its fraction as one tappable line.
- Speak, Smart Review: progress and action together, with listening as a quiet row.

Calm, Noom and Yazio were rejected because they lead with a day streak, which the vision rules out.

The skills applied were `apple-design` (hierarchy through order, spacing and contrast; negative tracking on display type), `emil-design-eng` (no count-up on a screen seen many times a day; scale 0.97 press feedback), `mobile-native` (tab bar padded by `env(safe-area-inset-bottom)`, no targets in the home-indicator zone) and `mobbin:search` (one screen type per query, at most three constraints).

## Copy and tokens still need the owner

- Copy "Gaps for the owner" 10 lists every new English line on A and C, such as "18 of 30 phrases solid", "12 to go to fill Gym" and "Continue review · 6 left".
- Read me first question 08 ("solid" vs "phrases you now know") decides the progress word for both Home and the Done screen.
- Read me first question 07 decides the display-size token. Until Foundations adds one, the 64px numeral is `calc(var(--text-sound-lg) * 2 - var(--space-2))`, the same family as the Done screen's 80px numeral.
