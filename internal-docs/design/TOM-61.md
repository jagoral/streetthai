# TOM-61 mid-fi Home capture mode, weekly challenges and hands-free additions at 390

On Pro Home in capture mode, the Capture card is the only card under Start review. The weekly challenge becomes a "More ways" row, and Pack 4 takes the Practise prices row. Free Home has no Capture card, so it keeps the challenge as a card. Hands-free moves both timing settings off the player into one Timing row and sheet, so every player frame fits 844 with the dock pinned. The frames live in the Paper file "Street Thai" on the page "Core loop", in **Band · TOM-61 · Capture mode and challenges**. The panel reached an average of 8.84 in round 2, and a polish pass followed before approval.

## The band holds one row per acceptance criterion

Each row has a label frame above it. Every phone frame is 390 by 844 with the tab bar or the dock pinned, and Start review, I did it or Pause is the one filled control.

| Row | Frame | What it shows |
| --- | --- | --- |
| AC 1 | `Home · capture mode` | Pro, 3 of 5 saved. Capture card under Start review, then the More ways rows |
| AC 1 | `Home · capture mode · week start` | "Save 5 real phrases this week" with 5 empty dots and a dish tip |
| AC 1 | `Home · capture mode · week done` | "This week: 5 of 5 phrases saved" and "Save more any time" |
| AC 1 | `Home · capture mode · scrolled` | The lower part of the screen at week done: the challenge row done, Pack 4 Coming soon |
| AC 1 | `Home · capture mode · Pack 4` | The same view scrolled down, after Pack 4 is released |
| AC 1 | `Home · weekly challenge · Free` | Free Home with the challenge card under Start review (a clone of the [TOM-44](TOM-44.md) `Home · hands-free locked`) |
| AC 1 | `Home · weekly challenge · done` | Free Home with the card showing a check and "Done this week" |
| AC 2 | `Weekly challenge · W1` | Challenge 1 of 12, "Order a dish your way", three example cards, I did it |
| AC 2 | `Weekly challenge · done` | Eyebrow, title, line, then the "Done this week" status card, with a quiet Undo |
| AC 3 | `Hands-free · gaps` | The J4.B1 player with one Timing row |
| AC 3 | `Hands-free · screen-on` | The Gate 2 fallback note row |
| AC 3 | `Hands-free · timing sheet` | Pause and repeat choices on white cards |
| AC 3 | `Hands-free · 200% text` | The title shortened to "Hands-free" and the content scrolling under the pinned dock |
| AC 3 | `Hands-free · nothing to play` | Nothing left to play, or audio evicted |
| AC 3 | `Hands-free · nothing to play · paused pack` | Every started phrase is in a paused pack |
| AC 3 | `Hands-free · queue done` | "That's all 11 phrases", Back to Home and a secondary Play again |
| AC 3 | `Hands-free · locked` | A reference card pointing at the TOM-44 locked state |
| Annotations | `Capture mode · states` (DoD-7) and `Capture mode · notes` | New |

Journeys step B1 gains a note under J4.B1 that points at this band. J4.B1 itself is not restyled. The TOM-44 placeholder `Capture · Weekly Capture locked` also points here.

## Only the Capture card sits under Start review on Pro Home

The placement follows the ch.07 §1B wireframe and the TOM-37 Decisions Log entries for TOM-61 (Capture placement, and one card under Start review). In capture mode, Pro Home shows Start review, then the Capture card, then More ways. More ways lists Listen hands-free, Order street food, Weekly challenge and Pack 4. A second equal card between the primary button and the rows would break the [TOM-39](TOM-39.md) rule of one card above the rows, so the challenge becomes a chevron row. Its title is "Weekly challenge" and its meta is "Order a dish your way". In a done week the chevron becomes a check and the meta reads "Done this week". Pack 4 replaces Practise prices: it is a muted "Coming soon" row before M7, with no chevron, no focus and no button role, then a chevron row for Pro, the trial and Early Access. No Add a phrase row shows while the Capture card is there, because the card is the entry.

Free Home has no Capture card and no upsell ([TOM-44](TOM-44.md)), so the challenge keeps its card in Slot B under Start review for the whole week. The card line is "Order a dish your way: 2 changes, like no chili", because "2 changes" alone read as money. Practise prices stays in More ways on Free.

## The Capture card counts phrases, never days

Capture is Pro from Day 45, counted from the first finished card, and resets silently on Monday at 4 am local. Only a finished card counts, so a capture queued offline ([TOM-58](TOM-58.md)) never makes the count go down. The card uses the [TOM-53](TOM-53.md) slot-card anatomy and is one button that opens Add a phrase.

- **Week start:** the title is "Save 5 real phrases this week", never "0 of 5", as logged in TOM-37 with the timing decision. The tip "Start with tonight's order, like "fried rice, no chili"" is an owner pick outside the ch.07 prompts.
- **During the week:** "This week: 3 of 5 phrases saved", with non-breaking spaces so "3 of 5" never splits across lines. The line rotates through the ch.07 prompts, such as "What did your Kru say today?".
- **Week done:** "This week: 5 of 5 phrases saved" and "Save more any time". The card stays. Above 5 the title reads "This week: 7 phrases saved".
- **Dots:** 5 dots on one grey scale, `aria-hidden` because the title carries the count. An open dot is 6% `--foreground` with a 1px `--border` ring. A saved dot is 12% `--foreground` with a check.

There is no missed state, streak or praise anywhere.

## The weekly challenge is free and self-reported

`Weekly challenge · W1` shows the eyebrow "Challenge 1 of 12", the h1 "Order a dish your way" (ch.07 §4B says "2 modifiers", which is banned learner-facing), one line, and three [TOM-57](TOM-57.md) soft example cards. Each card has a 44 Play sibling button named "Play: No chili" and so on, Sound Spelling pills, then the English. The content is plain text with no expand toggle. Thai stays behind Show the vendor on the phrase card ([ADR-0006](../../docs/adr/0006-one-focus-per-screen.md)). I did it is the one filled primary. One tap marks the week done with no confirm, because Undo reverses it.

The done screen keeps the order eyebrow, title, line, then a white status card: a check, "Done this week" and "Next challenge on Monday". The `role=status` region exists from page load and its text is inserted once after I did it, so it is announced once and never on a re-render or revisit. Focus moves to the status card, and Undo returns focus to I did it. An unfinished week rolls into the next challenge silently on Monday.

## Both timing settings live in one Timing sheet

The TOM-37 Decisions Log entry for hands-free timing moves the existing pause control and the new repeat gap off the player. It keeps the Previous/Pause/Next dock above the 844 fold. The player now shows one row: a sliders glyph, "Timing", "3 s pause · 2 s repeat" and a chevron. The row is one button named "Timing, 3 seconds to say it back, 2 seconds to repeat".

The row opens `Hands-free · timing sheet`, a clone of the TOM-58 reason sheet and scrim. The helper states the sequence: "Each phrase: Thai, your turn, Thai again, your turn, next." There are two radiogroups on white `--card` groups:

- **Pause to say it back:** "Your first turn, after the first play", with 2, 3 or 4 s (3 s selected).
- **Time to repeat:** "Your second turn, after Thai again", with 2 or 3 s (2 s, the default).

The selected chip is 12% `--foreground` with a check and a medium label. An unselected chip is plain. A tap applies from the next phrase, so the sheet has no Save button.

## Hands-free keeps the screen awake and plays one continuous stream

- **Screen-on:** Wake Lock is requested inside the Play tap and released on pause and at queue end. If the Gate 2 background test fails, a sun note row reads "Keep this screen open. Audio stops if you lock your phone or switch apps." It has no toggle and no modal.
- **iOS background:** timers are suspended in the background, so the queue plays as one continuous stream with the gaps built in as silence. Only a timing change rebuilds the stream, from the current phrase.
- **Media Session:** Previous and Next seek the stream to the stored start of the neighbouring phrase, and the on-screen buttons do the same. The `seekforward` and `seekbackward` handlers are set to null, so iOS shows track buttons instead of a 10 s skip. `metadata.title` is the English of the current phrase, and its update is not announced.
- **Empty states:** `Hands-free · nothing to play` covers a finished queue and audio evicted by iOS. The paused-pack variant reads "Phrases in a paused pack don't play here." Neither has a filled button.

## Accessibility holds at 200% text

- **Frames stay 844:** content scrolls under the pinned dock or tab bar, and words wrap only at spaces.
- **Title:** at 200% the visible title shortens to "Hands-free" on one line. The accessible name stays "Listening hands-free".
- **Dock labels:** they cap at 150%, because each button carries its own spoken name ("Previous phrase", "Pause", "Next phrase").
- **Live regions:** no countdown is spoken, and "Your turn" is not a live region.
- **Targets and motion:** every target is 44. Press scale becomes an opacity change under reduced motion, and the sheet uses the [TOM-40](TOM-40.md) cross-fade.

## Ten owner questions wait in Copy gap 34

Copy "Gaps for the owner" 34 holds every new string and these questions. Each is drawn with its fallback:

1. What sits under Start review on Pro capture-mode Home? Fallback: only the Capture card, with the challenge as a More ways row. Free keeps the challenge card.
2. Day 45 counted from which date? Fallback: the first finished card.
3. When does the week start? Fallback: Monday at 4 am local, with a silent reset.
4. Is the challenge self-reported? Fallback: yes, I did it with Undo.
5. W10 needs Pro Street Mode and says "80 percent". What does Free get? Fallback: Prices 1-15, worded "12 of 15".
6. What follows challenge 12? Fallback: the challenge row on Pro and the card on Free go away, and Pack 4 stays a More ways row.
7. What is the hands-free sequence? Fallback: Thai, your turn, Thai again, your turn, next.
8. What is the default repeat gap? Fallback: 2 s.
9. Both timing settings moved off the player into one Timing row and its sheet. Keep that? Fallback: yes, as drawn.
10. How many captures per week? Fallback: 5 (see Copy gap 15).

These choices are also open to override: the W1 example phrases and tip, the week-start dish tip, the above-5 title, the Timing row wording, and the order of the More ways rows. Every Sound Spelling on these frames is a placeholder that has not been audited.

## Each choice borrows from Mobbin references, and four design skills shaped it

All references are iOS screens from Mobbin, with links also in `Capture mode · notes`:

- [Calm weekly goal](https://mobbin.com/screens/82e555db-347c-4690-95fe-fb1d395b9c7e): soft check dots under one plain sentence. The ring and "Keep going" were rejected.
- [Strava weekly goal](https://mobbin.com/screens/1c996718-ab94-4247-85b3-80885bab44c9): a weekly count instead of a streak. The flame was rejected.
- [komoot zero week](https://mobbin.com/screens/f23238d2-f80c-474d-b299-4493d7a6a26c): a "this week" marker plus one action.
- [AllTrails challenge](https://mobbin.com/screens/60ca9edf-b838-4190-a2da-c19597ca70c2): a challenge card with icon rows for the detail. Per-item ticks were rejected for one self-report.
- [Grok settings](https://mobbin.com/screens/03fef137-b608-4848-9333-3276c8bddfc2): a labelled row with its choice inline, the model for the Timing row.
- [Apple Podcasts empty queue](https://mobbin.com/screens/c091b559-a228-4122-9251-2d49d3f91b73): a title plus one line, with no art.

Skills applied:

- `apple-design`: I did it has no confirm because Undo reverses it, and the feedback is a status ("Done this week"), never praise.
- `emil-design-eng`: Home cards are seen many times a day, so they get no entrance or count-up motion. Press feedback is scale(0.97) at 100 ms ease-out.
- `mobile-native`: 44 targets everywhere, I did it sits above `env(safe-area-inset-bottom)`, and Wake Lock replaces any keep-alive hack.
- `break-ui` thinking: counts past 5, long challenge and pack names, 320 wide and 200% text are covered in the notes frame.

## Two panel rounds reached 8.84, and a polish pass fixed the blockers

| Round | Version | owner | ux | a11y | adversary | visual | Avg | Gates |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | r1 | 8.2 | 7.4 | 7.8 | 7.6 | 7.4 | 7.68 | 6/6 pass |
| 2 | r2 | 9.0 | 9.0 | 9.0 | 8.6 | 8.6 | 8.84 | 6/6 pass |

A polish pass after r2 fixed the visual blocker (one card under Start review) and logged the adversary's open decisions in TOM-37.

## Follow-ups go to the owner, the build and the icon library

- **Owner:** answer the ten questions in Copy gap 34, especially question 6, whose answer is a fallback to confirm.
- **Copy:** audit the Sound Spelling on the three W1 examples and the J4.B1 player, and confirm the new glosses "Less spicy" and "Add a fried egg".
- **Build, Gate 2:** test background playback of the continuous stream on an installed iPhone. That result decides whether the screen-on note row ships. Verify Wake Lock on iOS 18.4 or later in the installed app.
- **Build, Media Session:** store each phrase's start position when the stream is built, so Previous and Next can seek without a rebuild.
- **Pack 4:** the row shows the placeholder "Pack 4: Condo & Grab" from the AC; its final name and key icon are still Copy gaps 12 and 21.
