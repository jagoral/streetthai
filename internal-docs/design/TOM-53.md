# TOM-53 hi-fi Lesson 0 listening quiz at 390

Lesson 0 is an unscored ear check, free forever and outside daily review: 19 cards in two parts, each asking "Which word did you hear?" with two or three tone-pill options. It shows no count, percent, grade, XP, streak or praise anywhere. The frames live in the Paper file "Street Thai" on page "First run". The panel reached an average of 8.70 in round 2, and a polish pass followed before approval.

## The First run page holds one band with thirteen screens

**Band · TOM-53 · Lesson 0** sits under the TOM-52 band. Screens run in one row in flow order, and the annotation row sits underneath. A label above the screens marks every Sound Spelling as "placeholder - not audited".

- **Screens, in flow order:**
  - `Home · Lesson 0 card`
  - `Lesson 0 · start`
  - `Lesson 0 · 2-choice card` (card 4)
  - `Lesson 0 · correct` (card 4)
  - `Lesson 0 · incorrect` (card 1)
  - `Lesson 0 · 3-choice card` (card 7)
  - `Lesson 0 · 3-way stop triplet` (card 8)
  - `Lesson 0 · 3-way stop triplet · answered`
  - `Lesson 0 · break`
  - `Lesson 0 · summary`
  - `Home · Lesson 0 · done`
  - `Lesson 0 · resume`
  - `Lesson 0 · start · Continue`
- **Annotation row:**
  - `Lesson 0 · states`, the DoD-7 table per screen, with insets for state 0 (clip playing), audio failed, Hearing again and the triplet at 320 wide
  - `Lesson 0 · Home card variants`, with Continue mid-part and getting ready
  - `Lesson 0 · notes`, which holds sequence, card mechanics, feedback, storage, accessibility, clones, references and skills

| Frame part | Source (cloned) |
| --- | --- |
| Home frames, Slot B card anatomy | [TOM-39](TOM-39.md) `Home · first-run`, [TOM-41](TOM-41.md) `Home · pack audio downloading` |
| Start screen | [TOM-46](TOM-46.md) `Prices · start` |
| Hero, strips, Next | TOM-46 `Prices · question` / `· correct` / `· wrong` |
| Summary | TOM-46 `Prices · results` |
| Tone pills and pitch shapes | Journeys J5.6 md pills |
| 44 play circle | [TOM-64](TOM-64.md) `Pattern · icons` play states |
| Try again | TOM-41 `Topic · audio failed` |

No glyph was added; every icon is a TOM-64 library copy (close, play, refresh, check, check circle, headphones, chevron, people).

## The quiz runs start, two parts, a break and a summary

```mermaid
flowchart LR
  H[Home card] --> S[start] --> P1[cards 1-10] --> B[break] --> P2[cards 11-19] --> Sum[summary] --> D[Home done card]
  B -- Stop here --> H
  Sum -- Hear these again --> R[re-quiz] --> Sum
  H -- Continue --> SC[start · Continue] --> P1
  SC --> P2
```

- **Counter:** "4 / 19" runs across both parts, as the h1 named "4 of 19". One thin bar has two segments, 10 and 9; the gap after card 10 is the part tick.
- **Break after card 10:** a full screen with "Part 1 done", what Part 2 covers and "9 cards, about 3 min". "Start part 2" is the gesture that plays card 11; "Stop here" goes Home, where the card reads "Continue · Part 2".
- **Close:** the X and system Back close with no confirm, because every answer is saved. The quiz takes one history entry, which cards, the break and the summary replace, and the X replaces it with Home.

## Audio unlocks on Start and only plays after a tap

The Start tap unlocks the one shared AudioContext and sets the audio session to "playback", as [TOM-52](TOM-52.md) does. Start, Start part 2, Continue and Next each call `AudioContext.resume()` synchronously inside the tap, so iOS never blocks the clip.

- **Timing:** focus moves to the hero, named "Play again, 4 of 19", and the clip plays about 700 ms later (the TOM-37 decision). When the activation had no pointer (`event.detail === 0`, a keyboard or screen reader), the wait is about 1.2 s so the announcement finishes first. Input aimed at the hero or options, or focus leaving the hero, cancels the pending play.
- **Never on a cold load:** a reload or cold load on a card plays nothing; the hero reads "Play".
- **State 0:** while the clip plays, the options are aria-disabled, focusable and muted, and the hero carries a quiet static ring. They unlock at the clip's ended event, or at clip duration + 2 s through a watchdog.
- **No Slow:** live rate bends tones and vowel length, which cards 12-19 test.

## One hero and one row rhythm on every card, so nothing moves

Every card uses the TOM-46 80 disc centred, with "Replay" and the voice ("Female voice" on odd cards, "Male voice" on even) on one line under it. Every option row is min-height 80 with 6 padding and 8 apart, holding an 88x68 tone pill, the meaning, a reserved 24 mark slot and a reserved 44 play slot. Because the strip space between hero and options and the Next slot are reserved, three rows plus the strip fit the triplet at 844 and nothing moves when the answer appears.

The male and female studio voices alternate across the cards, so one run covers both voices as ch.07 §2 asks ("across both M & F studio voices"), and "Hearing again" replays each missed pair in the voice it was not heard in.

- **Commit:** press shows on pointer-down (scale 0.97, 100 ms) and the answer commits on click, so moving or scrolling cancels. The TOM-46 double-tap guard of about 400 ms covers the options and Next. There is no Check button.
- **Reflow:** below 360 wide or above 150% text a row becomes two lines, pill with mark and play first and the meaning under it; words wrap only at spaces. Only there may the hero shrink to a 64 disc.

## Every option is playable after the answer, and the wrong pick has no edge

After the answer, the play disc appears in the reserved slot and the whole row becomes one button ("Play gào, old, the right answer"); the disc is visual only, so buttons never nest.

- **Right answer:** 12% `--foreground` over `--background`, a 24 check disc and a medium label.
- **Wrong pick:** a quieter `--secondary` fill and a 24 cross disc, no edge and never red. Dark mode adds an inset 1.5 `--input` shadow, which becomes a `CanvasText` outline under forced colours.
- **Answer marks are 24 discs:** unlike the 16 bare selection check of TOM-52, because they mark an answer, not a selection.
- **Strip:** the TOM-46 strip, "Right" or "Not quite" with one answer line, no auto-advance and no replay of its own; focus moves to it.
- **Cues:** cards 8 and 9 (all one tone) set the initial bold and add "voiced" / "no puff" / "strong puff"; card 15 sets the final bold with "lips close" / "tongue tip" / "back of tongue" (ch.06). Letters are never coloured.

## The summary lists missed pairs without a score

`Lesson 0 · summary` reads "Lesson 0 done", one plain line, then "Pairs to keep an ear on": each missed group with its tones and voice, the words in tone colour with tone names, meanings and play circles. The count appears only on the primary "Hear these again (N)". Done is the text exit and "Take Lesson 0 again" is a muted text button, quieter than Done. Pairs missed on the first answer feed the Receptive Listening pool; right answers write nothing.

- **Hearing again:** the TOM-46 Retry missed model. It re-quizzes the missed pairs in the other voice on the same card frames, with counter "1 / 3" and caption "Hearing again". It returns to the summary; a pair heard right leaves the summary and the Home done card together. X returns to the summary with focus on its heading. It is not scored.
- **Done card:** `Home · Lesson 0 · done` lists the same pairs under "Pairs to keep an ear on.", with no number, for 7 days or until dismissed.

## Resume always goes through start · Continue

One IndexedDB record holds part, card, stage, answers, voices and option order, written on every committed answer. Mid-part the Home card reads "You stopped at card 14 of 19." with "Continue · 14 / 19"; after Stop here it reads "Continue · Part 2". Both open `Lesson 0 · start · Continue`, whose Continue tap is the gesture for the next unanswered card. Copy never promises progress is kept; a lost record shows "not started".

## Clips cache with the first-run audio, and a failure offers Skip

The 84 clips cache with the first-run audio, and "Works offline" shows only after all are confirmed ([TOM-41](TOM-41.md)). If a clip fails, the hero becomes TOM-41 "Try again" in place and a new quiet text button "Skip this card" sits under it; a skipped card is never marked wrong and never feeds the pool.

## Five deviations from TOM-46 are deliberate

- **Strip slots 3 and 4 are dropped:** Lesson 0 is a tone pair with no script, so the strip keeps icon, title and answer line (TOM-46 cloner rule).
- **The voice sits on the hero's label line:** one line under the disc instead of the TOM-46 voice chip, so the triplet fits 844.
- **The whole answered row plays its word:** instead of a separate play button inside each option, which would nest buttons.
- **Non-pointer activation waits 1.2 s:** the 700 ms default would talk over the screen reader.
- **Skip this card is new:** TOM-41 has Try again only; a quiz needs a way past a broken clip.

## Copy gap 28 holds the Lesson 0 strings

The sheet `Copy · Lesson 0` on the Copy page holds the Sound Spelling, Thai and meaning for all 19 cards, copied from ch.07 §2 as placeholders. Copy "Gaps for the owner" 28 lists every new English line and screen-reader name, and asks:

- (a) the Thai audit of all 42 words
- (b) the learner-facing name, drawn as "Lesson 0 · Tune your ear"
- (g) card 19's meaning "you / she", which names a gender
- (h) the bold initial on cards 10, 11 and 14, a proposal not in ch.07

## Each screen borrows from Mobbin references, and five skills shaped it

Links are in `Lesson 0 · notes`. All references are iOS screens.

- **Borrowed:** Babbel "Listen and choose" (stacked word rows under the audio), Amazon Alexa pronunciation (a play per option), Speak's inline banner (a strip above one Continue), Quizlet "5 / 10" (centred counter, hairline bar), Speak "Part 1 of 3 completed" (one check disc and one line), Babbel results (words grouped with a speaker each) and Quizlet "Jump back in" (one resume card).
- **Rejected:** green tints, hollow radios, red "Incorrect", "3/4" hero scores, quit sheets with loss threats and Duolingo's Slow button.

Skills applied:

- `apple-design`: feedback is status, not praise, and the X never asks "are you sure" when nothing is lost.
- `emil-design-eng`: a surface seen 19 times gets no celebration motion; the only motion is the 200 ms strip fade and the press.
- `mobile-native`: 44+ targets, press on pointer-down with commit on click, and Next above the safe area.
- `break-ui` thinking: 200% text, 320 wide (drawn), stacked diacritics, 19 misses and single-voice audio.
- `mobbin:search`: one screen type per query.

## Two panel rounds took the design from 8.08 to 8.70

| Reviewer | r1 | r2 |
| --- | --- | --- |
| owner | 8.6 | 8.8 |
| ux | 8.4 | 8.8 |
| visual | 8.0 | 8.6 |
| a11y | 7.8 | 8.9 |
| adversary | 7.6 | 8.4 |
| average | 8.08 | 8.70 |

A polish pass followed round 2. It gave every card one hero layout and one row rhythm of min 80, set autoplay to 700 ms with 1.2 s for non-pointer activation, routed both resume paths through start · Continue, removed the miss count from the done card and made the retake button quieter than Done.

## Three follow-ups block a shipped Lesson 0

- **Review:** no review screen draws a Receptive Listening card yet, so the pool has no consumer (owner follow-up).
- **Audio:** the 84 studio clips, male and female, arrive later than the thin slice.
- **Copy:** the Thai audit for Copy gap 28.
