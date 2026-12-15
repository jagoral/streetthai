# Harbour Navy is the brand palette

StreetThai's colors come from the Color Hunt "popular" palette Harbour Navy: page white `#F9F7F7`, ice `#DBE2EF`, harbour blue `#3F72AF` and navy ink `#112D4E`. The tokens live in `designTokens.light.color` and `designTokens.dark.color` in [`packages/ui/lib/design-tokens.ts`](../../packages/ui/lib/design-tokens.ts), so the PWA, its manifest and theme-color, and the NitroUI app ([ADR-0002](0002-ui-stack.md)) all read the same hex values. This was the owner's call. The palette keeps the interface cool and calm, so the only warm, saturated color on a learning screen is a tone syllable. It also avoids the generic AI-generated look: no beige or cream surfaces, and no serif type ([ADR-0006](0006-one-focus-per-screen.md)).

## Navy ink is primary, and harbour blue is only the focus ring

Navy, not a hue, is `primary`. The Phrase Card draws Play and active fills in ink ([ADR-0006](0006-one-focus-per-screen.md)), so one navy button stays the heaviest object on each screen. Harbour blue `#3F72AF` is used only for the light focus `ring`, because a blue button or link would compete with the low tone. Dark mode is navy rather than black: the page is the light theme's ink, and cards step up in lightness so they read without borders.

| Token | Light | Dark | Role | Contrast |
| :--- | :--- | :--- | :--- | :--- |
| `background` | `#f9f7f7` | `#112d4e` | Page | - |
| `foreground` | `#112d4e` | `#f9f7f7` | Body text and the mid tone | 13.04 on page / 13.91, 10.82 on card |
| `card`, `popover` | `#ffffff` | `#173a62` | Raised surfaces | - |
| `primary` | `#112d4e` | `#dbe2ef` | Play and active fills, with `primaryForeground` (`#ffffff` / `#112d4e`) | 13.91 / 10.69 |
| `secondary` | `#dbe2ef` | `#24497a` | Quiet fills and meter tracks, with `foreground` text | 10.69 / 8.52 |
| `muted`, `accent` | `#edf1f7` | `#1f4371` (muted), `#143559` (accent) | Subtle fills | - |
| `mutedForeground` | `#4a5d78` | `#a9b8cc` | Secondary text | 5.92 / 4.96 on `muted` |
| `destructive` | `#ce1212` | `#f97162` | Errors, with `destructiveForeground` (`#ffffff` / `#112d4e`) | 5.65 / 5.01 |
| `border` | `#dbe2ef` | `#24497a` | Hairlines | - |
| `input` | `#808da2` | `#7487a8` | Form field borders | 3.15, 3.36 / 3.83, 3.18 on page, card |
| `ring` | `#3f72af` | `#a9b8cc` | Focus ring | 4.64 / 6.90 on page |
| `overlay` | `#112d4e6b` | `#0000008c` | Sheet and dialog scrim | - |

`designTokensCss` writes camelCase keys in kebab-case, so `color.mutedForeground` becomes `--st-color-muted-foreground`. It declares the light values on `:root` and overrides the ones that differ on `.dark`, and each semantic variable (`--muted-foreground`) points at its `--st-color-*` property in both themes.

## The tab bar glass and the playing highlight have their own tokens

The floating tab bar ([chapter 07 §1B](../../internal-docs/product-vision/07-ux-wireframes-and-core-flows.md#b-clean-daily-home-screen-pack-mode-vs-capture-mode-strictly-3-daily-actions)) and the tone-playing highlight read four tokens, so their contrast is checked with the rest of the palette:

| Token | Light | Dark | Role |
| :--- | :--- | :--- | :--- |
| `tabGlass` | `#ffffffd6` (white at 84%) | `#1f4371eb` (`muted` at 92%) | Capsule glass, under `backdrop-filter` |
| `tabPill` | `#dbe2ef` | `#dbe2ef29` (ice at 16%) | Active tab capsule |
| `tabInactive` | `#4a5d78` | `#bac6d6` | Inactive tab label and icon |
| `tonePlaying` | `#e2e8f2` | `#1f4371` | Highlight behind the syllable being spoken |

The glass is opaque enough that labels keep AA over any content that scrolls under it: the inactive label reaches 6.66 (light) and 5.96 (dark) on the glass over the page, and the active `foreground` label reaches 10.69 and 6.52 on its capsule.

## The logo is the low-tone word อีก drawn in one line

The logo writes อีก (`ìik`, "again") as one round-capped stroke: the leg of ก turns at the baseline into an open line pill around the word, broken at the bottom and at the top, where ี rises out of it. It is drawn in the `low` tone because `ìik` is spoken low, so the color still means spoken tone and the mark looks like the app's own tone syllables. It sits straight on the `background` token, `#384da9` on page white and `#72e1fe` on navy, never on a plate and never filled. At 32 px and below, the favicon keeps only ก and the right half of the pill, because ี closes up at that size. [`apps/web/scripts/pwa-icons.ts`](../../apps/web/scripts/pwa-icons.ts) holds the stroke master as SVG paths and renders every PWA icon as the dark `low` mark on a dark `background` tile, 76% of the tile wide, which keeps the maskable icon inside its safe circle.

## Tone colors mean spoken tone only, and mid is ink

Each tone colors its Sound Spelling syllable and the contour sign under it, with no box ([chapter 06 §2](../../internal-docs/product-vision/06-thai-phonetics-and-tone-system.md#2-tone-syllables-colour-diacritic-and-contour-sign-wcag-2x-verified)). Mid uses the ink `foreground`, mirroring the romanization, where mid has no diacritic. A tone color never marks consonant class or a state, and the only brand element drawn in a tone color is the logo, which is itself a low-tone word. The semantic variable is `--tone-<tone>` (Paper calls it `--tone-<tone>-text`), and Tailwind exposes it as `text-tone-<tone>`.

| Tone | Light | Dark |
| :--- | :--- | :--- |
| `mid` | `#112d4e` | `#f9f7f7` |
| `low` | `#384da9` | `#72e1fe` |
| `falling` | `#643404` | `#f2aa55` |
| `high` | `#2a753f` | `#7bce97` |
| `rising` | `#9e478f` | `#e995e4` |

## Tests guard the palette

`packages/ui/tests/palette-contrast.test.ts` fails the build when a token change breaks any of these rules.

- **WCAG AA in both themes:** `foreground` must reach 4.5:1 on the page and card. `mutedForeground` must reach 4.5:1 on the page, card and `muted`. Every tone must reach 4.5:1 on the page, card, `muted` and `tonePlaying`. The tab labels must reach 4.5:1 on the glass over the page, and the active label also on its capsule. `input` must reach 3:1 on the page and card.
- **No beige:** no color or tone may fall in the OKLCH beige band (lightness at least 0.8, chroma 0.012 to 0.09, hue 45 to 110).
- **Tones stay apart for colour-blind learners:** under a Machado 2009 full-severity simulation, measured as OKLab ΔE x100, every tone pair stays at least 11 apart in normal vision. Under protanopia and deuteranopia the floor is 6.5, and under tritanopia it is 4. Pairs whose contour signs point the same way (low and falling, high and rising) stay at least 10 apart under every vision type.
- **Tones stay clear of interface and error colors:** each marked tone stays at least 16 from ink and at least 10 from `primary`, `secondary` and `ring` (navy, ice and the focus ring). It also stays at least 12 from the error red in normal vision, and 7 under each simulation.

## Consequences

- **A new color starts as a token here:** apps style only through `designTokens`, and `styles.css` resets Tailwind's default palette, so a stock Tailwind hue cannot slip in.
- **The weakest tone pairs lean on the other cues:** dark tritan falling/rising (4.4) and dark deutan low/rising (6.9) are the closest pairs. Each has opposite contour signs and different diacritics, which is why chapter 06 never encodes tone by colour alone.
- **Red appears in tone areas only as a filled button with button text,** never as text or an outline next to a tone syllable.
