# TOM-45 hi-fi review session and Done states

The review session and the Done screen now have every state the core loop needs, drawn at 390pt on the Paper page "Core loop" in the file "Street Thai". New states sit next to unchanged clones of the Final frames (Journeys J4.1 to J4.4, Done v3), so builders compare a state against its source on one page. The panel converged in round 2 at an average of 9.0.

Since TOM-64, the Done pack line is a card head glyph (dumbbell for Gym, bowl for Street food) on the clones and, as icon-only edits, on the Final page; see `internal-docs/design/TOM-64.md`.

## The Core loop page holds these frames

The review states and the Done states each sit in their own band, and the page header lists every band. `Core loop · index` sits in the band's annotation row and maps every acceptance criterion to its frames.

| Frame | What it holds |
| --- | --- |
| `Clone · J4.1 Home (TOM-39)`, `Clone · J4.2 Review: try from memory`, `Clone · J4.3 Review: check and rate`, `Clone · J4.4 Review done` | Unchanged clones from Journeys (Final) |
| `Clone · Pattern · confirm dialog (TOM-40)` | Unchanged clone from Shell & Patterns |
| `Review · progress` | J4.2 with "Review · 4 of 11" in the top bar, tabular figures |
| `Review · heard passively, still due` | J4.2 plus one muted line: "You heard this hands-free today. Say it from memory to count it." |
| `Review · new phrase` | Before the first play: play is the filled ink button, Next is quiet and aria-disabled |
| `Review · new phrase · after first play` | Next is the one filled button, play drops to outlined |
| `Review · leave confirm` | The TOM-40 dialog over card 6 of 11, non-destructive, with its exception note on the frame |
| `Review · recording states` | Recording in progress and take done (J4.2 lacked both), held and locked captions, the map of the six TOM-41 mic and audio states, recording rules |
| `Review · states`, `Review · notes` | DoD-7 table; session rules, counts, references, design skills |
| `Clone · Done v3 · ordinary day`, `· nothing solid today`, `· welcome back`, `· motion and data` | Unchanged clones from Done screen (Final) |
| `Done · fill-day` | All 30 cells ink, today's two red with a check, caption "Gym is full. All 30 phrases are solid." |
| `Done · two-digit count` | "+12" in tabular figures, twelve today cells, hero accessible name "12 phrases became solid today" |
| `Done · states`, `Done · notes` | DoD-7 table; fill-day, two-digit, worst case, references, design skills |
| `Core loop · index` | AC map, path through the loop, clones and references, small calls |

On both new Done frames the one "placeholder - not audited" pill ends the spelling-tile row and wraps under the tiles when the row is full, so the hero card keeps its Done v3 height and "Try it tonight" clears the pinned buttons at 844. Builders ship the hero meaning as "One more round" without an exclamation mark until Copy gap 18 (b) is answered.

## Six logged decisions fix how a session runs and ends

All three entries are in the TOM-37 Decisions Log: "Review session and Done (TOM-45)", "Review follow-up (TOM-45 round 1)" and "(TOM-45 round 2)".

- **Heard passively stays due.** Hands-free listening writes a log row with no rating, so stability and due date do not change (ch.07 §4C). It never feeds "+N", "practised today", "N left" or Home's "Practised N days this week". "Today" means since the local 4 am rollover.
- **The set is fixed at Start review.** Due cards come first and today's new phrases sit at the end, so the total never grows. "Not yet" returns next session because ts-fsrs runs with `enable_short_term: false`.
- **A new phrase is heard before it can be skipped.** Play is offered, never autoplayed. Next enables when the first play ends, or when TOM-41's audio-failed state shows, so the learner is never stuck. Next is a learning start, not a grade: it writes no rating, schedules the first review for the next session, never opens the leave dialog, is never an "answer" and never feeds "+N" or "practised today".
- **Leaving is not destructive.** The dialog reuses TOM-40's structure with `role="dialog"`, no `--destructive` and no loss line. Keep going is the filled `--primary` button and takes initial focus; Stop for now is a `--secondary` pill. It shows only with one or more graded cards. With 0 graded, Close leaves silently, and the set is kept until the 4 am rollover.
- **Fill-day is the pack grid, never days.** There is no week strip and no next-pack line; per Done v3 the near goal moves to the next unfinished pack from the next day. Free shows 15 cells and "Your 15 free Gym phrases are solid." with no upsell.
- **Focus moves to the card heading.** On every grade, Next or resume, focus goes to the h1 "Card n of 11" (`tabindex="-1"`). Keep going, Escape or a scrim tap return focus there; if Back or the edge swipe opened the dialog, focus returns to Close; after Stop for now it lands on Home's "Continue review".

## One count definition drives every number

`done = graded + started new cards` and `left = N - done`. That `left` value feeds the dialog's "The other {left} wait on Home", Home's "Continue review · {left} left" and the title "n of N" with `n = done + 1`. "Your {graded} answers count" counts graded cards only.

The drawn story is one sequence: 5 graded on card 6 of 11 gives "Your 5 answers count. The other 6 wait on Home.", then Home "Continue review · 6 left", then resume at "Review · 6 of 11". The edge case in the notes is 9 graded with card 10 started by Next, leaving on card 11: "Your 9 answers count. The other 1 waits on Home." The brief's "6 of 11 matches 7 left" was off by one and is not used.

## The mic records on a quick press or a hold

The quick-press lock is an accessibility addition to J4.2's hold model, because without it VoiceOver, switch and tremor users cannot record. It is not a redesign: J4.2's visible dock labels ("Hold: A/B") stay, and "Record yourself" is the accessible name only.

- A press released under about 300 ms locks recording on (`aria-pressed="true"`, "Recording. Tap to stop."). A second tap, the 10 s cap or `pointercancel` stops it, and the cap is announced as "Stopped at 10 seconds".
- A hold of 0.5 s or more records while held ("Recording. Let go to stop."), with `setPointerCapture`. A held take under 0.5 s is dropped quietly; a locked take never is.
- All three dock buttons keep their J4.2 positions and the mic stays under the finger. Recording is ink only (ADR-0006), and the held mic is an ink ring, not a filled button.
- On iOS, stop every MediaStream track after a take, set `-webkit-touch-callout: none` on the mic, play takes back from the Blob type MediaRecorder reports (audio/mp4 on iOS), and decide the pre-prompt from `navigator.permissions`, because a Home Screen app can ask again. State is announced through `aria-pressed` so VoiceOver speech does not land in the take.
- On the new-phrase card the mic is for saying the phrase along with the voice; the take records no grade.

## Copy gap 18 asks five questions, from the new-phrase example to the dock label

Copy "Gaps for the owner" 18 lists every English and screen-reader string on the page and asks:

- (a) Is the new-phrase example, Kru call 4 "ìik yók nʉng" / อีกยกนึง written "One more round", in the Gym pack, and is that English form right? Copy has it in capitals with an exclamation mark.
- (b) Done v3 (Final) shows "One more round!"; confirm dropping the exclamation mark there too.
- (c) Is there a session size cap? Without one, Done can show "+104" and the review title "104 of 128".
- (d) What are the singular and plural forms of the Done caption ("phrase became solid today")?
- (e) Should the visible dock label "Hold: A/B" be renamed (proposal "Record"), now that the mic also locks on a press and A/B compare opens on J4.3? The fallback is to keep it.

## Review and Done borrow from iOS references, and five design skills shaped them

All references are iOS screens from Mobbin, with links in `Review · notes` and `Done · notes`:

- **Review:**
  - Borrowed: Quizlet (plain "n / N" in the top bar), Babbel (word, sound and meaning together), Headspace (a leave confirm that says what is kept), 5 Minute Journal (timer and level beside a fixed stop control) and CapWords (the mic in a fixed slot).
  - Rejected: score pills, red and green tints and loss warnings.
- **Done:**
  - Borrowed: Preply (one large count), Quizlet (replay before leaving) and stoic. (a neutral caption that only describes).
  - Rejected: Calm's seven-day row, because it counts days.

Skills applied:

- `apple-design`: confirm only what needs it, and keep every dock slot where J4.2 put it.
- `emil-design-eng`: no new motion on screens seen many times a session.
- `mobile-native`: `touch-action: none` and `user-select: none` on the mic only.
- `gestures`: pointer capture during a hold, and a stop on `pointerup` or `pointercancel`.
- `break-ui`: worst cases are annotated in both notes frames (3-digit counts, singular forms, 200% text, a 14-syllable phrase).

## Four follow-ups go to the owner, TOM-61, TOM-40 and Foundations

- **Session size cap.** The owner decides whether a set has a maximum (Copy gap 18 c).
- **Hands-free play rule (TOM-61).** Hands-free should play due cards when any are due, otherwise solid phrases.
- **TOM-40 dialog spec.** `Pattern · confirm dialog` should gain a note for the non-destructive variant drawn here.
- **Dock caption token.** The J4.2 dock caption uses a raw 13px/18px size inherited from Journeys; Foundations has no token for it yet.

## Two panel rounds took the design from 8.44 to 9.0

| Round | Version | owner | visual | ux | a11y | adversary | Avg | Gates |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | r1 | 8.4 | 8.6 | 8.6 | 8.2 | 8.4 | 8.44 | 10/10 pass |
| 2 | r2 | 9.1 | 9.1 | 9.1 | 9.1 | 8.6 | 9 | 10/10 pass |

Bar: avg 8.5, floor 8.0. The round-2 polish was verified by gates before approval.
