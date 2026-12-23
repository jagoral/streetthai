# Each screen shows one focus and keeps everything else one tap away

StreetThai screens show one focal element and one primary action, and move every other control into a sheet, a menu or an expanding row. A learner at a noisy stall then reads the tone syllables and hits Play without scanning past secondary features. The owner picked this calm direction, modelled on ChatGPT, Gemini and Grok answer screens, for the Phrase Card over five rival directions after an expert panel and three learner personas reviewed them. [Chapter 07 §1C](../../internal-docs/product-vision/07-ux-wireframes-and-core-flows.md#c-phrase-card-one-phrase-in-focus-everything-else-one-tap-away) holds the layout, and the other screens follow the same rule.

## The Phrase Card shows the meaning, the strokes and Play

Slower is the only other control beside Play, because a learner reaches for it while the phrase still sounds. It plays at 0.75x in every Phrase Card until it is tapped again or the app reloads. A tap while the phrase plays changes the speed of the voice and the ball on the spot: starting the clip again would break the phrase, and waiting for the next play would make the tap look broken. The Tip, the voice choice and Show to Local sit in the More sheet. The `Preview Audio` label stays on the card, under the meaning, so a machine voice is never hidden behind a tap. A feature that does not exist gets no button and no row.

## Schibsted Grotesk sets the interface, Noto sets Thai sounds and script

Schibsted Grotesk sets interface text and English meanings: an upright grotesk with open shapes that reads at arm's length, and one that the impeccable overused-font detector does not flag. It runs at weight 400 for text and 500 for emphasis and headings. Weight 600 is reserved for two places: the Sound Spelling tone syllables and the active tab label. Noto Sans sets Sound Spelling at 600, as [chapter 06](../../internal-docs/product-vision/06-thai-phonetics-and-tone-system.md) requires, and Noto Sans Thai Looped sets Thai script. One interface family next to the two Noto families keeps a learner's eye on the syllables. No serif or italic display face is used: italics and condensed serifs are hard to read at arm's length, and the palette avoids the serif-on-cream look ([ADR-0004](0004-brand-palette.md)). The faces live in the `font` and `fontWeight` tokens in [`packages/ui/lib/design-tokens.ts`](../../packages/ui/lib/design-tokens.ts), and `apps/web` self-hosts them through `@fontsource` so they work offline.

## Active states fill instead of drawing outlines

A selected or active control changes its fill. The Slower and recording buttons turn ink, and a selected line turns white. No state draws a 2px ink outline: the owner found those aggressive. Tone syllables have no box at all, also while they play: the ball rides their strokes instead. The active tab gets the `tab-pill` capsule. One ink Play button per screen stays the heaviest object on it, and it is that ball: while it rides, an empty ring keeps its place.

## The default Phrase Card and the dish page show no Thai script

On a Phrase Card the Thai script lives in Show to Local, which shows it at 32px in the More sheet and full screen for the vendor. It is not a small line under the tone syllables ([chapter 08 Stage 1](../../internal-docs/product-vision/08-progressive-reading-path.md#stage-1--speak-first-mvp-default)). All three personas and four of the five reviewers preferred this, because a learner who can't read Thai gets nothing from the line at the stall. The trade-off is less passive exposure to Thai shapes in Stage 1. Show to Local partly makes up for it by showing them at full size.

The dish page follows the same rule: its Thai is only in Show the vendor. That button stands on the page itself, beside Play, and not in a More sheet, because showing the order is half of what the page is for. [Chapter 07 §1D](../../internal-docs/product-vision/07-ux-wireframes-and-core-flows.md#d-dish-page-and-show-the-vendor) holds both layouts.
