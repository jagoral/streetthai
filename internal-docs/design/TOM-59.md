# TOM-59 mid-fi Pitch Compare in Word-by-Word at 390

A Pro learner opens Word by word from a phrase card, plays any word, and taps the pitch icon to record the word and see their pitch shape drawn over the native one, with one plain-language cue and no score. The frames live in the Paper file "Street Thai" on the page "Phrase Card". The panel reached an average of 8.72 in round 2, and a polish pass followed before approval.

## The Phrase Card page holds one band with one row per acceptance criterion

**Band · TOM-59 · Pitch Compare** runs one row per AC, with the A/B view in its own row and a sixth row for the annotations.

- **AC 1, mic states:** `Pitch Compare · mic states`, a reference frame that maps every mic state to the TOM-41 frame in the slot it takes on J4.2 (TOM-41 owns those frames on Shell & Patterns)
- **AC 2, calibration:** `Pitch Compare · calibrate intro`, `· calibrating`, `· calibration retry`
- **AC 3, overlay:** `Word-by-Word · list`, `Pitch Compare · ready (jàai)`, `· recording`, `· analysing`, `· overlay (jàai)`, `· overlay, shapes match`, `· no clear pitch`
- **AC 4, the A/B view with no pitch line:** `Pitch Compare · stopped syllable, ready (kráp)`, `· stopped syllable (kráp)`, `· stopped syllable, A/B playing`, `· preview clip (A/B only)`, `· word 6 for kâ learners (ká)`
- **AC 5, locked:** `Word-by-Word · Pitch Compare locked (Free)` and `Pitch Compare · locked (Free)`, plus `Pitch Compare · 200% text` in the same row
- **Annotations:** `Pitch Compare · states` (DoD-7), `Pitch Compare · notes` and `Pitch Compare · index`

Row 3 and row 4 each carry a label frame above them, and the Free list has a separate design note frame beside its artboard. Every 390 screen is exactly 844 tall except the Free list and the 200% frame, which carry an "844 fold" label. Each frame has at most one filled primary. All Thai and Sound Spelling carry "placeholder - not audited", which refers to the mock copy, not to a card's review status.

Every screen is a clone where a source exists:

| Part | Source (cloned) |
| --- | --- |
| Status bar, top bar, tone pills, word card, locked dock | J5.1 Phrase card (v2), page Journeys |
| Record dock lanes, live level, timer, ink-ring mic | J5.3 dock and [TOM-45](TOM-45.md) `Review · recording states` |
| Free list and the kind 3 locked row | [TOM-44](TOM-44.md) `Word-by-Word · Pitch Compare locked`, `Pattern · locked row` |
| Calibration sheet, top bar with back, soft rows | [TOM-40](TOM-40.md) patterns |
| Offline badge and every mic state | [TOM-41](TOM-41.md), by reference only |
| Disabled dock while analysing | [TOM-48](TOM-48.md) shared disabled look |
| Every glyph | [TOM-64](TOM-64.md) library |

## A pitch line is drawn only when the word's studio citation clip exists

[ch.07](../product-vision/07-ux-wireframes-and-core-flows.md) §1C runs Pitch Compare against "102 isolated studio citation words (204 clips)", so the pitch line needs the word's own studio citation clip. jàai in the overlay frames stands for a word with that clip. Audited phrase audio does not unlock the line, because it is still generated and is not a citation clip. ADR-0009 (`0009-ai-generated-content-and-preview-audio.md`, on main) only says Preview Audio is AI-generated and records each clip's source as preview or studio, which the pack JSON carries per clip.

Every other word opens the A/B view (`Pitch Compare · preview clip (A/B only)`) with the cue "Pitch line comes with the studio recording of this word." Before the take it uses the stopped syllable, ready layout. Every list row keeps its Pitch Compare button, so the list never changes shape as studio clips arrive. At launch, before studio recording, no word has a pitch line, which is owner question 11.

## The overlay compares shapes in semitones and says what to do next

Both contours are in semitones from each speaker's own median F0, clamped to plus or minus 12 and DTW-aligned in time. A median-relative scale makes a low male voice and a high female voice comparable without showing any number.

- **Native:** an opaque `--tone-*-bg` band with a solid 3px `--tone-*-border` line, so tone colour keeps meaning Thai tone (ch.06) and the band covers the faint mid band instead of mixing with it. The "Native" label uses the tone text colour.
- **You:** a dashed 2px `--foreground` line with an end dot. Solid against dashed and the end labels carry the difference, never colour alone. There is no axis, number, legend or gridline.
- **Shape:** jàai (low) starts near mid and settles low and level. The chart is about 200 tall, and the cue block has a fixed 2-line height, so the chart top stays put across ready, recording, analysing, overlay, match and no clear pitch.
- **Cue:** one family on every Pitch Compare screen: medium weight, `--foreground`, led by the word's pitch glyph in its tone colour, the action tinted. A mismatch says what the voice did and what to do: "Your pitch rose at the end. Keep it low to the finish." A match: "Your pitch stayed low, like this tone." There is no %, score, star, tick, colour verdict or praise.
- **Analysing:** a 3-dot indicator with "Analysing your take", no partial line, and the Redo and Next word dock in place at `--opacity-disabled`, so nothing jumps when the result lands.
- **No clear pitch:** a take that is too short, quiet or unvoiced shows only the native line and "Couldn't hear a clear pitch. Try again a little longer." with Try again as the primary.

## Listen controls show one glyph and one fill while playing

Native, You and A/B sit on one `--card` container in both the overlay and the A/B view, so the soft selection always sits on `--card`. Only the playing control gets 12% `--foreground`, a medium label and a single stop glyph (TOM-64: a playing button shows stop), and tapping it again stops. A/B plays native, a short gap, then you, never overlapping. While it runs, the clip that is sounding is filled and A/B reads "Stop"; A/B never has a check or a pressed state. The learner's clip is always "You", never "Mine".

## Short stopped syllables get the A/B view instead of a chart

The duration gate is set on the reference clip at build time: a voiced vowel under 90 ms (bàt, dtàp, kráp) never gets a chart or empty axes. The A/B view is a clips card with Native and You waveforms (generic shapes, `aria-hidden`), the shared listen controls, and a tip row with the stop glyph, "End it short: close your lips, no puff of air.", matching the J5.1 Tip.

Before the take, `Pitch Compare · stopped syllable, ready (kráp)` shows "Not recorded yet" under You, disables You and A/B, and makes Record the one filled button. Next word from ná lands here. A learner take under about 90 ms voiced is "no clear pitch", never a partial line.

## Word 6 follows the learner's polite word, so kâ learners practise ká

The phrase ends with the learner's polite particle (TOM-37). kráp is a stopped syllable and gets the A/B view. For kâ learners word 6 is ká, high tone, because [ch.06](../product-vision/06-thai-phonetics-and-tone-system.md) line 76 puts คะ (ká) immediately after นะ, with its own example "jàai ruam gan ləəi ná ká". ká is an open syllable, so `Pitch Compare · word 6 for kâ learners (ká)` draws the full pitch line with a high-tone cue: "Your pitch stayed level. Lift it up at the end." The adversary's request to swap in kâ was rejected on that rule.

## Calibration runs once, on the learner's own tap

`Pitch Compare · calibrate intro` is a TOM-40 sheet on the first Pitch Compare, and again after "Calibrate again" in the top bar. A relaxed 3-second "aaa" gives the median F0 and doubles as the noise check, and the one number stays on the phone.

- **Meter:** a level mark moves on an edged track inside a shaded target zone labelled "Keep the mark in the shaded zone". The zone has a `--foreground` edge, at least 3:1 against the track, and the track edge reads against the sheet. The countdown is text only ("3 s", "2 s"), and there is no slider.
- **Start:** the filled primary with the mic glyph and the description "Takes about 3 seconds". TOM-59 proposes it as the gesture that raises the browser mic prompt on first use (next section).
- **Done:** the sheet closes, focus goes to Record, and the dock shows the soft "Mic ready" chip above Record on the first run only.
- **Retry:** "Couldn't hear a steady sound. Try again a little louder." with Try again; Cancel carries the close glyph.

## TOM-41 decides the pre-prompt, and TOM-59 proposes Start as the prompt gesture

Proposal for the TOM-41 owner: on first use, calibration Start is the gesture that raises the browser mic prompt, because Start is the learner's own tap and the intro already explains the mic. [TOM-41](TOM-41.md) gap 13(c) decides whether the pre-prompt shows before Start and on later visits; TOM-59 does not settle it. Denied, unsupported, busy and interrupted are the TOM-41 frames in the J4.2 slots; an interrupted take is dropped, never half-analysed.

## Free keeps the list and Play, and the whole of Pitch Compare is Pro

`Word-by-Word · Pitch Compare locked (Free)` removes the per-row Pitch Compare buttons and puts one TOM-44 kind 3 row under the subtitle, above the fold, with the same 24 inset and 12 inner padding as the word cards. Its name is "Pitch Compare for this phrase, Pro", and it opens the TOM-43 paywall with the phrase as the reason. Reached directly, `Pitch Compare · locked (Free)` shows an `aria-hidden` ghost contour, no learner line and an inline lock card whose See Pro (arrow glyph) passes the word; there is no modal on entry. The trial includes Pitch Compare.

When the plan is unknown offline, the last known plan applies; with no plan ever known the Pro row's trailing slot is empty and a tap waits for the server. After a pass ends the row reads "Locked", never "Paused", because Pitch Compare has no earned progress to keep.

## Word-by-Word drops Hold: A/B and Slower, overriding the merged consultant brief

Override of the merged consultant brief: Hold: A/B stays free in the J5.1 card dock, and Word-by-Word does not carry it. The TOM-44 Hold: A/B row and its divider are dropped, which TOM-44 left to TOM-59. Slower is not offered either, because 0.4x needs its own clip; the J5.1 dock keeps it. The locked full screen keeps Play only, with both side lanes empty.

## The list is a fixed pill slot, the gloss and two 44 buttons

Each `Word-by-Word · list` row is a fixed 96 pill slot, the gloss, Play (44) and an icon-only Pitch Compare button (44) with the pitch line glyph. The fixed slot keeps the gloss column aligned when a pill is wide (ləəi). The subline explains the icon once: "Play one, or tap the wavy pitch icon to compare your voice with it." The list fits 844.

## Icons follow TOM-64, and Done stays bare

Cancel has the close glyph and See Pro the arrow. Next word keeps its arrow. Done has no icon: a check is not allowed on a filled primary, and Done goes back to the list rather than forward. No glyph was added to the library, so [TOM-64](TOM-64.md) is unchanged.

## The states table covers five states per screen

`Pitch Compare · states` is the DoD-7 table, with "because" on every N/A:

- **Word-by-Word list:** Loading is N/A because the split, glosses and contours ship as JSON with the pack; Empty is N/A because the list opens only from a card whose split exists; Error is TOM-41 `Topic · audio failed` on the row; Offline is the "Works offline" badge with "Needs a connection" on an uncached word; Locked is the Free list.
- **Calibration sheet:** Loading is `· calibrating`; Empty is N/A because the intro is its rest state; Error is `· calibration retry`, with mic failures in TOM-41; Offline is N/A because calibration runs on the phone; Locked is N/A because Free never reaches the sheet.
- **Pitch Compare:** Loading is `· analysing`; Empty is `· ready (jàai)`, or `· stopped syllable, ready (kráp)` for a stopped syllable or a word without its studio citation clip; Error is `· no clear pitch`; Offline works because contours are precomputed and the worklet is precached; Locked is `· locked (Free)`.

## Accessibility is drawn, not only labelled

- **Chart:** `role="img"` with a spoken summary from the same shape words, for example "Pitch shapes. Native stays low. You rise at the end." The A/B view has no img and reads its controls as buttons.
- **Announcements:** the cue, "Analysing your take" and "No clear pitch" are each a polite status, announced once. Nothing is announced while the mic is open: the recording timer and the calibration level and countdown are `aria-hidden`. One announcement follows when the mic stops: "Mic ready", the retry message or the result cue.
- **Contrast:** both lines are at least 3:1 on `--card` (WCAG 1.4.11), and the calibration zone edge is at least 3:1 against its track.
- **Names:** "Play, pay" and "Pitch Compare, pay" on the list; "Pitch Compare for this phrase, Pro" on the Free row; "Record yourself" on Record; the playing listen control is named "Stop".
- **Focus:** after analysis, to the chart card (`tabindex=-1`), whose name reads the cue; on Next word, to the new word's name; when the calibration sheet closes, to Record.
- **Targets:** 44 or more on Play native, the listen controls, Calibrate again and every list button.
- **Motion:** no line-draw and no pulse; the overlay fades in at 200 ms, and the 3 dots are static under reduced motion.
- **Language:** Sound Spelling pills are `aria-hidden`, and these screens show no Thai script ([ADR-0006](../../docs/adr/0006-one-focus-per-screen.md)).
- **200% text:** `Pitch Compare · 200% text` stacks the word card, scales icons about 2x, wraps the cue, keeps the chart width and moves its labels to a legend row, keeps each stacked listen control a visible 64 pill, stacks the dock buttons and makes Calibrate again icon only with the same name. The scroll content has bottom padding equal to the fixed bar's height, so the bar never covers the listen card.

## Capture runs in an AudioWorklet and analysis runs after the take

- **Capture:** an AudioWorklet collects PCM, downsampled to 16 kHz. After the take, on the phone and offline, YIN or pYIN (or McLeod) finds F0. CREPE is not used, because its ML runtime and weights are too heavy to precache for offline use. The worklet is precached.
- **After, not live (owner question 5):** calmer and cheaper on the phone; Bluetooth output latency only delays A/B playback.
- **Native contours:** precomputed at build time and shipped as JSON with the pack, with the gated flag and the clip source per clip.
- **getUserMedia:** echoCancellation, noiseSuppression and autoGainControl off (iOS may ignore some), and the sample rate is never forced, so 48 kHz built-in and 16 or 8 kHz Bluetooth HFP both work for 60 to 500 Hz.
- **Audio session:** play-and-record, so Native playback is not ducked or rerouted when the mic opens.
- **VoiceOver:** capture starts after the Record announcement ends, or the silent start is trimmed before analysis (TOM-45).
- **Tracks:** every MediaStream track stops after each take and after calibration, so the iOS mic indicator goes off and AirPods leave HFP. `devicechange` and a track `ended` event map to TOM-41 audio interrupted or mic busy.
- **Privacy:** takes stay in memory on the phone, are never uploaded, stored or logged, and are dropped on leave. The calibration median is one number in local storage.

## Copy gap 33 holds the strings and eleven owner questions

Copy "Gaps for the owner" 33 lists every new English string, the accessible names, the placeholder word split and glosses, and the banned words ("Mine", "teacher", %, score and the rest). The Thai source is the Copy · Phrase Card "Your line", "jàai ruam gan ləəi ná kráp" ("Let's just pay it all together"), and [ch.07](../product-vision/07-ux-wireframes-and-core-flows.md) §1C names kráp as a stopped syllable. The questions, each drawn with its fallback:

1. Create the page "Phrase Card", shared later with TOM-60. Fallback: created.
2. The word split and glosses. Fallback: the placeholders in the gap.
3. The calibration task. Fallback: a relaxed "aaa" rather than a natural phrase.
4. Calibration frequency. Fallback: once per device, plus Calibrate again.
5. Overlay timing. Fallback: after the take, not a live trace.
6. The reference voice. Fallback: it follows the More sheet voice.
7. Words without a studio citation clip, including Preview Audio and audited phrase audio. Fallback: the A/B view, per ch.07 §1C.
8. The word count, where ch.07 says 102, its inventory 120 and ch.09 60. Fallback: 102.
9. Gated words on Free. Fallback: the whole of Pitch Compare is Pro, trial included.
10. The learner label. Fallback: "Pitch Compare", as on the TOM-44 row.
11. How many studio citation words must exist before Pitch Compare ships, given about 77 words are promised and none has a pitch line at launch, before studio recording. Fallback: the ch.07 §1C gate, the A/B view with the studio recording line for every other word, and every row keeps its button.

## TOM-59 edited TOM-44 and TOM-41 frames on other pages

- **TOM-44, Account & Checkout:** the Word-by-Word placeholder tag now reads "see TOM-59 · Pitch Compare", and the Hold: A/B row note says the row is dropped in TOM-59 Word-by-Word and stays in the J5.1 card dock.
- **TOM-41, Shell & Patterns:** four rows of `System states · index` that said "later: TOM-59" now read "see TOM-59 · Pitch Compare".

## Each screen borrows from Mobbin references, and four design skills shaped it

Mobbin has no shipped F0 overlay, so chart screens from other domains are cited for structure only. Links are in `Pitch Compare · notes`; all are iOS screens.

- [Speak recording sheet](https://mobbin.com/screens/b54b1ed9-3256-48cf-a652-e0a40442efb9): one round primary and a thin live level row; the mascot was rejected.
- [Babbel microphone check](https://mobbin.com/screens/aca1437e-12f6-4343-ba19-5cf51515d5d6): one instruction above one level meter with a target zone; the sensitivity slider was rejected.
- [Apple Weather averages](https://mobbin.com/screens/9f6db4b4-3c2e-41bc-9ca2-f49c9b56bedd): the reference as a soft band with the user's line on top and no axis clutter.
- [Bevel age projection](https://mobbin.com/screens/0f03fbe5-3302-4ae7-b0c7-fafed43466aa): a sentence above the chart with the key phrase tinted, dotted against solid.
- [ElevenLabs v1 and v2 clips](https://mobbin.com/screens/2af8a701-01a7-4fa6-bd5f-ad2d9178edbf): two equal clips with a mini waveform, the model for the A/B view.
- [Hinge voice prompt](https://mobbin.com/screens/cd311622-847b-44b5-9558-3a24e8213d95): Redo with an icon beside one primary after the take; the timer was rejected.
- [Neuecast insights locked](https://mobbin.com/screens/38793f5f-cc2d-4917-8f63-8e1fdbb60374): a ghost chart with one quiet line; the hard-sell sheet was rejected.
- [CapWords](https://mobbin.com/screens/f42babbc-d249-4893-89c8-6b569abff84f): the anti-reference, a star with "You're putting in effort".

Skills applied:

- `apple-design`: feedback in its four kinds (status while analysing, one cue as completion, the retry line as error), Record in the same centre lane from ready to recording, and a chart top that never moves between states.
- `emil-design-eng`: the overlay is seen several times a session, so it fades in at 200 ms ease-out with no line-draw; press feedback is scale(0.97) at 160 ms; the playing control swaps fill without animation.
- `mobile-native`: 44 targets, `user-select: none` and `-webkit-touch-callout: none` on Record and the listen controls, the dock and sheet above the safe area, and `overscroll-behavior: contain` on the sheet.
- `gestures`: the calibration sheet is the TOM-40 sheet, and dismissing it mid-listen stops the tracks.

## Two panel rounds took the design from 7.98 to 8.72

| Round | owner | ux | a11y | visual | adversary | Avg |
| --- | --- | --- | --- | --- | --- | --- |
| r1 | 7.9 | 8.3 | 8.0 | 8.2 | 7.5 | 7.98 |
| r2 | 8.7 | 8.9 | 9.0 | 8.7 | 8.3 | 8.72 |

Gates: 6/6 pass in both rounds.

A polish pass followed round 2. Preview clip got "Next word" with the arrow and a Play button that stays inside the card. The 200% frame got scaled icons, visible stacked pills and content padding under the fixed dock. The calibration zone reached 3:1 against its track. Every playing control shows a single stop glyph, every Pitch Compare cue shares one style, and the dock stays disabled in place while analysing. The kâ swap was rejected per ch.06 line 76.

## Follow-ups go to the build, the Thai review and the owner

- **Real-phone pitch check:** verify YIN or pYIN on iOS Safari over Bluetooth HFP at 8 kHz, and that play-and-record does not duck Native playback.
- **Thai review:** the word split, glosses, Sound Spelling and every "placeholder - not audited" line need the Thai reviewer, as do the polite particle rules for word 6.
- **Copy gap 33:** the owner answers questions 1 to 11; until then the fallbacks above are what is drawn.
