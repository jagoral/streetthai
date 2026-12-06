# TOM-57 hi-fi Quick-Copy messages at 390

Quick-Copy gives a Pro learner six ready Thai messages for a chat with a driver, a condo office or a laundry: tap Copy, paste into the chat, done. Each card leads with the English meaning, opens to show the Thai that will be sent, and copies only the Thai in the learner's polite word. The frames live in the Paper file "Street Thai" on the page "Food & Messages". The panel reached an average of 9.02 in round 2, and a polish pass followed before approval.

## The Food & Messages page holds one band with seven screens and four insets

**Band · TOM-57 · Quick-Copy** runs its screens in one row in the order the learner meets them, with the states, notes and insets in a second row.

- **Screens:** `Quick-Copy · entry`, `Quick-Copy · locked`, `Quick-Copy · polite word not picked`, `Quick-Copy · list`, `Quick-Copy · list · expanded`, `Quick-Copy · copied toast`, `Quick-Copy · copy failed`
- **Insets:**
  - `Quick-Copy · list · kráp (inset)`: message 3 open with ครับ
  - `Quick-Copy · all Thai`: all 12 lines, both endings side by side, exactly as they are copied
  - `Quick-Copy · 200% text`: message 3 open at 200%, with the lane rule written beside it
  - `Quick-Copy · offline Play (inset)`: a card whose clip was evicted
- **Annotations:** `Quick-Copy · states` (the DoD-7 table) and `Quick-Copy · notes`

The page header now names the band and lists its rows and insets, and says that dark Quick-Copy is handed to TOM-63. Design-only "844 fold" labels sit beside the tall screens, and small tags above four screens carry the behaviour a still frame cannot show. No frame has a filled primary button (DoD-6): Copy, Play and Share are secondary, and the only `--primary` surface is the toast, which is a status, not a button. All Thai and Sound Spelling carry the label "placeholder - not audited" until the Thai review in Copy gap 31.

Every screen is a clone where a source exists:

| Part | Source (cloned) |
| --- | --- |
| Entry row under Phrases > Your own | `Phrases · Pro` ([TOM-40](TOM-40.md)) with the TOM-64 copy tile |
| Locked row | `Phrases · Quick-Copy locked` ([TOM-44](TOM-44.md)) |
| Top bar with back, toast | [TOM-40](TOM-40.md) patterns |
| kráp/kâ control, prompt and dashed slot | [TOM-50](TOM-50.md) polite word control with the [TOM-52](TOM-52.md) soft selection |
| Gated controls | The [TOM-48](TOM-48.md) shared disabled look |
| Offline Play mark | [TOM-41](TOM-41.md) "Needs a connection" |

## The entry row sits under Phrases > Your own, below the fold

"Quick-Copy messages" sits under My cards with the TOM-64 copy tile, which resolves the provisional TOM-44 placement. Pro and the Free trial get a chevron and the row pushes the screen. Free sees the TOM-44 whole-row lock with "Included with Pro", a tap opens the [TOM-43](TOM-43.md) paywall with the reason "Quick-Copy messages", and after buying the learner lands in `Quick-Copy · list`. A direct URL on Free lands on Phrases with the same paywall open. After a pass or trial ends the row reads Locked, not Paused, because Quick-Copy holds no progress to keep. The row sits below the 844 fold by the TOM-44 placement; a pin near the top of Phrases is left as an owner question. Quick-Copy is not on the Food tab, which never locks, and not in the per-phrase More sheet.

## The text lane is the disclosure button, and Play and Copy are its siblings

Each collapsed card is a soft `--card` surface on cream, 12 apart, with no dividers: a 44 Play, the text lane (situation label with a 16 mark, the English meaning, then "Show Thai" with a chevron at the same x on every card) and a trailing 44 Copy.

- **Semantics:** the text lane is the `<button aria-expanded aria-controls>`. Play and Copy are sibling buttons, never nested inside it. The 12 gaps around Play and Copy belong to their hit areas; a tap anywhere else on the card also toggles.
- **Names:** every name starts with the visible text. The toggle is "Condo repair: AC isn't cold. Could you send a technician?, Show Thai" ("Hide Thai" when open), so it contains all its visible text (WCAG 2.5.3), and aria-expanded still carries the state. Copy is "Copy: <meaning>", Play is "Play: <meaning>" with aria-pressed while playing, and Share is "Share: <meaning>".
- **One open card:** opening a card closes the open one, and scroll is anchored to the tapped card so it and its focus stay put. The reveal is 200 ms of height and opacity, and it appears at once under reduced motion.
- **Bottom padding:** the list ends with padding equal to the toast height plus 16, so the toast never covers the last card.

## The open card shows the Thai and one quiet Sound Spelling line

The open card adds the Thai at `--text-thai-lg`, one Sound Spelling line, Share where `navigator.share` exists, and "Copy sends the Thai only". The Thai shows here because the Thai is what gets sent, the same ADR-0006 exception as Show the vendor.

- **Sound Spelling is one coloured text line, not pills.** It uses the [TOM-40](TOM-40.md) Topic style: tone colour plus the tone mark on every syllable, word syllables joined with "-". The bordered tone pills stay on the phrase card, where the learner studies; here the line only supports reading the Thai aloud. This deviation is logged in the TOM-37 Decisions Log.
- **The Thai is one element.** It is one `lang="th"` element with inline spans and `<wbr>` at the stored segments, never separate blocks, so press-and-hold selection never inserts breaks.
- **Particles bind to their head segment.** The build copies this segment table, and kráp uses the same breaks with ครับ. The copied string keeps the ch.07 §3C spaces: messages 2 and 3 have a real space between the clauses, marked [space] below, which ends the first segment in both endings.

| Message | Segments (kâ) |
| --- | --- |
| 1 Drop-off | วางไว้ / ที่ล็อบบี้ / ได้เลยค่ะ |
| 2 Arriving soon | กำลังลงไปค่ะ[space] / อีก 5 นาที |
| 3 Condo repair | แอร์ไม่เย็นค่ะ[space] / รบกวนส่งช่าง / มาดูหน่อย / ได้ไหมคะ |
| 4 Rent paid | โอนค่าเช่า / เรียบร้อยแล้วค่ะ |
| 5 Laundry check | ซักผ้าเสร็จ / หรือยังคะ |
| 6 Scooter/pickup | พรุ่งนี้ / กี่โมง / สะดวกคะ |

A segment too wide for its line at 200% wraps only at a word break inside it, with the particle joined to its head word by U+2060. No line ever starts with ค่ะ, คะ or ครับ.

## Endings follow [ch.07 §3C](../product-vision/07-ux-wireframes-and-core-flows.md), with one clip per message and ending

kráp uses ครับ everywhere. kâ uses ค่ะ on the statements (1, 2, 4), คะ on the questions (5, 6), and both on message 3. `Quick-Copy · all Thai` proves every line. There are 12 clips, 6 messages times 2 endings, in one voice. There is no minutes edit on message 2, so the clip and the copied text always match.

The polite word control is the TOM-50 control and shares its stored value with Settings · Polite word. The card label "Scooter/pickup" is kept as ch.07 writes it, with a shorter label left as an owner question.

## Copy decides its path inside the tap and copies a clean string

```mermaid
flowchart TD
  Tap["Tap Copy"] --> Word{"Polite word set?"}
  Word -->|"no"| Hold["Open card, hold the copy, focus kráp"]
  Hold -->|"pick by tap or arrow key"| Has
  Word -->|"yes"| Has{"clipboard.writeText exists?"}
  Has -->|"yes"| Write["writeText, no await before it"]
  Has -->|"no"| Exec["Readonly off-screen textarea, setSelectionRange, execCommand copy"]
  Write -->|"resolves"| Done["Copied for 2 s and toast Message copied"]
  Exec -->|"true"| Done
  Write -->|"rejects"| Fail["Card opens, inline failed line takes focus"]
  Exec -->|"false"| Fail
```

- **Synchronous decision:** the path is chosen inside the tap because the user activation is gone after any await. A rejected `writeText` goes straight to the inline line, with no late `execCommand`.
- **Clean source string:** the copied value comes from the message data: the Thai only, with no line breaks, Sound Spelling, brand, link or trailing space.
- **Fixed Copy width:** Copy is a fixed 6.5rem (104 at 100%), wide enough for "Copied" plus the check, so the 2 s swap never rewraps the card. The swap has no transition, because it repeats often.
- **Toast:** the [TOM-40](TOM-40.md) toast "Message copied" shows for 4 s with the check glyph (the TOM-64 success exception), as `role=status`, re-set on every copy. It is the only announcement, and the Copy name stays "Copy: <meaning>" while the label reads "Copied".
- **Failure:** the card opens and "Couldn't copy. Press and hold the Thai to copy it, or use Share." takes focus (`tabindex=-1`), with "or use Share" only where sharing exists. Its focus ring shows only for keyboard. The line goes on the next successful copy, when the card closes, or on leaving the screen. It is never a toast ([TOM-41](TOM-41.md)). A Share `AbortError` is silent.
- **Press feedback:** Copy and Play take `:active` scale(0.97) at 160 ms ease-out, with `user-select: none` and `-webkit-touch-callout: none`; the Thai stays selectable.

## An unset polite word holds the copy until the learner picks

Nothing is copied or played with a guessed ending. A tap on Copy before the polite word is set opens the card, holds that copy, moves focus to the kráp radio and replaces the helper with "Pick your polite word first". The Thai shows as one run with the TOM-50 dashed "Pick kráp or kâ" slot after it.

- **Last tap wins:** several Copy taps before picking keep only the last message. Leaving the screen drops the held copy.
- **Picking completes it:** a pick by tap or by arrow keys on the radio is a fresh user activation, so it completes the held copy through `writeText`, with the check, "Copied" and the toast. The list keeps its scroll position.
- **Gated controls:** Play and Copy use the TOM-48 shared disabled look (`--muted` fill, `--input` edge, `--muted-foreground` label and glyph at 4.5:1 or more), are `aria-disabled` and stay focusable.

## Copy moves under the text at 200% by a container query on the card

The card is the size container (`container-type: inline-size`, with the font size of the meaning text). Copy leaves the top row and becomes a full-width row under the text lane when the card's content width is below `calc(9em + 6.5rem + 68px)`. That is the same test as asking whether the lane left beside Play (44), Copy (6.5rem) and two 12 gaps would be under 9em of the meaning text.

| Text size | Threshold | Card content | Result | Text lane |
| --- | --- | --- | --- | --- |
| 100% | 144 + 104 + 68 = 316 | 326 | Copy stays trailing | 154 (10 above 9em) |
| 200% | 288 + 208 + 68 = 564 | 326 | Copy drops under the lane | 326 - 44 - 12 = 270 |

At 200% the lane is 270, still under the 288 of 9em. That is accepted: 9em only decides whether Copy shares the row, and once Copy has dropped there is no further step, so the English wraps. "Copied" cannot tip the 100% case because Copy has a fixed width. The earlier 10em rule (160) would have pushed Copy down at 100% once Copy became 104. Message 3's English wraps to three lines at 100% and never truncates, and no height is fixed.

## The clips are cached but the offline fallback stays

The 12 clips are cached with the app, but iOS can evict them. When a clip is missing, Play swaps for the TOM-41 crossed-cloud mark with "Needs a connection". Copy and Share keep working offline because the text is local. "Works offline" shows only while all 12 clips are cached, following the TOM-41 badge rule.

## The states table covers six states

`Quick-Copy · states` is the DoD-7 table:

- **Loading:** N/A, because the 6 messages in both endings and their 12 clips ship cached with the app, and the screen renders at once. Entitlement loading belongs to TOM-44: while it is unknown the entry row's trailing slot stays empty and a tap waits, so Pro never sees a false lock.
- **Empty:** N/A, because the set is fixed at 6 messages and the learner cannot add, remove or hide one. A missing polite word is a separate state, not an empty list.
- **Error:** `Quick-Copy · copy failed`, with the inline line described above. A failed clip uses the TOM-41 audio failed state, and Copy still works.
- **Offline:** `Quick-Copy · offline Play (inset)`, described above.
- **Locked:** `Quick-Copy · locked`, the TOM-44 whole-row lock, with the paywall and the landing in the list after buying.
- **Polite word not picked:** `Quick-Copy · polite word not picked`, with the held copy.

## Copy gap 31 holds the strings and eight open questions

Copy "Gaps for the owner" 31 lists all 12 Thai lines with their Sound Spelling, every English UI line and the accessible names. All Thai and Sound Spelling are labelled "placeholder - not audited". It asks:

- (a) a Thai review of all 12 lines and their Sound Spelling, and whether the 12 clips are among the launch clips
- (b) minute variants for message 2 (10, 15 minutes), each adding 2 clips; the fallback is 5 only, with no minutes edit
- (c) renaming "Scooter/pickup" to a shorter label such as "Pickup time"
- (d) the message 2 wording: "Coming down now, 5 minutes" or "5 more minutes"
- (e) whether "Your own" still fits as the section label now that it holds a Pro feature as well as My cards
- (f) confirming the toast "Message copied" and the button label "Copied"
- (g) English meaning 3 drawn as two sentences, where ch.07 uses a semicolon
- (h) rʉ̌ʉ in message 5 at `--text-sound-sm`, whose two ʉ crossbars can run together and read as a strike-through; it needs the Thai reviewer and a check at 1x on a phone, with 0.02em letter-spacing on that syllable as the fallback

## Each screen borrows from Mobbin references, and the design skills shaped it

Links are in `Quick-Copy · notes`. All references are iOS screens.

- **Borrowed:**
  - Gojek quick chat: a glyph on every canned message.
  - Airbnb quick replies: soft rounded cards with a bold title.
  - Google Translate copy: the copy glyph swaps in place to a check.
  - Perplexity text copy: a soft pill toast with a check.
  - Speak phrasebook: Play first, the target line, the meaning below.
  - Google Translate Conversation: two language lines in one surface with a round Play.
- **Rejected:** Goodreads' blocking alert for a copy, Finch's and Yuka's partial teasers (TOM-44 locks the whole row), and Airbnb's inline minutes chip, because the clip could not match the edited text.

Skills applied:

- `apple-design`: the feedback matches the action, an in-place check plus one status toast, and errors sit inline next to their cause.
- `emil-design-eng`: a control used many times a session does not animate its label swap, and press feedback is a 160 ms scale.
- `mobile-native`: no callout or selection on Play and Copy, the Thai stays selectable as the fallback, and the toast sits above `env(safe-area-inset-bottom)`.
- `break-ui` thinking: message 3, 200% text and the unset polite word.

## Two panel rounds took the design from 8.08 to 9.02

| Round | Version | owner | ux | a11y | adversary | visual | Avg |
| --- | --- | --- | --- | --- | --- | --- | --- |
| r1 | r1 | 8.4 | 8.4 | 7.8 | 7.4 | 8.4 | 8.08 |
| r2 | r2 | 9.1 | 9.1 | 9.2 | 8.6 | 9.1 | 9.02 |

The three biggest changes the panel drove:

- **Disclosure semantics:** the round 1 card was a nested-button toggle with a chevron floating after the label. It became a text-lane button with sibling Play and Copy and an in-lane "Show Thai" cue at a fixed x.
- **Copy mechanics:** the copy path is now decided synchronously, a rejected `writeText` goes straight to a touch-friendly inline line with "or use Share", and the copied value is a clean source string.
- **Thai accuracy:** the tones in two lines were corrected (ìik, gìi), `Quick-Copy · all Thai` now proves every ending, and the loud per-word pills became the one Topic-style Sound Spelling line.

A polish pass followed round 2. Gated controls now clone the TOM-48 disabled look instead of 40% opacity, which had left the Copy label near 2.5:1. The 200% wrap binds every particle into its head segment. The wrench, the Hide Thai chevron and "Copy sends the Thai only" came back to the 200% inset. Copy became a fixed 104, with the lane maths restated against the 9em rule.

## Follow-ups go to TOM-63, the Thai review and the build

- **TOM-63 dark pass:** dark comes only from TOM-60 and TOM-63 (DoD-2), so this band draws no dark frame. TOM-63 takes the dark Quick-Copy card and the toast: the card on `--dark-card`, Play and Copy on `--dark-secondary`, the focus ring in `--dark-ring`, the press-and-hold selection tint as a `--dark-ring` mix, Sound Spelling in the `--dark-tone-*` tokens, and the toast on `--dark-primary`. The round 2 a11y readings to keep are muted text at about 5.8:1 and the Thai on the selection tint at about 7.4:1.
- **rʉ̌ʉ check:** message 5's rʉ̌ʉ at `--text-sound-sm` needs a 1x check on a phone and the Thai reviewer (Copy gap 31 h).
- **Clip eviction:** iOS can evict the 12 cached clips. The build keeps the TOM-41 "Needs a connection" fallback on Play and the "Works offline" badge rule, and checks eviction on an installed iPhone.
- **Copy gap 31:** the owner and the Thai reviewer answer (a) to (h), and the 12 lines lose the "placeholder - not audited" label only after the review.
