# TOM-48 hi-fi polite word and Goal Pack picker at 390pt

First run is three short screens: polite word, then Goal Pack, then a confirmation that leads to `Home · first-run` (TOM-39). There is no account wall and nothing is ever preselected. The frames live in the Paper file "Street Thai" on the page "First run". The panel reached an average of 8.8 in round 2, and a polish pass followed before approval.

The pack and polite word icons follow the shared mapping in [TOM-64](TOM-64.md).

## TOM-52 wove first run into a five-step onboarding and changed five things

[TOM-52](TOM-52.md) puts an intro before the polite word and a routine anchor before the confirmation. These TOM-48 rules changed with it:

- **Polite word Skip:** the polite word now has "Skip - pick later" (drawn on `Onboarding · polite word · with Skip`). Skipping leaves it unset, which is not a guess, so the never-guess rule holds. It hides once a card is picked, like Goal Pack's Skip.
- **Goal Pack destination:** Continue and "Skip - start with Essentials" now lead to the routine anchor instead of the confirmation.
- **Confirmation superseded:** `First run · confirmation` and `· Pro` are labelled superseded by `Onboarding · confirmation`, which adds a "Your days" row, reads "You can change any of them here." and uses soft pill row actions. Build from the TOM-52 frame.
- **Back label:** every in-app Back reads "Back", so its name never disagrees with the heading it lands on.
- **Soft selection:** the hollow radio circle is gone. A selected card is 12% `--foreground` over the cream page with a trailing 16 check before Play, and unselected cards are borderless `--card`. The rule is in TOM-52.

## The First run page holds these frames

| Frame | What it holds |
| --- | --- |
| `First run · polite word` | "Which polite word do you use?", two cards ("I'll say kráp", "I'll say kâ"), each with a sample and a 44 Play; disabled Continue (the TOM-52 clone adds "Skip - pick later") |
| `First run · polite word · selected` | kâ selected with the soft selection (since TOM-52), Continue enabled |
| `First run · Goal Pack` | "Where will you use Thai first?", the Free honesty line, three pack cards with icon, description, sample and Play; disabled Continue, "Skip - start with Essentials", "Already started? Sign in" |
| `First run · Goal Pack · selected` | Street Food selected while its sample plays (quiet playing variant); primary "Start with Street Food"; Skip hidden |
| `First run · Goal Pack · Pro` | "Which pack first?", 30 phrases each, no honesty line, no sign-in link |
| `First run · Goal Pack · edit` | Opened from Change; primary "Back to summary", no Skip, no sign-in |
| `First run · confirmation` | "You're set", polite word and Free pack rows with Change, the lock line above "Go to Home" |
| `First run · confirmation · Pro` | Row label "First pack", "30 phrases", no lock line |
| `First run · polite word · notes`, `First run · Goal Pack · notes`, `First run · confirmation · notes` | Rules, accessibility, worst case, References and design skills for each screen |
| `First run · states` | The DoD-7 table for each screen, audio and platform rules, sign-in edge cases, accessibility for all screens |
| `First run · index` | Each acceptance criterion mapped to its frames, the clones reused and the decisions |

`Home · first-run` (page Home) is referenced from the confirmation, not redrawn. "Already started? Sign in" opens the [TOM-42](TOM-42.md) sign-in sheet, which is also not redrawn.

## Ten decisions shape first run

All of them are in the TOM-37 Decisions Log entry "First run (TOM-48)", or come from the round 1 and round 2 panel blockers.

- **The polite word is never guessed.** It is one tap, it can be changed in Settings (later: TOM-55), and the app never guesses a learner's form of address. TOM-52 added "Skip - pick later", which leaves it unset rather than guessing. The copy never mentions gender.
- **A stored polite word shows as picked.** When a polite word is already stored on the device (picked on a dish page, [TOM-50](TOM-50.md)), First run shows that choice as picked, because it is the learner's own choice, not a guess; the learner can change it.
- **Skip names the default and hides after a pick.** "Skip - start with Essentials" (Q11) disappears once a pack card is selected. Focus stays on the chosen radio, and the footer shrinks below the list, away from the finger.
- **The honesty line comes before the choice.** "This is your free pack. It stays yours. Pro opens all three." sits under the title, followed once by "15 free phrases in each pack." The count is a variable because the Gate 4 pivot may test another number. The copy never says "permanent", "can't change" or "most popular".
- **Cards are a Row with two siblings.** Each card is a plain container holding a Radio (40 icon tile, label and a trailing 16 check slot, with a full-height hit area) and a Play button (44, `--secondary`, inset 12). A tap on the card hands off to the Radio. Play never selects, and choosing a card never auto-plays. The tile, check slot and Play share one vertical centre.
- **Selection is the shared soft pattern.** Since TOM-52 the selected card is 12% `--foreground` over the page with a trailing 16 check and no border, replacing the TOM-43 border and radio dot. The check and the medium label mean it never relies on colour alone.
- **Playing uses a quiet variant beside an ink button.** Where the frame has a filled primary, Play shows a `--secondary` fill, a 1.5 `--foreground` ring and a `--foreground` stop glyph. While playing, its name becomes "Stop sample: <phrase English>", with no aria-pressed.
- **The shared disabled primary stays readable.** A disabled Continue uses a `--muted` fill, an `--input` edge (about 3.5:1) and a `--muted-foreground` label (4.5:1 or more), and stays focusable with a reason line. The same treatment now applies to every disabled buy on the [TOM-43](TOM-43.md) paywall frames.
- **The Free pack locks on "Go to Home".** Change is free until then. The lock line "Street Food becomes your free pack when you go to Home." sits above the button at body size and is its `aria-describedby`. Change opens the screen in edit mode with "Back to summary".
- **The first Play tap unlocks audio.** It creates or resumes the one shared AudioContext and sets `navigator.audioSession.type = "playback"` before any await, never at load. The 5 sample clips are precached with the app shell and are not pack audio.

## Go to Home commits locally before navigating

"Go to Home" writes the polite word, the Goal Pack and `goalPackSource` ("chosen" or "skipped") to the phone's replicated IndexedDB profile, calls `navigator.storage.persist()` and starts the pack audio download. On sign-in the account wins where it has a value, and a skipped default never overwrites one. An account with no pack returns to Goal Pack with the polite word kept. The only way to reach `First run · Goal Pack · Pro` is an account that has Pro but no pack yet. The installed Home Screen app has its own storage and may rerun first run once, so the flow stays quick to repeat.

## Each screen borrows from iOS references, and five design skills shaped them

All references are iOS screens from Mobbin, with links in each notes frame:

- **Polite word:** borrowed from Mindtrip (full-width cards with play on the right), Meta AI (radio and play as separate targets) and Sesame (ear-first subline). Rejected Replika's Feminine and Masculine filters.
- **Goal Pack:** borrowed from Cleo AI (title plus description per option), Brilliant (an honest scope line before the choice) and Uxcel (a quiet text Skip). Rejected Vocabulary's locks before the choice and Duolingo's mascot and progress bar.
- **Confirmation:** borrowed from Zopa Bank (Edit on each summary row), Brick (one dark Continue under a plain list) and Hinge (answers echoed back). Rejected Structured's "Awesome!" headline.

Skills applied:

- `apple-design`: agency, with nothing preselected and Change before commit instead of a confirm dialog.
- `emil-design-eng`: the selection swaps without a transition, and the cards do not stagger.
- `mobile-native`: separate 44 targets for select and play, and a footer above the home indicator.
- `break-ui` thinking: long pack names, 3-digit counts and 200% text, with the footer no longer sticky at accessibility sizes.
- `design-taste-frontend`: restraint, so icons are the only visual and there is no illustration.

## Copy gap 20 holds every new string and four owner questions

Copy "Gaps for the owner" 20 lists every English line on the page. Thai and Sound Spelling come from the Copy page and are labelled "placeholder - not audited" by one annotation line per frame. The two samples drawn first on this page, "mâi pèt kráp / kâ" ("Not spicy, please") and Pack 1 "mâi mii" ("Don't have any"), are on the Copy page as placeholder rows labelled "placeholder - not audited" on "Copy · Phrase Card"; both still lack Thai script. The gap asks:

- (a) for an audit and Thai script for the placeholder samples, or different sample lines;
- (b) whether a learner who skipped is locked to Essentials at "Go to Home" or only once the first card is done;
- (c) which pack becomes free when a Pro learner's pass ends;
- (d) to confirm the pack descriptions and the title "Where will you use Thai first?".

## Three follow-ups belong to the owner, TOM-41 and TOM-42

- **Owner:** the skipper lock timing and the pass-ended free pack, both in Copy gap 20.
- **[TOM-41](TOM-41.md):** Home's download card needs a "waiting for a connection" variant for when "Go to Home" was tapped offline.
- **TOM-42:** an account's pack wins on sign-in and could strand Free progress made on this phone.

## Two panel rounds took the design from 8.32 to 8.8

| Round | Version | owner | ux | visual | a11y | adversary | Avg | Gates |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | r1 | 8.4 | 8.4 | 8.2 | 8.2 | 8.4 | 8.32 | 7/7 pass |
| 2 | r2 | 8.6 | 8.8 | 8.7 | 9.1 | 8.8 | 8.8 | 7/7 pass |

The bar was an average of 8.5 with no reviewer below 8.0, and round 2 cleared it. A polish pass followed before approval. It gave each polite word card its speech bubble tile and cut the audit labels to one placeholder line per frame. It set a 12 gap between the cards, anchored each card row on one vertical centre, and added the shared disabled primary, which also went onto 7 TOM-43 paywall frames. It also added the Pro confirmation and edit frames as clones of the Free ones.
