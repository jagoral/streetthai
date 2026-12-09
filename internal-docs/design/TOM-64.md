# TOM-64 icon pass: one shared icon pattern and the PR 1 retrofit

Every icon in the designed screens comes from one shared glyph library and sits in one of four slots, so a screen can be scanned before it is read. Icons name a thing; they never decorate, never carry Thai and never compete with the one filled button. The pattern lives in the Paper file "Street Thai" on the page "Shell & Patterns", and the retrofit touched [TOM-39](TOM-39.md), [TOM-40](TOM-40.md), [TOM-41](TOM-41.md), [TOM-42](TOM-42.md), [TOM-44](TOM-44.md), [TOM-45](TOM-45.md), [TOM-46](TOM-46.md) and [TOM-48](TOM-48.md). The panel reached an average of 8.86 in round 2, and a polish pass followed before approval.

## Two pattern frames and one index hold the icon system

| Frame | Where | What it holds |
| --- | --- | --- |
| `Pattern · icons` | Shared patterns band | The four slots, spec, token fills, pack mapping, the glyph library and the play states |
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

## The library holds 63 glyphs, and a glyph not drawn there is a defect

TOM-64 started from the icon set already in the file, every glyph found in the PR 1 screens, and extends it only in the same style: a 24 grid, stroke 2, round caps and joins. Each glyph is drawn once in the library on `Pattern · icons` and copied, never redrawn per screen. They are 59 outline glyphs plus the four tab active variants (home, cards, bowl, settings).

Every glyph that was not in the file before TOM-64 is listed here and marked "added by" on its library cell. A later unit that adds a glyph adds a row to this table and to the library, and nothing else.

| Glyph | Added by |
| --- | --- |
| dumbbell, key, medical bag | TOM-64 |
| share, sound off | [TOM-49](TOM-49.md) |
| info | [TOM-50](TOM-50.md) |
| mail, add to home, more | [TOM-54](TOM-54.md) |
| sidebar | [TOM-51](TOM-51.md) |
| transit | [TOM-52](TOM-52.md) |
| sign out, trash, payment card, receipt, document | [TOM-55](TOM-55.md) |
| wrench, laundry (a dial line and one dot, so it does not read as an umlaut at 16) | [TOM-57](TOM-57.md) |
| sparkle (Beta label row and Beta pill), flag (Report a mistake row in More), type (Wrong sound spelling) | [TOM-58](TOM-58.md) |
| sun (hands-free screen-on note row) | [TOM-61](TOM-61.md) |

One composition is not a glyph and adds nothing to the count: the check badge, a `--foreground` disc with the library `check` inside, used only on round toggles such as the [TOM-60](TOM-60.md) Slower toggle. Rows, chips and plan cards use the bare `check` ([TOM-63](TOM-63.md)).

Tab bars are the one named exception. They use the rest glyphs at 22, stroke 1.9, in `--muted-foreground`, and the active tab swaps to its filled variant. Those four variants, play and stop are the only filled glyphs. The settings tab glyph is the cog in every tab bar outside Journeys and the Home direction explorations. Status bar marks, tone shapes and the progress grid are not icons. The 80 hero Play exception on the cold landings is in TOM-49.

## Code colours icons through currentColor because Paper cannot

In code every path is `stroke="currentColor" fill="none"`, and only play, stop and the tab active variants use `fill="currentColor"`. Colour is set once on the tile, row or button, so a muted or disabled row changes only its parent colour. Paper resolves `currentColor` into the inherited token when a frame is written, so every canvas stroke shows a token such as `var(--foreground)` instead. The canvas is the visual source and the currentColor contract is the code source; implementation must not copy the baked tokens.

## Icons stay out of Thai, tones, toasts, headings and most primaries

- Never inside or beside a Thai or Sound Spelling line: phrase rows lead with Play, and the phrase card, review and answer tiles stay text.
- Never on tone pills or tone shapes, and never in a tone, chart or destructive colour, because tone colour means Thai tones.
- The polite word answer options (kráp and kâ) and their Thai lines stay text-only. The TOM-48 First run polite word cards carry the speech bubble as their card head glyph in the tile, from the pack mapping above. A prompt line next to the polite word control may carry the 16 info glyph ([TOM-50](TOM-50.md) "Pick your polite word first").
- No icon in a toast, so "Update ready" stays text. The one exception is a success confirmation toast, which may carry the check glyph (TOM-50 "Card saved to Downloads").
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
- **TOM-48 First run:** its pack and polite word icons are the shared mapping, extended with Packs 4 and 5.

## Every retrofitted frame keeps one filled primary and fits its height

The frames were checked in Paper after the retrofit. Frames that are 844 tall follow the Home convention: content scrolls under the fixed tab bar or the pinned footer, and nothing the frame is about is cut off.

- **TOM-39 Home:** each Home frame has one filled Start review, and review due keeps it above 844.
- **TOM-40 Phrases and Food:** `Phrases · Free`, `Phrases · Pro` and `Pack · Free` have no filled button and `Food · root` has one; all four grow with their content.
- **TOM-41 System states:** the two Home frames and `Review · mic pre-prompt` have one filled button each and fit 844; the Pack status frames and `Review · mic denied` have none, and nothing is clipped.
- **TOM-42 Account access:** `Home · progress restored` and `Home · signed in` have one filled Start review each and fit 844; the toast is the TOM-40 toast, not a button.
- **TOM-44 Access states:** every locked surface, Pass, Trial and Home card frame has at most one filled button and fits its frame.
- **TOM-45 Core loop:** each Done clone and `Clone · J4.4 Review done` has one filled pinned button, and `Clone · J4.1 Home (TOM-39)` has one Start review; all fit 844.
- **TOM-46 Price drill:** `Prices · start` and `Prices · start · Pro` each have one filled Start, the results frames one filled pinned button, and all fit.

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

A polish pass followed round 2. It removed the trailing check from the Free `Prices · start` set row, because Free has nothing to choose, and moved the baht glyph into the set-row lane at stroke 2. It swapped the off-library bowl for the library bowl on the Final welcome back Done screen, and top-aligned the glyph on the three-line "Allergy and diet cards" row. It also set the locked meta gaps (row-gap 2, column-gap 8), tightened the spec wording on `Pattern · icons` and set the pack header tile 12 above the eyebrow.

## Two follow-ups go to TOM-63 and Foundations

- **TOM-63:** add a lint that rejects icon SVGs with a token or literal colour on `stroke` or `fill` instead of `currentColor` (play, stop and the tab active variants excepted).
- **Foundations:** check `--muted-foreground` rest tab glyphs at stroke 1.9 for 3:1 contrast on the dark theme background.
