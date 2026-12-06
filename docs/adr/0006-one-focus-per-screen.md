# Each screen shows one focus and keeps everything else one tap away

StreetThai screens show one focal element and one primary action, and move every other control into a sheet, a menu or an expanding row. A learner at a noisy stall then reads the tone pills and hits Play without scanning past secondary features. The owner picked this calm direction, modelled on ChatGPT, Gemini and Grok answer screens, for the Phrase Card over five rival directions after an expert panel and three learner personas reviewed them. [Chapter 07 §1C](../../internal-docs/product-vision/07-ux-wireframes-and-core-flows.md#c-phrase-card-one-phrase-in-focus-everything-else-one-tap-away) holds the layout, and the other screens follow the same rule.

## Geist sets the interface, Noto sets Thai sounds and script

Geist, upright at weight 400-500, sets interface text and English meanings. Noto Sans sets Sound Spelling, as [chapter 06](../../internal-docs/product-vision/06-thai-phonetics-and-tone-system.md) requires, and Noto Sans Thai Looped sets Thai script. One interface family next to the two Noto families keeps a learner's eye on the syllables. The owner rejected Instrument Serif: italics and condensed serifs are hard to read at arm's length. These faces replace the placeholder `font` tokens in [`packages/ui/lib/design-tokens.ts`](../../packages/ui/lib/design-tokens.ts).

## Active states fill instead of drawing outlines

A selected or active control changes its fill. The 0.75x and recording buttons turn ink, and a selected line turns white. No state draws a 2px ink outline: the owner found those aggressive. The only borders are the 1px tone-pill borders from chapter 06, which keep their 3:1 contrast. One ink Play button per screen stays the heaviest object on it.

## The default Phrase Card shows no Thai script

The Thai script lives in Show the vendor, which shows it at 32px in the More sheet and full screen for the vendor. It is not a small line under the tone pills ([chapter 08 Stage 1](../../internal-docs/product-vision/08-progressive-reading-path.md#stage-1--speak-first-mvp-default)). All three personas and four of the five reviewers preferred this, because a learner who can't read Thai gets nothing from the line at the stall. The trade-off is less passive exposure to Thai shapes in Stage 1. Show the vendor partly makes up for it by showing them at full size.
