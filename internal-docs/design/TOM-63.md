# TOM-63 hi-fi dark theme pass, default states, at 390

Forty default screens are drawn in dark by cloning each latest light default and rebinding every colour to its `--dark-*` token, following the [TOM-60](TOM-60.md) rules. The frames live in the Paper file "Street Thai" on the page "Dark theme", in **Band · TOM-63 · Dark defaults** below the TOM-60 band. Round 1 averaged 8.08 and round 2 averaged 8.90, and a polish pass followed before approval.

## The band holds one row per acceptance group, plus an annotation row

Each row has a label frame above it. Every dark frame keeps its light source's height: fit-content with the 844 minimum where light has it, a fixed 844 where light is fixed. "No new layouts" outranks the 844 default, so `Phrases · Free · dark` and `Settings · root · dark` run full length with their tab bars showing.

| Row | Dark frame | Light source (cloned) |
| --- | --- | --- |
| 6 Home and tab bar | `Home · review due · dark`, `Home · nothing due · dark`, `Home · first-run · dark`, `Home · offline · dark` | Same names, page Home ([TOM-39](TOM-39.md)) |
| 6 Home and tab bar | `Tab bar · dark` | `Pattern · tab bar` (Home active variant and the active vs inactive states), page Home |
| 7 Shared patterns | `Pattern · bottom sheet · dark`, `Pattern · toast · dark`, `Pattern · confirm dialog · dark` | The example frames of the same patterns, page Shell & Patterns ([TOM-40](TOM-40.md)) |
| 7 Shared patterns | `Pattern · lock · dark`, `Pattern · limit reached · dark` | Same names, page Account & Checkout ([TOM-44](TOM-44.md)) |
| 8 J1 First visit | `J1.1 · dark`, `J1.2 · dark`, `J1.3 · dark` | J1.1 Dish page from a link (v3), J1.2 and J1.3 Add to Home Screen guide (v3), page Journeys |
| 9 J2 Order street food | `J2.2 · dark`, `J2.3 · dark`, `J2.4 · dark`, `J2.5 · dark`, `J2.6 · dark` | J2.2 Food profile, J2.3 Pick a dish or drink (v3), J2.4 Meat, fish or tofu (v2), J2.5 Your order (v3), J2.6 Show the order full screen (v2), page Journeys |
| 9 J2 Order street food | `J2.6 · allergy variant · dark` | The "order with an allergy" fragment of the J2 storyboard, as an inset |
| 10 J2 side trips | `J2.A Food tips · dark`, `J2.B Drink order · dark` | J2.A Food tips (draft), J2.B Drink order (v3), page Journeys |
| 11 J3 Allergy or diet card | `J3.1 · dark`, `J3.2 · dark` | J3.1 What can't you eat? (v3), J3.2 Show the cook full screen (v2), page Journeys |
| 12 J4 Review and hands-free | `J4.2 · dark`, `J4.3 · dark` | J4.2 Review: try from memory (v3), J4.3 Review: check and rate, page Journeys |
| 12 J4 Review and hands-free | `J4.B1 · dark` | `Hands-free · gaps`, page Core loop ([TOM-61](TOM-61.md)) |
| 13 Done v3 | `Done v3 · ordinary day · dark`, `Done v3 · nothing solid today · dark`, `Done v3 · welcome back · dark` | The three "v3 - merged on A" frames, page Done screen |
| 14 Phrases, account and checkout | `Phrases · Free · dark`, `Sign-in sheet · from paywall · dark`, `Paywall · default · dark`, `Prices · start · dark` | Same names without "· dark" ([TOM-40](TOM-40.md), [TOM-42](TOM-42.md), [TOM-43](TOM-43.md), [TOM-46](TOM-46.md)) |
| 15 First run, onboarding and Lesson 0 | `First run · polite word · dark`, `Onboarding · intro · dark`, `Lesson 0 · start · dark` | Same names, page First run ([TOM-48](TOM-48.md), [TOM-52](TOM-52.md), [TOM-53](TOM-53.md)) |
| 16 Cold pages and dish page | `Muay Thai · landing · dark`, `Dish page · polite word not picked · dark` | Same names, page Cold pages ([TOM-49](TOM-49.md), [TOM-50](TOM-50.md)) |
| 17 Settings and capture | `Settings · root · dark`, `Add a phrase · empty · dark` | Same names ([TOM-55](TOM-55.md), [TOM-58](TOM-58.md)) |
| 18 Annotations | `Dark theme · contrast`, `Dark theme · states` (DoD-7), `Dark theme · notes` | New |

## Decisions come from three TOM-37 entries

The [TOM-37](https://linear.app/tomasz-goral/issue/TOM-37) Decisions Log holds three TOM-63 entries: "dark pass rules", "dark pass, after the round 1 panel" items (a) to (h), and "dark pass, round 2 additions" items (i) to (l). Where a later entry changes an earlier rule, the later one wins.

- **Clone and rebind, never redraw (dark pass rules).** Copy, layout, type and TOM-64 glyphs stay as in light. Surfaces step up for elevation: page `--dark-background`, card, sheet and dialog `--dark-card`, groups and tiles `--dark-secondary`. No shadows, no card borders, cream text that is never pure white.
- **`--dark-destructive` is #F26B6B in Paper (dark pass rules).** It clears 4.5 on every surface, while `--dark-chart-1` stays #F05252, so the two tokens split.
- **Allergy warning is the filled red banner (a).** J3.1, J3.2 and the J2.6 variant use a `--dark-destructive` banner with dark body text and glyph, matching light and the ch.07 §3 red banner. A soft tint would sit only 1.20 off the page, so this rule supersedes the tint bullet in "dark pass rules".
- **Chips follow light parity (b).** Unselected chips have no fill and a 1px `--dark-input` edge. The selected chip is a 12% `--dark-foreground` fill with a check and a medium label, and no edge.
- **Every dark tab bar puts a 12% pill behind the active icon (c).** Home, Phrases and Settings match `Tab bar · dark`. The cog cutout is `--dark-background` at 0.88 fill opacity, because Paper SVG fills reject a nested color-mix.
- **The polite toggle's selected segment is a 12% fill with a medium label (d, l).** The unselected label is muted at normal weight, and both segments keep `role=radio` with `aria-checked`.
- **Paywall plans and rows use the bare check, no radios (e, l).** The selected plan is soft selection plus the bare TOM-64 `check` and a medium name, unselected plans are plain `--dark-card`, and the plans keep `role=radio` with `aria-checked`. J2.4 uses the bare check too; the filled badge is only for round toggles.
- **The disabled buy button loses its ring (dark pass rules).** It is `--dark-muted` with a muted label and `aria-disabled`, a dark-only override of the TOM-37 single disabled treatment.
- **The scrim covers the full frame and the status bar sits above it (f, i).** In the build, theme-color switches to the scrimmed page colour while a sheet or dialog is open, so the status band matches the scrim in a Safari tab and in the installed app. This is the first of the two [TOM-60](TOM-60.md) open-sheet options.
- **Outlines become fills on buttons and cards, and stay edges on chips and form controls (g, k).** The J2.2 allergy row, the J4.3 rate buttons and "Continue with email" are `--dark-secondary` fills with no border. The J2.3 floating dock sits one step up on `--dark-secondary`.
- **The toast sits on `--dark-muted` and the dialog on `--dark-popover` (dark pass rules).** The toast has no border and no cream slab. The dialog is 1.28 off the scrim; the scrim and the centred position define it, and its edge is not a 1.4.11 component boundary.
- **Brand marks are not rebound (dark pass rules).** Logo D keeps `--brand-navy` and its light red on a cream `--dark-foreground` tile. The Google G keeps its four colours on the cream `--dark-primary` button.
- **Defaults and scope (h).** Sign-in is the "from paywall" sheet, TOM-53 is `Lesson 0 · start`, Street Mode is `Prices · start`, multi-screen units get their first screen only, and every dark frame keeps its light source's height.

## Every measured pair clears its floor

The floors are WCAG 4.5:1 for text and 3:1 for non-text and control edges, with 3.75:1 for tone pill borders (ch.06). All ratios are WCAG 2.x relative luminance computed from the Paper token values, and `Dark theme · contrast` holds the full set.

| Pair | Ratio | Floor | Result |
| --- | --- | --- | --- |
| Allergy body and glyph `--dark-destructive-foreground` on the banner | 6.00 | 4.5 | Pass |
| Allergy banner vs `--dark-background` / `--dark-card` | 6.00 / 5.21 | 3.0 | Pass |
| `--dark-destructive` #F26B6B on background / card / secondary | 6.00 / 5.21 / 4.62 | 4.5 | Pass (#F05252 was 5.11 / 4.43 / 3.93) |
| Unselected chip edge `--dark-input` on background / card | 4.03 / 3.49 | 3.0 | Pass |
| Selected chip fill vs background, label on it | 1.37 / 10.85 | 4.5 label | Pass, the check and medium label carry the state |
| Polite toggle selected segment vs track, label on it | 1.41 / 8.12 | 4.5 label | Pass, unselected label 5.17 at normal weight |
| Tone pill mid border on background / card / accent | 4.67 / 4.06 / 4.32 | 3.75 | Pass |
| Tone pill mid border on secondary / 12% over card | 3.60 / 2.89 | 3.75 | Fail, so pills never sit on those surfaces |
| Low, falling, high and rising borders on background / card | 6.73 or higher / 5.84 or higher | 3.75 | Pass |
| Dialog `--dark-popover` vs the scrim (light was 3.11) | 1.28 | none | Kept, the scrim and position define it |
| Toast `--dark-muted` vs background / card | 1.30 / 1.13 | none | Kept, cream text 11.43 and muted text 5.17 on it |

## Some screens are excluded, each with a reason

- **J1 browser variants:** they point at the browser's own controls, which follow the system theme.
- **J5.1 to J5.6:** drawn in [TOM-60](TOM-60.md).
- **J2.1 and J4.1:** these are the TOM-39 Home, covered by `Home · review due · dark`. J4.4 is Done v3, covered by row 13.
- **J2.5 allergy branch:** in light it is the "Have an allergy? Open allergy cards" link row to J3.1, with no screen of its own.
- **Second screens of multi-screen units** (TOM-48 Goal Pack picker, TOM-49 /prices landing, TOM-50 Sound Guide sheet, TOM-53 2-choice card, other sign-in entries): they rebind 1:1 and are listed on `Dark theme · states`.

## Five owner questions, each with a fallback already applied

1. Are token-rebind lines enough for Quick-Copy and the TOM-41 system states, or should they get dark frames? Fallback: no frames.
2. Should the full-screen vendor frames (J2.6, J3.2 and the allergy variant) be forced light for bright street light? Fallback: follow the theme, as J5.5 does.
3. Should the disabled buy button keep the TOM-60 no-ring rule as a dark-only override of TOM-37? Fallback: yes.
4. Are first-screen-only frames enough for TOM-48, TOM-49, TOM-50, TOM-53 and TOM-42? Fallback: yes.
5. Should the installed app's iOS status bar style follow the OS or the in-app toggle (TOM-60 owner question 3)? Fallback: follow the OS.

## Two panel rounds reached 8.90, and a polish pass closed the last blockers

| Round | Version | owner | ux | a11y | adversary | visual | Avg | Gates |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | r1 | 8.3 | 8.3 | 8.6 | 7.6 | 7.6 | 8.08 | 6/6 pass |
| 2 | r2 | 9.1 | 9.0 | 8.9 | 8.6 | 8.9 | 8.90 | 6/6 pass |

A polish pass after r2 closed the a11y toggle and open-sheet blockers and the adversary's log and parity gaps.

## Follow-ups go to the light owners, the code and a real phone

- **Light parity (TOM-37 j):** dark leads here, and light keeps its current form until each item lands.
  - [TOM-39](TOM-39.md): soft pill behind the active tab icon.
  - [TOM-40](TOM-40.md): trailing bare check on the selected sheet row.
  - [TOM-42](TOM-42.md): "Continue with email" as a fill with no outline.
  - [TOM-43](TOM-43.md): paywall plans without radios, with soft selection and the bare check, keeping `role=radio`.
  - J2 owner: the J2.4 bare check, the J2.2 allergy row fill, and the selected chip and polite segment fill.
  - J4 owner: the J4.3 rate buttons as fills.
- **Destructive code ripple:** move `--dark-destructive` to #F26B6B in `packages/ui/lib/design-tokens.ts` and update the existing `.dark` assertion in `design-tokens.test.ts`, alongside the TOM-60 `--dark-tone-mid-border` #75849A ripple.
- **Quick-Copy and TOM-41 system states:** dark by token rebind, no frames, pending owner question 1.
- **Light J5.1 "How to read this":** its hit area is 28pt in light; give it the 44pt hit area TOM-60 used in dark (J5 owner).
- **"Save to Photos" vs "Save card":** J2.5 and J2.B say "Save to Photos" where TOM-50 says "Save card". J1.1 and the TOM-50 dish page also differ in structure; the J1 and J2 owners should re-clone from TOM-50.
- **Blue-grey tone tiles:** the mid tone tiles (`--dark-tone-mid-bg`) read cool against the warm dark surfaces; a token pass in ch.06 and `packages/ui` should warm them or confirm them.
- **Real-phone glare check:** view the coral allergy banner at night on an installed iPhone at low and full brightness before build sign-off.
