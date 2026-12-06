# TOM-50 hi-fi Dish page additions and Sound Guide at 390pt

The public dish page `/dishes/pad-kra-pao` gains a polite word control, a Play row with one audio badge, a one-tap "Save card", a 1080x1920 saved card image and a Sound Guide sheet. Every dish frame is a clone of J1.1 Dish page (v3) from Journeys, and the additions are recorded as additions, not a redesign (DoD-8). The frames live in the Paper file "Street Thai" on the page "Cold pages", which TOM-49 also uses. The panel reached an average of 8.82 in round 2, and a polish pass followed before approval.

## The Cold pages band holds these frames

**Band · TOM-50 · Dish page additions** sits under the TOM-49 /prices band.

- **Screens, in flow order:**
  - `Dish page · polite word not picked`
  - `Dish page · tapped before picking`
  - `Dish page · kráp`
  - `Dish page · kâ`
  - `Dish page · preview audio`
  - `Dish page · studio audio`
  - `Dish page · card saved · Android`
  - `About this audio · sheet`
  - `Sound Guide · sheet`
  - `Sound Guide · sheet · marks open`
  - `Saved card · press to save`
  - `Saved card · PNG` (1080x1920)
  - `Saved card · PNG · audit label`
- **Annotations:**
  - `J1.1 · coverage` maps each acceptance item to "shown on J1.1" or the frame that draws it.
  - `Dish page · notes`, `Saved card · notes` and `Sound Guide · notes` hold the rules, references and skills.
  - `Dish page · states` is the DoD-7 table.
- **Fold tags:** small "Fold at 844" tags in the band margin mark where each pinned dish frame's visible area ends.

The acceptance item names `[TFL-Audited Preview Audio]` and `[Studio ✓]` survive only as state names (`preview audio`, `studio audio`). "TFL" never appears in learner copy.

## Every dish clone is pinned to 844 so Save card stays on first view

The additions make the card about 190 taller than J1.1's, so each clone is a fixed 844 frame. The Save actions stay pinned above the browser toolbar, as they are in J1.1, and the content scrolls under them. At 844 the meat and spice options fall below the fold, but "Save card" is always visible.

- **Scroll padding:** the scroll area gets `scroll-padding-bottom` equal to the measured pinned height, so focused content is never hidden under it.
- **Un-pinning:** the Save area becomes static at the end of the content when it would take more than about 25% of the viewport, or at 200% text.
- **One filled button:** "Save card" is the only filled button on the page (DoD-6).

## The polite word is an ending the speaker chooses, never a gender

The control is a full-width two-part radiogroup on a 44 `--secondary` track, set directly above the Thai line with 16 of space before the Thai. Label "Your polite word", helper "The word you end with.", options "kráp" and "kâ". No gender word appears in visible copy, accessible names or notes. The decision is in the TOM-37 Decisions Log, "Dish page additions (TOM-50)".

- **Selected:** J1.1's thumb, `--card` fill with a 1px `--input` edge (3.37:1 against the track, 3.10:1 in dark), and a medium `--foreground` label.
- **Unselected:** no fill and a normal-weight `--muted-foreground` label. Selection is never shown by colour alone.
- **Focus:** a separate 2px `--ring` ring. Arrow keys move focus and check a half.
- **Label:** it stays bare, like its sibling labels "Meat or tofu" and "How spicy?". There is no icon inside the options (TOM-64).
- **Picking swaps three things together:**
  - the last Thai word, ครับ or ค่ะ (the falling ค่ะ, never คะ, because an order is a request)
  - the last Sound Spelling pill
  - the audio clip, one clip per ending
- **Swap behaviour:** the layout height stays fixed, a 150-200 ms cross-fade runs on the swapped words only, and nothing animates under reduced motion. Switching never autoplays and stops any clip that is playing.
- **Storage:** the choice is stored on the device and reused on every dish page. After sign-in the account wins (TOM-42).
- **Prerender:** the page ships the not-picked state with both endings in the HTML. A script sets the stored choice before paint, so there is no layout shift.

## Nothing is preselected, and a tap before picking points at the control

`Dish page · polite word not picked` is the first paint (TOM-48 rule). The Thai line shows without its ending, and a dashed "Pick kráp or kâ" slot sits where the ending goes. There is no badge chip yet, because no clip is chosen.

- **Gated controls:** Play, Save card and Show the vendor use the shared disabled look (`--muted` fill, `--input` edge, `--muted-foreground` label) but stay focusable.
- **After a tap:** a tap on any of them, or on the dashed slot, gives `Dish page · tapped before picking`.
  - Programmatic focus lands on the first radio, kráp.
  - The focus-visible ring is drawn on the whole track, so neither half looks chosen.
  - "Pick your polite word first" with the 16 info glyph replaces the helper in the same line, so nothing moves.
  - The prompt is the radio's description, not a live region. `scrollIntoView` uses `behavior: "auto"` under reduced motion.

## The Play row carries one audio badge, and the badge describes the audio only

Each clone adds a 44 Play in the TOM-64 rest state under the pills, named "Play: Holy basil stir-fry, with kráp". While a clip plays, Play shows the quiet playing state, because Save card is filled on the same screen.

- **Preview chip:** "Preview audio · computer voice" with the info glyph.
- **Studio chip:** "Studio recording" with a decorative check. It shows only when every clip this Play plays is a studio recording.
- **Styling:** the chip has a neutral fill (`--muted`, `--border` edge, `--muted-foreground` text, 5.61:1). It never uses a tone token or a blue seal.
- **About this audio:** the chip is a button with a 44 hit area that opens `About this audio · sheet`, a TOM-40 sheet drawn once for the preview state. It has three text rows: "A computer voice", "Who checked it" ("Checked by a Thai teacher. Studio recordings replace it later.") and "What it is not". On Close, focus returns to the chip.
- **Never claimed:** native, verified, a percentage, safe, a teacher's name, offline, or anything about the Thai text or allergies.

## Save card is one tap, with a path for each platform

The label is "Save card" with the download icon on every platform, because "Save to Photos" is false on Android, desktop and in-app browsers. There is no preview sheet before saving.

- **iOS Safari and the Home Screen app:** `navigator.share` with the file only, with no url, title or text, so the system sheet offers Save Image. The sheet is system UI and is not drawn.
- **Android Chrome and desktop:** a blob download, then the reused TOM-40 toast "Card saved to Downloads", drawn in `Dish page · card saved · Android`.
- **In-app browsers, or a share failure that is not a cancel:** `Saved card · press to save`, a full-screen dialog with "Press and hold the card to save", a Close and "Open in browser" in in-app browsers. The page behind is inert, and on Close focus returns to Save card. A cancel does nothing.
- **Loading:** the PNG for the chosen ending is fetched as soon as a word is picked, or on load when a stored choice exists, so the first tap keeps its user activation. If it is still not ready, the button gets `aria-busy`, a status line says "Card ready. Tap Save card again", and the label becomes "Save card, tap again". That label still starts with "Save card", so Voice Control "Tap Save card" matches.

## The saved card is a portrait image for the vendor, with nothing personal on it

`Saved card · PNG` is 1080x1920 on `--background`, made to fill the learner's screen at the stall.

- **Content, top to bottom:**
  - the English dish name
  - the Thai line, largest (120 on line height 190), with explicit word breaks stored in the dish data
  - the Sound Spelling pills, with padding scaled with the text; these are the only tone colours on the card
  - the chosen options in English
  - Logo D and `[domain]`, which is owner question 10 in Read me first
- **Placement:** the block sits at the optical centre above the footer.
- **Logo D:** cloned from page "Brand". The symbol box is 50 beside the 40 wordmark. The circle fills its box, so this gives the Brand rule of 1.7x the cap height, with a visible gap of one band.
- **Left out:** no name, date, place, account, price, allergy content or "placeholder" text. The "placeholder - not audited" label sits beside the image, never on it.
- **Missing syllables:** the pill row puts kráp straight after prík, because the syllables for เพิ่มไข่ดาว are missing (Copy gap 7). No card, kráp or kâ, is exported until they are filled.
- **Build:** two cards per dish are prebuilt at deploy with Satori, resvg and oxipng, each under 200 KB.
- **Alt text:** English only, for example "Order card: holy basil stir-fry with minced pork, no chili, fried egg on top. Ends with kráp. StreetThai."

## The Sound Guide teaches the five tones by ear and nothing else

`Sound Guide · sheet` opens from J1.1's existing "How to read this" button as a TOM-40 sheet with a visible Close and no "Got it". Without JS the link opens a prerendered `/sound-guide` page, and on Close focus returns to the button.

- **Intro:** "Each box is one sound. Its colour and line show where your voice goes."
- **Five rows, one per tone,** use the Copy · Legend words: maa mid, jàai low, mâi falling, kráp high, mǔu rising. Each row has a 44 Play first, the pill in a fixed lane, the tone name and a plain gesture line such as "starts high, drops".
- **Playing:** the low row shows the TOM-64 quiet playing state and a visible "· Playing" label beside the tone name. One clip plays at a time, and nothing autoplays.
- **The marks:** a collapsed disclosure row with a down chevron. `Sound Guide · sheet · marks open` shows à â á ǎ in `--foreground` with their tone words, then "No mark means mid."
- **Left out:** consonant classes, tone rules, IPA, vowel length and Chao numbers.

## Helper lines on Journeys got a text-only fix

The gendered helper "kráp if you're a man, kâ if you're a woman" is replaced by "The word you end with." on these frames. Nothing else in them changed.

- J1.1 Dish page (v3), J1.2, J1.3, J2.5 and J2.B on Journeys.
- The J1.1 backdrop clone in the TOM-42 "Sign-in sheet · from cold page" on Account & Checkout, fixed by the orchestrator.

## Pattern · icons gained the info glyph

The library on "Shell & Patterns" gains "info", a circle with a lower-case i, on the 24 grid at stroke 2. It is used on the preview chip (16, muted) and on the "What it is not" row of About this audio (20, bare). `Icon pass · index` lists it as a TOM-50 addition, and the library is now 47 glyphs.

## Two exceptions were accepted

- **Logo D navy:** the cloned mark keeps `#172B44` as raw hex, because the file has no navy token and the Brand rules ask for the mark to be cloned, not redrawn. Its red uses `var(--destructive)`, which has the same value.
- **Toast check glyph:** the "Card saved to Downloads" toast has a leading library check, an exception to the TOM-64 "no icon in a toast" rule that the panel asked for.

## Copy gap 24 holds every new string

Copy "Gaps for the owner" 24 asks the Thai reviewer to confirm:

- the ค่ะ version of the dish line
- the full Sound Spelling of the line for both endings
- the word-break points for the saved card

It also lists every new English line for the owner, including the studio wording of About this audio, which is not yet written. All Thai and Sound Spelling in the band is placeholder - not audited.

## Each screen borrows from Mobbin references, and five design skills shaped them

All links are in the notes frames. Every reference is an iOS screen.

- **Polite word:**
  - Borrowed: Strava's map legend (a full-width two-part control right above what it changes) and Woolworths (a quiet track with a white thumb).
  - Borrowed: Wispr Flow (the sample text proves what the choice changes).
  - Rejected: a card list for a two-way choice.
- **Badges:**
  - Borrowed: NYT Cooking (an honesty note beside a variant), Quizlet (a small inline pill with icon and text) and Airbnb (a tap opens a sheet that says what is and is not promised).
  - Rejected: green "Verified" wording and blue seals.
- **Save card:**
  - Borrowed: Polarsteps (a portrait card and a plain toast), Strava Share Club (a small brand mark at the bottom edge) and Medium (the saved toast wording).
  - Rejected: Lovi's preview sheet before saving.
- **Sound Guide:**
  - Borrowed: Atoms (glyph, term and one-line meaning per row), Rover (the real rendered sample), IKEA and Quizlet (a consistent play position).
  - Rejected: "Got it" buttons and Speak's "play all" header.

Skills applied:

- `apple-design`: the control sits directly above the words it changes, and both sheets dismiss the way they arrive.
- `emil-design-eng`: the ending swap is a short cross-fade on the swapped words only, and the chevron turn is 200 ms ease-out.
- `mobile-native`: 44 targets, a 44 hit area on the chip, Web Share instead of a custom sheet, and scroll padding under the pinned Save area.
- `gestures`: both sheets use the TOM-40 sheet, which dismisses on drag distance or velocity.
- `break-ui`: long dish names, long Thai lines and 200% text are noted in every notes frame.

## Two panel rounds took the design from 8.26 to 8.82

| Round | Version | owner | ux | visual | a11y | adversary | Avg | Gates |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | r1 | 8.4 | 8.2 | 8.1 | 8.6 | 8.0 | 8.26 | 6/6 pass |
| 2 | r2 | 8.8 | 9.0 | 8.8 | 8.7 | 8.8 | 8.82 | 6/6 pass |

A polish pass followed round 2. It added the selected-thumb edge and weight, the track focus ring, foreground marks, scroll padding, the Android frame name and toast check, an honest audit label, fold tags outside the frames, the "Playing" label in the text lane, and the "Save card, tap again" label.

## Seven follow-ups go to the owner, product docs, other units and Foundations

- **Owner:** ch.07 §3A keeps composed dish lines on computer voice, so the Studio chip may never apply to a dish line. Decide whether the studio state ships.
- **Product docs:** ch.07 says "Save to Photos works everywhere", which is false on Android, desktop and in-app browsers.
- **TOM-49:** the /muay-thai and /prices pages have no audio badge.
- **First run (TOM-48):** carry a polite word already stored on a dish page into First run, so the learner is not asked twice.
- **TOM-55:** add a polite word row to Settings.
- **Engineering:** add a Satori Thai golden-image build gate, so stacked Thai marks never float or collide on the saved card.
- **Foundations:** add a navy brand token, so the Logo D mark stops carrying raw hex.
