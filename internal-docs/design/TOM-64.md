# TOM-64 icon pass: one shared icon pattern and the PR 1 retrofit

Every icon in the PR 1 screens now comes from one 44-glyph library and sits in one of four slots, so a screen can be scanned before it is read. Icons name a thing; they never decorate, never carry Thai and never compete with the one filled button. The pattern lives in the Paper file "Street Thai" on the page "Shell & Patterns", and the retrofit touched TOM-39, 40, 41, 42, 44, 45, 46 and the TOM-48 mapping. The panel reached an average of 8.86 in round 2, and a polish pass followed before approval.

## Two pattern frames and one index hold the icon system

| Frame | Where | What it holds |
| --- | --- | --- |
| `Pattern · icons` | Shared patterns band | The four slots, spec, token fills, pack mapping, the 44-icon library and the play states |
| `Pattern · icons · rules and 200%` | Shared patterns band, beside it | Where icons are not used, accessibility, worst case, the 200% specimens, references and design skills |
| `Icon pass · index` | Band · TOM-64 · Icon pass | Every touched frame grouped by unit, with what changed |

Every retrofit layer is named with "TOM-64" so it can be found from the layer tree.

## Four slots cover every icon, and nothing else is allowed

| Slot | Size | Where | Treatment |
| --- | --- | --- | --- |
| Bare row glyph | 20 in a 20 slot | Action, setting and topic rows (Home "More ways", Food root, Pack topics, Price sets, Street Mode) | No fill, gap 12, row inset 24 |
| Object tile | 40 tile, 22 glyph | Pack rows, My cards, first-run choices, Home slot and status cards, pack headers | `--radius-lg`, `--secondary` on `--card`; `--card` on `--background` for the pack header; row inset 16 |
| Inline mark | 16 | Before a pack name in a muted line ("Your Gym pack"), and as a meta mark before a muted fact ("Male and female voices, taking turns") | `--muted-foreground`, gap 6, never in a tile |
| Card head glyph | 20 | Where a pack name is a card title (Done pack card, welcome back card) | `--foreground`, gap 8, no tile because the card already frames it |

The tile marks an object and the bare glyph marks an action. On cards and pack rows the tile top-aligns with the first title line while trailing chevrons, locks and counts stay centred. A bare glyph is centred on a row of one or two lines and top-aligns to the first line at three lines or more. The pack header tile sits 12 above the eyebrow. A status card puts a status glyph (download, storage) in its tile, and the tile is never a tap target: no border, no pressed state, no role of its own.

## Each pack keeps one icon everywhere it appears

| Surface | Icon |
| --- | --- |
| Pack 1 Essentials | home |
| Pack 2 Street Food | bowl |
| Pack 3 Gym | dumbbell |
| Pack 4 | key (proposed) |
| Pack 5 | medical bag (proposed) |
| Polite word | speech bubble |

The pack icon follows the pack on the Phrases row, the pack header tile, the Home pack link, first run and the Done pack card head. Done v3's hand glyph for Gym is replaced by the dumbbell. The bowl is shared on purpose with the Food tab, and the cards glyph with the Phrases tab and My cards: each pair is related, not the same destination, and the tab label and the pack or row name tell them apart.

## The library holds 44 glyphs, and a glyph not drawn there is a defect

Every glyph found in the PR 1 screens during the audit is drawn once at 24, stroke 2, round caps and joins, and copied, never redrawn per screen: home, bowl, dumbbell, speech bubble, key, medical bag, cards, headphones, baht, plus, shield, sliders, utensils, cup, stall, count, download, cloud off, storage, refresh, mic, street sound, offline ready, lock, play, stop, chevron, settings (a cog), clock, pause, person, people, pitch line, bell, calendar, close, arrow right, back, copy, check, and the four tab active variants (home, cards, bowl, settings).

Tab bars are the one named exception. They use the rest glyphs at 22, stroke 1.9, in `--muted-foreground`, and the active tab swaps to its filled variant. Those four variants, play and stop are the only filled glyphs. The settings tab glyph is now the cog in every tab bar outside Journeys and the Home direction explorations. Status bar marks, tone shapes and the progress grid are not icons.

TOM-49 added the share and sound-off icons and the 80 hero play exception to `Pattern · icons`; see [TOM-49](TOM-49.md).

TOM-50 added the info icon (a circle with a lower-case i) to `Pattern · icons`; the library is now 47 glyphs. See [TOM-50](TOM-50.md).

## Code colours icons through currentColor because Paper cannot

In code every path is `stroke="currentColor" fill="none"`, and only play, stop and the tab active variants use `fill="currentColor"`. Colour is set once on the tile, row or button, so a muted or disabled row changes only its parent colour. Paper resolves `currentColor` into the inherited token when a frame is written, so every canvas stroke shows a token such as `var(--foreground)` instead. The canvas is the visual source and the currentColor contract is the code source; implementation must not copy the baked tokens.

## Icons stay out of Thai, tones, toasts, headings and most primaries

- Never inside or beside a Thai or Sound Spelling line: phrase rows lead with Play, and the phrase card, review and answer tiles stay text.
- Never on tone pills or tone shapes, and never in a tone, chart or destructive colour, because tone colour means Thai tones.
- Never on the polite-word answer itself: the speech bubble sits in the tile.
- Never in a toast, so "Update ready" stays text.
- Never on the one filled primary, except glyphs already on the Final screens: arrow, play, mic and calendar. "Allow microphone" is text only.
- Never on headings, section labels ("Price sets"), eyebrows, empty space, error or 404 bodies.
- One icon per row at most, and a row with Play has no leading icon. `Pack · unchosen Goal Pack` keeps its topic rows bare because its list opens with the Play sample row, and a glyph under a 44 Play circle would sit on a different lane.

An icon next to a visible label is `aria-hidden="true"` and `focusable="false"`. Locked rows also say "Included with Pro", and Coming soon rows say "Coming soon", are not focusable and have no button role. Icons are sized in em, so at 200% the tile grows to 48. Text nodes set `overflow-wrap: anywhere`, and when the text lane beside a tile would fall below about 200 the tile moves above the title.

## Locked pack meta wraps the status as one piece

A locked pack row shows its counts ("30 phrases · 10 replies") and a separate nowrap "Included with Pro" in a wrapping meta line with row-gap 2 and column-gap 8. The status drops to its own line whole instead of breaking. In code the " · " separator renders only when the status shares the line with the counts, for example as a CSS `::before` on the status that is hidden when it wraps.

## The retrofit changed these frames in each unit

- **TOM-39 Home:** the "Your Gym pack" link has the 16 dumbbell mark; tab bars use the library bowl and the settings cog. A 20 `--foreground` mark was tried on `Home · review due` and dropped because it outweighed the muted label and the hero count. The fold is unchanged.
- **TOM-40 Phrases and Food:** pack rows and My cards carry the 40 tile, Coming soon Packs 4 and 5 are muted, and locked meta uses the wrapping status line. `Pack · Free` has the pack header tile and topic glyphs. `Food · root` top-aligns the three-line "Allergy and diet cards" glyph.
- **TOM-41 System states:** the downloading, re-download and storage cards carry a status tile, and Pack frames have the pack header tile. `Home · re-download audio` clips More ways under the tab bar, the same convention as the other Home frames. The mic sheets show a mic tile, and "Allow microphone" lost its glyph.
- **TOM-42 Account access:** `Home · progress restored` has the download status tile, and both Home frames carry the pack mark and the cog tab.
- **TOM-44 Access states:** locked pack rows carry the tile and the wrapping status line, the Quick-Copy row has the copy tile, Pack frames have the header tile, Home cards carry a status tile top-aligned to the first line, the Prices locked frames have the baht set-row lane, and Settings tab bars use the active cog.
- **TOM-45 Core loop:** the Done pack line becomes a card head glyph on the clones (dumbbell for Gym, bowl for Street food). On the Final page, the ordinary-day and nothing-solid Done screens and the welcome back screen got icon-only edits: hand to dumbbell, and the off-library bowl to the library bowl. Journeys are untouched.
- **TOM-46 Price drill:** each set row has a bare 20 baht glyph so set titles share the Street Mode text lane, the "Price sets" label is bare, the divider is inset equally, Free has no trailing check because it has nothing to choose, and the voices line uses the 16 meta mark.
- **TOM-48 First run:** its proposed mapping is now the shared mapping, extended with Packs 4 and 5.

## Copy gap 21 asks the owner to confirm the Pack 4 and Pack 5 icons

Copy "Gaps for the owner" 21 proposes key for Pack 4 and medical bag for Pack 5. Both are drawn muted as Coming soon until the owner confirms them; Pack short names still wait on Copy gap 12.

## The pattern borrows from five iOS references, and five design skills shaped it

All references are iOS screens from Mobbin, with links in the references section of `Pattern · icons · rules and 200%`:

- **Lightyear Settings:** bare monochrome outline glyphs in one lane, one per row, no tiles.
- **Beli Settings:** the glyph lane holds when a row has a title and a subline.
- **Duolingo Courses:** a tile only for a thing you own, so objects read differently from actions. Rejected its coloured flags and fills.
- **Instagram Settings and activity:** leading icon, label and trailing status as three fixed lanes.
- **Uxcel Courses:** rejected, because full-colour illustrated course icons compete with the content.

Skills applied:

- `apple-design`: one icon family, things that look the same behave the same.
- `emil-design-eng`: icons do not animate; they appear with their row.
- `mobile-native`: the tile is never its own target; the whole row is the 44+ target.
- `break-ui` thinking: long pack names, 200% text, empty slots and zero items.
- `design-taste-frontend`: no illustration, so icons stay the only visual.

## Two panel rounds took the design from 8.3 to 8.86

| Round | Version | owner | ux | visual | a11y | adversary | Avg | Gates |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | r1 | 8.4 | 8.4 | 8.3 | 8.6 | 7.8 | 8.3 | 4/4 pass |
| 2 | r2 | 9 | 9 | 8.8 | 8.9 | 8.6 | 8.86 | 4/4 pass |

A polish pass followed round 2: Free Prices check removed, baht in the set-row lane at stroke 2, Done Final welcome-back bowl, 3-line row top-align, locked meta gaps, spec wording, pack header gap 12.

## Two follow-ups go to TOM-63 and Foundations

- **TOM-63:** add a lint that rejects icon SVGs with a token or literal colour on `stroke` or `fill` instead of `currentColor` (play, stop and the tab active variants excepted).
- **Foundations:** check `--muted-foreground` rest tab glyphs at stroke 1.9 for 3:1 contrast on the dark theme background.
