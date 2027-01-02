# Harbour Navy is the brand palette

StreetThai's colors come from the Color Hunt "popular" palette Harbour Navy: page white `#F9F7F7`, ice `#DBE2EF`, harbour blue `#3F72AF` and navy ink `#112D4E`. The tokens live in `designTokens.light.color` and `designTokens.dark.color` in [`packages/ui/lib/design-tokens.ts`](../../packages/ui/lib/design-tokens.ts), so the PWA, its manifest and theme-color, and the NitroUI app ([ADR-0002](0002-ui-stack.md)) all read the same hex values. Harbour Navy colors the light theme and the logo tile; the dark theme is near-black. This was the owner's call. The palette keeps the interface cool and calm, so the only warm, saturated color in a learning screen's content is a tone syllable. It also avoids the generic AI-generated look: no beige or cream surfaces, and no serif type ([ADR-0006](0006-one-focus-per-screen.md)).

## Navy ink is primary, and harbour blue is only the focus ring

Navy, not a hue, is `primary`. The Phrase Card draws Play and active fills in ink ([ADR-0006](0006-one-focus-per-screen.md)), so one navy button stays the heaviest object on each screen. Harbour blue `#3F72AF` is used only for the light focus `ring`, because a blue button or link would compete with the low tone. Dark mode is near-black and neutral, not navy: the owner rejected a blue dark theme. Its surfaces carry almost no chroma and step up in lightness (page, card, popover, `muted`), so they read without borders and the tone syllables are the only color in a dark learning screen's content. Its `primary` is a soft white, which plays the role ink plays in light.

| Token | Light | Dark | Role | Contrast |
| :--- | :--- | :--- | :--- | :--- |
| `background` | `#f9f7f7` | `#060607` | Page | - |
| `foreground` | `#112d4e` | `#f1f1f3` | Body text and the mid tone | 13.04 on page / 17.95, 15.08 on card |
| `card`, `popover` | `#ffffff` | `#1c1c1e` (card), `#252526` (popover) | Raised surfaces | - |
| `primary` | `#112d4e` | `#f4f4f6` | Play and active fills, with `primaryForeground` (`#ffffff` / `#060607`) | 13.91 / 18.44 |
| `secondary` | `#dbe2ef` | `#3d3d3f` | Quiet fills and meter tracks, with `foreground` text | 10.69 / 9.61 |
| `muted`, `accent` | `#edf1f7` | `#38383a` | Subtle fills | - |
| `mutedForeground` | `#4a5d78` | `#a9a9af` | Secondary text | 5.92 / 5.00 on `muted` |
| `destructive` | `#ce1212` | `#f97162` | Errors, with `destructiveForeground` (`#ffffff` / `#060607`) | 5.65 / 7.30 |
| `border` | `#dbe2ef` | `#38383a` | Hairlines | - |
| `input` | `#808da2` | `#808086` | Form field borders | 3.15, 3.36 / 5.16, 4.33 on page, card |
| `ring` | `#3f72af` | `#b6b6b9` | Focus ring | 4.64 / 10.01 on page |
| `overlay` | `#112d4e4d` (30%) | `#00000080` (50%) | Sheet and dialog scrim, over a 12px backdrop blur | - |

`designTokensCss` writes camelCase keys in kebab-case, so `color.mutedForeground` becomes `--st-color-muted-foreground`. It declares the light values on `:root` and overrides the ones that differ on `.dark`. `.light` repeats the light side of those, so that a part of a dark page can stay light. Each semantic variable (`--muted-foreground`) points at its `--st-color-*` property in both themes.

## The tab bar glass has its own tokens

The floating tab bar ([chapter 07 §1B](../../internal-docs/product-vision/07-ux-wireframes-and-core-flows.md#b-clean-daily-home-screen-pack-mode-vs-capture-mode-strictly-3-daily-actions)) reads five tokens, so its contrast is checked with the rest of the palette:

| Token | Light | Dark | Role |
| :--- | :--- | :--- | :--- |
| `tabGlass` | `#ffffffd6` (white at 84%) | `#3a3a3ba3` (a light grey at 64%) | Capsule glass, under `backdrop-filter` |
| `tabPill` | `#dbe2ef` | `#ffffff24` (white at 14%) | Active tab capsule |
| `tabInactive` | `#4a5d78` | `#d2d2d5` | Inactive tab label and icon |
| `tabLensCool`, `tabLensWarm` | `#5fa8ff66`, `#ff9a5c66` | same | Colour fringe at the edges of the moving tab lens; gone at rest |

Labels keep AA on the glass over the page: the inactive label reaches 6.66 (light) and 9.89 (dark), and the active `foreground` label reaches 10.69 and 8.49 on its capsule. The backdrop blur softens whatever scrolls under the glass.

## The ground of a talk has a light tint

Under the picture of a talk the page has a light tint of the place, so that one sees at once whose place it is. In the dark theme it stays the plain page.

| Token | Light | Dark | Role |
| :--- | :--- | :--- | :--- |
| `talkDesk` | `#f2eefb` | `#060607` | Ploy's desk |
| `talkStairs` | `#eef7f5` | `#060607` | In front of the Learner's own door |
| `talkStall` | `#fdf1ee` | `#060607` | The food stall |
| `talkRide` | `#f6fadb` | `#060607` | A ride, in the yellow-green of a taxi and not in beige |
| `talkDoor` | `#f0f7e8` | `#060607` | The door of somebody else |
| `answerEdge` | `#7c8aa1` | `#77777d` | The edge of an answer that one can tap. `input` reaches only 2.94 on `talkDesk` |

Text and tones reach 4.5:1 on each of them, and the edge 3:1 on each of them and on a card.

## The logo is the letter ท with a red ball in its ring

The logo is ท, the first consonant of ไทย ("Thai"), drawn with a large open ring head that holds a red ball. Its colors are the Thai flag's navy, red and white, but never the flag's stripes, because Thai law restricts registering the flag as a trademark. This was the owner's call over the full word ไทย: one letter stays bold at 16 px and works without a tile, although someone who can't read Thai connects the word with Thailand more easily.

- **On the app icon,** a white letter stands in a red wave on a navy ink tile (the light `foreground`). The maskable icon draws the letter at 76 of 120 units instead of 88, which keeps it inside the safe circle.
- **Without a tile,** in the rail and beside the name, only the letter and the ball remain. The letter takes the `foreground` color of its theme, and there is never a plate behind it.
- **In one color,** the ball is left out and the ring stays open, because a filled ring no longer reads as Thai. No screen uses this version yet.
- **At 16 px,** the favicon has its own pixel drawing, because the ring and ball blur when the full drawing is scaled that far down.

The red is the `brandRed` token, `#e8273c` in both themes, and only the logo uses it. [`apps/web/src/lib/logo-paths.ts`](../../apps/web/src/lib/logo-paths.ts) holds the letter, ball and wave as SVG paths, which [`LogoMark`](../../apps/web/src/components/logo-mark.tsx) and [`RailLogo`](../../apps/web/src/components/rail-logo.tsx) draw directly and [`apps/web/scripts/pwa-icons.ts`](../../apps/web/scripts/pwa-icons.ts) renders into every icon except the 16 px favicon, whose pixel drawing lives in that script.

## Tone colors mean spoken tone only, and mid is ink

Each tone colors its Sound Spelling syllable and the tone stroke under it, with no box ([chapter 06 §2](../../internal-docs/product-vision/06-thai-phonetics-and-tone-system.md#2-tone-syllables-colour-diacritic-and-tone-stroke-wcag-2x-verified)). Mid uses the ink `foreground`, mirroring the romanization, where mid has no diacritic. A tone color never marks consonant class, a state or the logo. The semantic variable is `--tone-<tone>`, and Tailwind exposes it as `text-tone-<tone>`.

| Tone | Light | Dark |
| :--- | :--- | :--- |
| `mid` | `#112d4e` | `#f1f1f3` |
| `low` | `#384da9` | `#87a9ff` |
| `falling` | `#643404` | `#fbb53f` |
| `high` | `#2a753f` | `#7ae399` |
| `rising` | `#9e478f` | `#da85c9` |

The stroke shows how the voice moves, at its true height, so five shapes at five heights carry the tone without color. The shapes live once, in [`packages/ui/lib/tone-strokes.ts`](../../packages/ui/lib/tone-strokes.ts), as one curve per tone that gives both the SVG path to draw and any point along it. The ball that rides a stroke and the stroke itself therefore cannot drift apart, and the NitroUI app draws the same tones.

## Tests guard the palette

`packages/ui/tests/palette-contrast.test.ts` fails the build when a token change breaks any of these rules.

- **WCAG AA in both themes:** `foreground` must reach 4.5:1 on the page and card. `mutedForeground` must reach 4.5:1 on the page, card and `muted`. Every tone must reach 4.5:1 on the page, card and `muted`. The tab labels must reach 4.5:1 on the glass over the page, and the active label also on its capsule. `input` must reach 3:1 on the page and card. Text and tones must reach 4.5:1 on the ground of a talk, and `answerEdge` 3:1.
- **No beige:** no color or tone may fall in the OKLCH beige band (lightness at least 0.8, chroma 0.012 to 0.09, hue 45 to 110).
- **Tones stay apart for colour-blind learners:** under a Machado 2009 full-severity simulation, measured as OKLab ΔE x100, every tone pair stays at least 11 apart in normal vision. Under protanopia and deuteranopia the floor is 6.5, and under tritanopia it is 4. Pairs whose tone strokes point the same way (low and falling, high and rising) stay at least 10 apart under every vision type.
- **Tones stay clear of interface and error colors:** each marked tone stays at least 16 from ink and at least 10 from `primary`, `secondary` and `ring` (navy, ice and the focus ring). It also stays at least 12 from the error red in normal vision, and 7 under each simulation.

## Consequences

- **A new color starts as a token here:** apps style only through `designTokens`, and `styles.css` resets Tailwind's default palette, so a stock Tailwind hue cannot slip in.
- **The weakest tone pairs lean on the other cues:** light tritan low/high (6.1) and light protan low/rising (6.8) are the closest pairs. Each has strokes that move in opposite directions and different diacritics, which is why chapter 06 never encodes tone by colour alone.
- **Red appears in tone areas only as a filled button with button text,** never as text or an outline next to a tone syllable.
