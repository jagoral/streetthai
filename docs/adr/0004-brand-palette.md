# Chili & Charcoal is the brand palette

StreetThai's brand colors come from the Color Hunt palette [Chili & Charcoal](https://colorhunt.co/palette/eeebddce12128100001b1717): cream `#eeebdd`, chili red `#ce1212`, deep red `#810000` and charcoal ink `#1b1717`. Cream, chili red and charcoal live in `designTokens.light.color` and `designTokens.dark.color` in [`packages/ui/lib/design-tokens.ts`](../../packages/ui/lib/design-tokens.ts), so the PWA, its manifest, and the NitroUI app ([ADR-0002](0002-ui-stack.md)) all read the same hex values. Deep red belongs to the brand palette but gets no token until a screen needs it. This was the owner's call. Three reviews (brand, accessibility, Thai market) screened the 240 most popular Color Hunt palettes before the owner decided.

## Red is the only brand hue the tone pills leave free

The tone pills in [chapter 06](../../internal-docs/product-vision/06-thai-phonetics-and-tone-system.md) already use slate, blue, orange, purple and green, and a yellow `Check tone` chip marks auto-generated cards. A brand color from any of those families would make a brand button read as tone meaning. Chili red stays free of all of them in normal vision, keeps the warm cream and ink of the earlier placeholder, and stands apart from the green of Grab, LINE MAN and Duolingo.

The runner-up was a cyan-on-charcoal palette (`08d9d6252a34ff2e63eaeaea`). It scores better against the tones for color-blind users, but it is cold, it does not read as Thai street food, and its cyan needs dark button text because white reaches only 1.76:1.

## Each token has a fixed role and a checked contrast

The Paper Foundations hand-off (TOM-24) set the shadcn/ui semantic roles on this palette. Ink, not red, is `primary`: the Phrase Card draws Play and active fills in ink ([ADR-0006](0006-one-focus-per-screen.md)), so brand red is `destructive` and `chart-1`.

| Token | Light | Dark | Role | Contrast on its surface |
| :--- | :--- | :--- | :--- | :--- |
| `background` | `#eeebdd` | `#1b1717` | Page background | - |
| `foreground` | `#1b1717` | `#eeebdd` | Body text | 14.86:1 |
| `primary` | `#1b1717` | `#eeebdd` | Play and active fills, with `primary-foreground` text | 14.86:1 |
| `mutedForeground` | `#6b5f57` | `#a69e94` | Secondary text and the focus `ring` | 5.61:1 / 5.17:1 on `muted` |
| `destructive` | `#ce1212` | `#f05252` | Brand red, with `destructive-foreground` text | 5.65:1 / 5.11:1 |

Brand-red buttons use white text in light mode (5.65:1 on `#ce1212`) and `#1b1717` ink text in dark mode (5.11:1 on `#f05252`). White on any dark-mode red fails AA. The palette's own `#ce1212` reaches only 3.15:1 on the charcoal, so dark mode uses the lighter `#f05252` instead. Deep red `#810000` has no token yet; the Allergy Card adds one when it needs it.

`designTokensCss` writes camelCase keys in kebab-case, so `color.mutedForeground` becomes `--st-color-muted-foreground`. It declares the light values on `:root` and overrides the same properties on `.dark`, and each shadcn/ui semantic variable (`--muted-foreground`) points at its `--st-color-*` property in both themes.

## Allergy warnings never rely on red alone

With a red brand, red stops meaning danger. Allergy Card warnings therefore carry their own icon and layout, and a red token marks them only together with that icon.

## Brand red and the falling tone collide for color-blind users

Chili red `#ce1212` sits close to the falling-tone border `#C2410C`: CIEDE2000 8.0 in normal vision and 1.2 under a deuteranopia simulation, which reads as the same color. Changing the falling tone's hue does not fix this. Under deuteranopia every warm hue (red, orange, brown, amber, yellow, green) collapses onto one axis, so moving the falling tone away from the red moves it toward the rising-tone green: the best brown found reaches 5.6 against the red but drops to 6.7 against rising green, down from 16.2. The falling tone therefore keeps its chapter 06 orange. Chapter 06 already never encodes tone by color alone, because Sound Spelling diacritics always show and Stage 3 adds pitch icons. Inside tone areas, brand red appears only as a filled button with button text, never as an outline or text color next to a tone pill.
