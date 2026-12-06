# TOM-46 hi-fi Price drill and Street Mode at 390pt

The Price drill is a recognition drill outside FSRS: the learner hears a vendor say a price, taps one of four "฿120" tiles, reads an inline strip and taps Next. It also owns the app's shared answer and feedback pattern, which TOM-49 (Prices quiz page) and TOM-53 (Lesson 0) clone. The frames live in the Paper file "Street Thai" on the page "Price drill", in five group artboards in its own band (the page header lists every band). The panel reached an average of 8.96 in round 2.

Since TOM-64, each set row has a bare 20 baht glyph in the Street Mode text lane, the "Price sets" label is bare, and Free has no trailing check; see `internal-docs/design/TOM-64.md`.

## The Price drill page holds these frames

**Group · Start and entry:** `Prices · start`, `Prices · start · Pro`, `Annotation · Home Practise prices opens Prices · start`, `Start and entry · notes`.

**Group · Drill:** `Prices · question`, `Prices · correct`, `Prices · wrong`, `Drill · notes`.

**Group · Results:** `Prices · results`, `Prices · results · all right`, `Results · notes`.

**Group · Street Mode:** `Prices · Street Mode on`, `Prices · Street Mode sheet` (with the variant "after a failed save"), `Street Mode · notes`.

**Group · Pattern:** `Pattern · answer and feedback`, with sections A · Choice buttons, B · Tile states, C · Feedback strips, D · Results anatomy, Spec and References.

**Annotations (in the band's annotation row):** `Prices · index` maps every acceptance criterion to its frames, and `Prices · states` is the DoD-7 table for each screen.

`Prices · start` is a clone of TOM-44's `Street Mode · locked` surface and carries TOM-44's locked "Prices 16 to 30" row on Free, so there is no item-16 screen. On the page "Account & Checkout", TOM-44's `Prices · 16-30 locked` and `Street Mode · locked` now hold a link slot "See Price drill › Prices · start", marked "(updated by TOM-46)".

## A tap commits, and the drill is one fixed set of 15

The decisions are logged in the TOM-37 Decisions Log as "Price drill (TOM-46)", "Answer and feedback pattern (TOM-46 round 1)" and "Price drill follow-up (TOM-46 round 2)".

- **Tiles before text.** Four tiles in a 2x2 grid show Arabic numerals with tabular figures ("฿120", "฿1,200"). No Thai or Sound Spelling appears before the answer, because the drill tests the ear. A tap commits, so there is no Check button.
- **Sets.** Free is one fixed set of 15 shared with /prices; Pro adds prices 16 to 30. Voices alternate male and female in a set order, shown as a text label ("Female voice"), never colour.
- **Start unlocks audio.** The start screen holds the one "Start" tap, which unlocks the shared iOS AudioContext, plus the Street Mode row.
- **Replay only, no Slow.** Replay is unlimited at normal speed and stays live after the answer. There is no Slow control, because live playbackRate changes bend Thai tones.
- **Results are a count.** "13 of 15 heard right", never a percent, grade or praise word. Missed prices come first, each playable, and "Retry missed (2)" replays only the misses in the other voice. Results have no top Close: Done is the one exit.
- **"Last time: 11 of 15"** is a quiet, phone-only count for the set just run. It is hidden on the first run and shown only for a set the learner can open. It is not content progress, so "Prices 16 to 30" stays Locked (never Paused) after a pass ends, and its old count is never shown.

## Feedback is monochrome because tone colours mean Thai tones

Tone tokens (`--tone-*`) are reserved for Thai tones and never mark right or wrong, because orange already means "falling tone" on Sound Spelling. The right answer always carries the strongest mark and the wrong pick is quieter:

| State | Mark |
| --- | --- |
| Right and right-revealed | solid 2px `--foreground` border and a check on `--card` |
| Chosen-wrong | `--secondary` fill, 1.5px `--input` border, a cross |
| Idle | 1px `--input` border |
| Waiting (state 0) and disabled | `--muted-foreground` text |

The strip title is "Right" or "Not quite", never "Wrong". Thai lives behind "Show what was said", which expands to the vendor's whole line with Thai at `--text-thai-lg`, so Thai is never shown at 16px.

## TOM-49 and TOM-53 clone one answer and feedback pattern

`Pattern · answer and feedback` is the source to clone. Its Spec block holds the rules; the points below are the ones a cloner most often breaks.

**Behaviour:**

- Options are plain buttons inside `role=group` with `aria-labelledby` on the visible question, never a radiogroup, because one tap commits.
- Tiles start in state 0 (aria-disabled, focusable, muted) while the clip plays, with a quiet ring around Replay. They enable at the clip's `ended` event or when TOM-41's audio-failed state shows, never on a timer, so Bluetooth latency cannot shorten listening time.
- After the answer every option is aria-disabled but focusable and gains "your answer", "correct answer" or both.
- Input guard: the tile's pointer-up swallows the next tap, and Next ignores taps for about 400 ms after the strip appears, so a double tap never skips a question.
- On Start and every Next, focus moves to the h1 "n of 15" (tabindex -1) and the clip waits about 700 ms, so VoiceOver finishes reading first.

**Strip:**

- The strip sits in the space between Replay and the options, on the 16 gutter, never in a sheet over them.
- Focus moves to the strip. It has its own screen-reader string ("Not quite. You picked 14 baht. It was 40 baht.") and no extra live region.
- Slots, top to bottom: icon and title, answer line, optional Sound Spelling, optional "Show what was said". Slots 1 and 2 are always present; a word answer with no script drops slots 3 and 4 ("You picked Not spicy. It was A little spicy.").
- No auto-advance, and feedback never plays audio by itself.

**Motion:** travel is 0. Next's slot is reserved under the options from the start of every question, so the options never move under the finger. On answer, Next appears in that slot and the strip fades in (opacity, 200 ms `cubic-bezier(0.23, 1, 0.32, 1)`). Press is `scale(0.97)` on pointer-down for 100 ms. Reduced motion is an instant swap, and nothing ever shakes.

**Cloner rules:**

- (a) Any screen that clones the wrong strip keeps a live Replay after the answer, because the strip has no replay of its own.
- (b) Right and wrong strips look alike apart from the icon and words; never bring back a tint.
- (c) The strip shows Sound Spelling only, with Thai behind "Show what was said".

## Street Mode is one Pro switch with an opt-out for the noise

Street Mode adds an ambient bed at about -18 dB that ducks a further 6 dB under each clip, plus pre-rendered, pitch-kept 1.15x clips. It never uses live playbackRate. The bed and clips share one AudioContext, so the silent switch mutes both.

- **One switch.** "Street Mode" lives on `Prices · start · Pro` and as the first row ("Turn on") of the sheet. Inside the sheet, "Street sound" turns off the noise and keeps only the speed, for hard-of-hearing learners.
- **The header pill** "Street Mode · 1.15x" opens the sheet and shows a wave indicator (accessible name "Street sound on") only while the noise is on.
- **On Free** the row is TOM-44's locked feature row, and the pill never appears.
- **Offline follows TOM-37.** The switch is never disabled ahead of time. Turning it on starts saving the bed and the 1.15x set (about 2 MB). Only after the request fails or times out (about 8 s) does it turn back off, with TOM-41's inline "Needs a connection". "Works offline" on Prices · start appears only when the drill audio is cached.

## Copy gap 17 waits on every price, its Sound Spelling and its voices

The Copy page has no price copy, so every price, Sound Spelling and Thai line is a placeholder labelled "placeholder - not audited". Copy "Gaps for the owner" 17 lists every English and screen-reader string drawn on the page, and asks:

- (a) the Free 15-price set (TFL pick, shared with /prices) and Pro prices 16 to 30, with sound-alike distractors (2/3, 4/10, 14/40, 15/50);
- (b) the Sound Spelling and Thai for every price and for the confusable pairs;
- (c) the vendor carrier lines behind each clip, shown by "Show what was said";
- (d) whether the thin slice ships one preview voice (the voice label hides) or studio male and female;
- (e) owner follow-ups: the ch.05 weekly challenge contradiction, and the /prices share card's "13/15" count.

## Each group borrows from iOS references, and five design skills shaped them

All references are iOS screens from Mobbin, with links in each group's notes frame:

- **Start and entry:** borrowed Udemy (title, meta line and one full-width Start), Liven (what happens plus a time estimate) and Insight Timer (locked rows keep their titles, via TOM-44); rejected Revolut's full-card illustration with no hint of length.
- **Drill:**
  - Borrowed: Duolingo (one large replay over a 2x2 grid), Duolingo ABC (big tiles in the thumb zone), Speak (a strip above one Continue that stays put), Preply (a thin progress bar, no Check step) and Vocabulary (muted palette, one plain answer line).
  - Rejected: saturated tiles, energy meters, mascots, red tints and a second replay inside feedback.
- **Results:**
  - Borrowed: Babbel (a plain count, missed first), Duolingo (a count heading and one action for the misses), Quizlet ("N of M" as plain words) and Revolut (a calm retry tone).
  - Rejected: Close as the only action, points on buttons and gradients.
- **Street Mode:**
  - Borrowed: Waking Up (ambience as a secondary control), Numo (a sound switch row in a short sheet), X (a switch with one plain line) and Spotify (current speed as a text label).
  - Rejected: sound pickers, volume sliders and fine speed sliders.

Skills applied:

- `apple-design`: respond on pointer-down, feedback as status not praise, and one primary that changes job by state.
- `emil-design-eng`: no celebration motion on a surface seen 15 times a run. The only motion is the 200 ms strip fade, and the sheet uses TOM-40's 500 ms curve.
- `mobile-native`: 44+ targets, `touch-action: manipulation`, and Next pinned above the safe area.
- `gestures`: no swipe-to-answer, and the sheet dismisses on distance or velocity, never drag-only.
- `break-ui`: 5-digit prices, 15 misses, 200% text and single-voice audio are annotated in every group.

## Two panel rounds took the design from 8.24 to 8.96

| Round | Version | owner | ux | visual | a11y | adversary | Avg | Gates |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | r1 | 8.3 | 8.4 | 7.8 | 8.4 | 8.3 | 8.24 | 9/9 pass |
| 2 | r2 | 9 | 9.1 | 8.8 | 9.1 | 8.8 | 8.96 | 11/11 pass |

The round-2 polish was verified by gates before approval: no tabular figures on the hero numbers, strips on the 16 gutter, a reserved Next slot, "Not quite", "Turn on", the chosen-wrong border and the Replay ring. The gates found no raw hex, no em dash, no `--tone-*` in feedback, and no XP, streak or percent score.

## Four follow-ups cover tokens, a TOM-44 layer, slow clips and ch.05

- **Foundations tokens.** Foundations has no success, warning or display-size token. The results hero numeral uses `calc(var(--text-sound-lg) * 2 - var(--space-2))` until a display token exists.
- **TOM-44 Capture placeholder layer.** TOM-44's Capture frame still has a layer named "Placeholder · drill (later: TOM-46)", which belongs to TOM-44 and should be renamed or removed there.
- **Pre-rendered slow clips.** A Slow control needs slow clips rendered in the studio with pitch kept, because live rate change bends tones.
- **ch.05 weekly challenge.** ch.05 makes the free weekly challenge depend on Street Mode, which is Pro. The owner must resolve this before TOM-61.
