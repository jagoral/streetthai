# TOM-60 hi-fi dark Phrase Card at 390

The J5 Phrase Card, its three spokes and the Pitch Compare overlay are drawn in dark by cloning the approved light frames and rebinding every colour to its `--dark-*` token. The tone pill floors are measured on the real dark surfaces, which moved `--dark-tone-mid-border` from #64748B to #75849A. The frames live in the Paper file "Street Thai" on the new page "Dark theme". The panel scored an average of 8.50 in round 1, and a polish pass followed before approval.

## The Dark theme page holds one band with one row per acceptance criterion

**Band · TOM-60 · Dark Phrase Card** sits under a page header and leaves room below for the TOM-63 band. Each row has a label frame above it.

| Row | Frame | Light source (cloned) |
| --- | --- | --- |
| AC 1 | `J5.1 · dark` | J5.1 Phrase card (v2), page Journeys |
| AC 1 | `J5.3 · dark` | J5.3 Try from memory (v2), page Journeys |
| AC 1 | `J5.6 · dark` | J5.6 Long phrase variant (v2), page Journeys |
| AC 2 | `J5.2 · dark` | J5.2 The whole exchange (v2), page Journeys |
| AC 2 | `J5.4 · dark` | J5.4 More options sheet (v2), page Journeys |
| AC 2 | `J5.5 · dark` | J5.5 Show it in Thai full screen (new), page Journeys |
| AC 3 | `Pitch Compare · overlay (jàai) · dark` | `Pitch Compare · overlay (jàai)`, page Phrase Card ([TOM-59](TOM-59.md)) |
| AC 4 | `Tone pills · dark · contrast` | Pills cloned from J5.6 and J5.2 |
| Annotations | `Phrase Card · dark · states` (DoD-7) and `Phrase Card · dark · notes` | New |

Every 390 screen is 844 tall and has at most one filled primary. Copy is the light frames' copy, unchanged.

## Clone and rebind, never redraw

Each frame was duplicated straight onto the Dark theme page and every fill, stroke and text colour was rebound to the matching `--dark-*` token (DoD-8). The card size follows the TOM-6 G Phrase Card: each frame is cloned at 390 with no 550px cap. Layout, copy, type tokens and [TOM-64](TOM-64.md) glyphs are the light ones, so a later change to a light J5 frame maps one to one onto its dark twin. The light frames' status bar used raw black marks; the clones use `--dark-foreground`. The page has no raw hex or rgb value and no light colour token.

## Tone pills keep the ch.06 structure

Each pill is a `--dark-tone-*-bg` fill, a `--dark-tone-*-text` label and a 1px `--dark-tone-*-border`, as in [ch.06](../product-vision/06-thai-phonetics-and-tone-system.md). The fill sits only 1.02 to 1.83 off the surface, so the border is the pill's only boundary. Borderless tint-only pills were rejected because they break that structure. Each pill keeps its pitch shape, so tone never rests on colour alone.

## The mid border moved to #75849A because the old floor used the wrong surface

The ch.06 dark floor (3.75:1) was measured on #0F172A, which is not an app surface. On the real surfaces #64748B gave 3.73 on `--dark-background` and 3.24 on `--dark-card`, below the floor. #75849A clears the floor on every surface; its ratios are the mid row of the contrast table below. The Paper token is updated. Code and ch.06 still carry #64748B (see the follow-ups).

## Every tone clears its floors on all three dark surfaces

Floors: the label at least 4.5:1 on its fill (WCAG 1.4.3), the border at least 3.75:1 on the surface (ch.06, above the 3:1 of WCAG 1.4.11), and the chart line at least 3:1 on `--dark-card`. `--dark-accent` is the J5.2 "Your line" and "Your reply" bubble. All values are on `Tone pills · dark · contrast`.

| Tone | Label on fill | Label on bg | Label on card | Label on accent | Border on bg | Border on card | Border on accent | Border on fill | Border on #0F172A |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| mid | 9.85 | 11.97 | 10.39 | 11.06 | 4.67 | 4.06 | 4.32 | 3.85 | 4.70 |
| low | 6.38 | 9.86 | 8.55 | 9.11 | 6.99 | 6.06 | 6.46 | 4.52 | 7.02 |
| falling | 9.28 | 10.54 | 9.14 | 9.74 | 7.85 | 6.81 | 7.26 | 6.92 | 7.89 |
| high | 8.48 | 10.05 | 8.72 | 9.29 | 6.73 | 5.84 | 6.22 | 5.68 | 6.76 |
| rising | 6.38 | 11.66 | 10.12 | 10.78 | 9.25 | 8.02 | 8.54 | 5.06 | 9.29 |

The Pitch Compare native line is the tone border at 3px, so it reads at the "Border on card" values in the table above.

## Elevation is a lighter warm step, never a shadow

Shadows vanish on dark, so depth comes from surface steps: `--dark-background`, then `--dark-card` for the card, dock and sheet, then `--dark-secondary` and `--dark-muted` for tiles and round buttons. Cards have no border. The only hairlines are two inherited from light, both inset and in `--dark-border`: the dock divider under the reply peek (J5.1, J5.4) and the inset footer hairline above the trust row in the J5.4 sheet. Neither is a list divider. Text is `--dark-foreground` warm cream, never pure white, and Sound Spelling stays 500 and Thai 400 as in light.

## Selection is a soft fill plus a check, so Slower ON carries its state

The light J5.2 draws the active Slower toggle as a filled circle. In dark that would make two cream circles next to Play, so it becomes the shared soft selection: 12% `--dark-foreground` over the dock with a small check badge (a `--dark-foreground` disc with a `--dark-card` check, 12.90). The active fill is only 1.25 off the idle `--dark-secondary` fill, so the check and `aria-pressed=true` carry the state, and the dock line still reads "Their question · slower". The small filled speaker mark on the selected question stays `--dark-primary` because it marks the playing line and is not a button.

## Disabled controls lose the ring, overriding the merged consultant brief

Disabled controls (J5.2 Hold: A/B, J5.3 Play) replace the light 40% opacity with a `--dark-muted` fill and a `--dark-muted-foreground` glyph and label (5.17). Override of the merged consultant brief: the 1px `--dark-input` edge was drawn in round 1 and dropped, because four reviewers read it as a hollow outlined button against the owner's "no heavy outlines" rule. `aria-disabled` carries the state, and disabled controls are exempt from WCAG 1.4.11.

## The native band is solid, overriding the merged consultant brief

The Pitch Compare native band is solid `--dark-tone-low-bg`, so it covers the faint 4% mid band as the TOM-59 light rule requires. Override of the merged consultant brief: its 12% tint of the line colour mixed with the mid band underneath. The band sits 1.34 off `--dark-card` and is decorative; the 3px `--dark-tone-low-border` line reads 4.52 on it and 6.06 on the card. The learner line is dashed 2px `--dark-foreground` (12.90) with an end dot, "Native" is `--dark-tone-low-text` (8.55) and "You" is `--dark-foreground`. The listen controls sit on `--dark-card`.

## The sheet is marked by its grabber, Close and radius, and the status bar stays above the scrim

J5.4 puts the `--dark-popover` sheet over `--dark-overlay`. The sheet sits only 1.28 off the scrim, against 3.11 in light, so the grabber, the 44pt Close and the top radius mark it, with no shadow and no edge line. The status bar is drawn un-dimmed above the scrim. J5.5 keeps the vendor panel on `--dark-card` and follows the theme (owner question 2). J5.1 "How to read this" gets an invisible 44pt hit area with no visual change.

## TOM-60 owns the J5 frames and the overlay in dark, and TOM-63 owns the shared states

TOM-60 draws the default state of each frame only. TOM-63 references `J5.4 · dark` for the [TOM-40](TOM-40.md) sheet pattern instead of redrawing it. TOM-63 keeps:

- Quick-Copy and the toast, handed over by [TOM-57](TOM-57.md)
- the tab bar and the dialog
- the destructive colour check
- the TOM-64 tab glyph check
- the dark pass of the [TOM-41](TOM-41.md) system states

`Phrase Card · dark · states` gives each frame its five states with "because" on every N/A:

- **J5.1 and J5.6:** Loading is N/A because the card renders from the local pack store. Empty is N/A because a card always ships with its meaning and pills. Error is TOM-41 `Topic · audio failed`. Offline works with cached audio. Locked is N/A because a card that opens is never locked.
- **J5.3:** Loading and Empty are N/A because practice reads the same local card. Error is the TOM-41 mic states. Offline works because recording stays on the phone. Locked is N/A because the light frame carries no Pro gate.
- **Spokes:** Loading is N/A for the same reason as the card. Empty is N/A because J5.2 opens only from the reply peek. Error is TOM-41 audio failed, and the report flow is [TOM-58](TOM-58.md). Offline works with cached audio. Locked is N/A because the light spokes carry no Pro gate.
- **Pitch Compare overlay:** each non-default state keeps its TOM-59 light frame, rebound to the same tokens: analysing, ready (jàai), no clear pitch with the TOM-41 mic states, works offline, and locked (Free).

## Accessibility holds on every dark surface

- **Text:** `--dark-foreground` is 14.86 on `--dark-background` and 12.90 on `--dark-card`. `--dark-muted-foreground` is 6.72 and 5.83.
- **Chart:** it keeps the TOM-59 text alternative (`role="img"`, with the slope cue as a polite status).
- **Halation:** cream and pastel tones on warm near-black limit glow. The stacked diacritics in kráp and rʉ̌ʉ need a check at 1x on a real phone.
- **Targets and motion:** targets stay 44pt or more. Theme changes ease rather than flash, and dark adds no motion.

## The status bar needs five build decisions

- **theme-color:** one per scheme, each equal to the exact page background (`--background` in light, `--dark-background` in dark), never the card colour.
- **color-scheme:** set `color-scheme: light dark` on the root.
- **In-app toggle:** the pre-hydration script sets theme-color for the in-app theme toggle. Today the meta tags in `__root.tsx` follow only the OS media query.
- **Open sheet:** while a sheet is open, either set theme-color to the scrimmed page colour, or keep the scrim out of the top safe area, so the status bar and the page agree.
- **apple-mobile-web-app-status-bar-style:** `black-translucent` forces white glyphs in both themes, so the style depends on owner question 3. Decide it at build and verify it on an installed iPhone.

## Four owner questions, each drawn with its fallback

1. Keep `--dark-tone-mid-border` at #75849A and measure dark floors on the real surfaces as well as #0F172A? Fallback: done in Paper, with code and ch.06 as a follow-up.
2. Should J5.5 use a forced-light vendor panel in dark, for bright street light? Fallback: follow the theme.
3. Should the status bar follow the in-app theme toggle rather than the OS? Fallback: follow the OS, with the toggle-aware theme-color as a build follow-up.
4. The dark tile fills (violet #3B0764, rust #431407, slate #1E293B) read heavy in long phrases such as J5.6. Fallback: keep the ch.06 tokens. Softer, lower-chroma fills are the owner's call.

## TOM-60 edited the Foundations tone table

On the Foundations page, frame `Foundations · Tone`, the tone-mid row is updated:

- **Dark border value:** now reads #75849A oklch(0.609 0.038 257.9).
- **Dark ratios:** now read the mid row values from the contrast table above (on #0F172A, on `--dark-background` and on `--dark-card`).
- **Notes:** both note paragraphs record the change and say that dark floors are also measured on `--dark-background` and `--dark-card`.

The other four tones' dark ratios already matched the measurements above.

## Each choice borrows from Mobbin references, and three design skills shaped it

All references are iOS screens from Mobbin, with links also in `Phrase Card · dark · notes`:

- [Speak Phrasebook](https://mobbin.com/screens/c4db2350-aff1-4301-a5db-f69df01dbff9): one card a surface step above near-black, with the audio glyph as the only accent.
- [Duolingo chat](https://mobbin.com/screens/e52bc77d-9401-408c-bb79-f6cde9508597): low-alpha tinted panels with colour on the label word only, and a dashed underline as the model for the dashed learner line.
- [Apple Weather averages](https://mobbin.com/screens/7e17d8ea-e44c-4571-b6c2-7482dbb59cae): a solid main series against a dashed comparison line.
- [Spotify More sheet](https://mobbin.com/screens/48a91de7-4f72-4f71-adf8-e7548fce13b4): a sheet lighter than the page with a grabber and no dividers.
- [Suno](https://mobbin.com/screens/dc7e2cec-5911-480e-ac99-a3a86e1396e1): actions grouped in a tile one step higher, as in the J5.4 Show the vendor tile.
- [Insight Timer mixer](https://mobbin.com/screens/082c62ba-3360-44c7-ac22-f8d18811eaf6): a floating dock slab with a neutral big Play.
- [Grok voice](https://mobbin.com/screens/f2d23492-1a9b-482f-a6b4-353299d95f4b): one light primary pill, with every other control a surface step and no borders or shadows.
- [ChatGPT](https://mobbin.com/screens/be5b6790-060a-41f9-a4ff-7064c91603ca): the same single light primary on dark.
- [Instagram audio sheet](https://mobbin.com/screens/7e24f7e9-188f-4772-9d83-c59f0c1b405a): selection as a soft fill one step up, with no side bar.
- [Oura](https://mobbin.com/screens/99d9c512-7df0-43dc-9c22-a788aef585ec): selection as tinted text plus a check.

The consult's +0.01em tracking at 15px and below was rejected because it is not a Foundations type token.

Skills applied:

- `apple-design`: a lighter surface means closer, and dimming to focus is reserved for the modal More sheet. Colours adapt to dark while layout stays the same in both themes. Theme changes ease rather than jump in brightness.
- `mobile-native`: one theme-color per scheme equal to the page background, `color-scheme: light dark`, and the tag updated on the in-app toggle. Safe areas are unchanged from light. The status bar and halation are verified on a real installed iPhone.
- `emil-design-eng`: the unseen details are the rebound status bar marks and a disabled fill instead of opacity. Press feedback and motion are unchanged from light.

## One panel round reached 8.50, and a polish pass fixed the blockers

| Round | owner | ux | a11y | visual | adversary | Avg |
| --- | --- | --- | --- | --- | --- | --- |
| r1 | 8.8 | 8.4 | 8.3 | 8.6 | 8.4 | 8.50 |

Gates: 6/6 pass.

The polish pass after round 1 made these changes:

- **Slower toggle:** gained the check badge and `aria-pressed`.
- **Native band:** became solid `--dark-tone-low-bg`.
- **J5.4 status bar:** now sits above the scrim.
- **How to read this:** got a 44pt hit area.
- **Disabled controls:** lost the ring.
- **Contrast frame:** gained the `--dark-accent` row.
- **States frame:** gave the Pitch Compare entry one line per state.
- **Owner question 4:** added.

## Follow-ups go to the code, TOM-63 and the J5 owner

- **Mid border code ripple:** move `--dark-tone-mid-border` to #75849A in [ch.06](../product-vision/06-thai-phonetics-and-tone-system.md) and in `packages/ui` `design-tokens.ts`. Add the missing `.dark` `--st-tone-mid-border`: today dark inherits the light value, so a dark change would be lost. Move the token test in `packages/ui/tests/design-tokens.test.ts` to measure on `--dark-background` and `--dark-card` as well as #0F172A.
- **TOM-63 destructive:** `--dark-destructive` on `--dark-card` is 4.43, under 4.5. The proposed value is #F26B6B (4.62).
- **TOM-63 selected rows:** `--dark-muted-foreground` on a 12% selection over `--dark-card` is 4.15, so selected rows use `--dark-foreground` text (9.17).
- **Light J5.1 "How to read this":** it has a 28pt hit area in light too; give it 44pt there (TOM-63 or the J5 owner).
- **Check badge:** the Slower check badge is drawn by hand from the library's check-circle geometry. Verify it against the TOM-64 library, or add a check cell there, before build.
