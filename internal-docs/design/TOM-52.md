# TOM-52 hi-fi Onboarding walkthrough at 390

A new learner reaches `Home · first-run` ([TOM-39](TOM-39.md)) in 5 steps: an intro with one live tone pill, the polite word, the Goal Pack, an optional routine anchor and a confirmation. Each step has its own Skip, which skips only that step and says what it leaves out. Nothing auto-plays and nothing is preselected. The frames live in the Paper file "Street Thai" on page "First run". The panel reached an average of 8.68 in round 2, and a polish pass followed before approval.

## The First run page holds one band with seven screens

**Band · TOM-52 · Onboarding** sits under the TOM-54 band. Screens run in one row in flow order, and the annotation row sits underneath.

- **Screens, in flow order:**
  - `Onboarding · intro`
  - `Onboarding · intro · pill playing`
  - `Onboarding · polite word · with Skip`
  - `Onboarding · routine anchor`
  - `Onboarding · routine anchor · filled`
  - `Onboarding · confirmation`
  - `Onboarding · confirmation · polite word not picked`
- **Annotation row:**
  - `Onboarding · flow`, which counts the 5 steps and says where each Skip lands
  - `Onboarding · states`, the DoD-7 table per screen, with insets for the second playing beat, audio failed and the hint after the clip
  - `Onboarding · notes`, which holds the intro, Skip, soft selection, clones, icons, copy, references and skills
  - `Onboarding · confirmation · Your days not set and edit mode`
  - `Onboarding · polite word · cold-page entry (inset)`

`First run · Goal Pack` ([TOM-48](TOM-48.md)), `Home · first-run`, the [TOM-42](TOM-42.md) sign-in sheet and the first Done screen calendar row ([TOM-54](TOM-54.md)) are referenced, not redrawn.

| Frame | Source (cloned) |
| --- | --- |
| Status bar, top bar, footer, polite word cards, confirmation card | TOM-48 First run frames |
| Tone pills | Journeys J5.6 md pills |
| 44 play circle (rest, quiet playing) | `Pattern · icons` play states ([TOM-64](TOM-64.md)) |
| Day chips and the time value pill | TOM-54 `Calendar · days sheet` |
| Try again and the can't-hear-it hint | [TOM-41](TOM-41.md) `Topic · audio failed` |
| Logo D tile | Brand, with the tile fill set to `--card` so it reads on the cream page |

## Five steps, each with its own Skip

| Step | Frame | Skip | Lands on |
| --- | --- | --- | --- |
| 1 | `Onboarding · intro` | "Skip intro" | polite word |
| 2 | `Onboarding · polite word · with Skip` | "Skip - pick later" | Goal Pack |
| 3 | `First run · Goal Pack` | "Skip - start with Essentials" | routine anchor |
| 4 | `Onboarding · routine anchor` | "Skip - pick later" | confirmation |
| 5 | `Onboarding · confirmation` | none, "Go to Home" is the exit | `Home · first-run` |

- **No global skip:** a "skip setup" would have to apply defaults, and defaults would guess the polite word and the pack.
- **Skip intro:** it exists because the AC asks for Skip on every frame, and it lands on the same step as Continue. This is logged in the TOM-37 Decisions Log.
- **No progress UI:** there is no step counter and no progress bar, as on the TOM-48 frames. Focus moves to each step's h1, and steps cross-fade in 200 ms (instant under reduced motion).
- **Never again:** "Go to Home" writes the profile, marks onboarding done and replaces the history entry. Later changes live in Settings ([TOM-55](TOM-55.md)).

## The intro pill is the first sound in the app

`Onboarding · intro` covers both intro items of the AC in one frame: what StreetThai is (Logo D, headline, subline) and "tap a pill to hear it". Two intro frames plus the anchor would have made 6 steps.

- **The sample:** "mâi mii" ("Don't have any") from the Copy · Phrase Card row "First run Pack 1 sample". It has no polite ending, so it works before kráp or kâ is picked.
- **One button:** the two pills and the 44 circle form one button. It is named "Play mâi mii", becomes "Stop mâi mii" while playing and "Try again: mâi mii" on failure. The instruction line is its `aria-describedby`.
- **Audio unlock:** inside the tap handler, before any await, the app creates or resumes the one shared AudioContext and sets `navigator.audioSession.type = "playback"` where supported. The clip ships with the app shell, so it plays offline once the app has loaded.
- **The playing moment:** the pill whose syllable is sounding takes a soft tone tint and a 1.5 tone edge, "mâi" then "mii", timed to the clip. Under reduced motion both pills tint together and the stop ring is static.
- **Never blocks:** Continue never waits for the tap. On failure the circle becomes Try again in place. The TOM-41 hint "Can't hear it? Check volume or silent mode" appears after the clip ends, on the first play of the launch only.

## The polite word Skip leaves it unset, which is not a guess

"Skip - pick later" leaves the polite word unset, so the TOM-48 rule that the app never guesses a form of address still holds. Like Goal Pack's Skip, it hides once a card is picked. The confirmation then shows "Not picked yet" with a Pick button, and the first phrase with a polite ending shows the [TOM-50](TOM-50.md) "Pick kráp or kâ" prompt.

## The routine anchor saves the TOM-54 schedule with every channel off

`Onboarding · routine anchor` asks "When will you practise?". The learner picks a moment, up to 3 days and a time. "Save routine" writes the one TOM-54 schedule: the preset label, the days, a 24-hour time and the source "onboarding". Push, email and calendar all stay off, and no permission is asked. The calendar step comes on the first Done screen ("Add to calendar · before Muay Thai", TOM-54).

- **Presets:** "Before Muay Thai" (dumbbell), "Before dinner" (utensils, not the bowl, which means the Street Food pack one step earlier) and "On my commute" (transit, a new glyph).
- **Time:** picking a preset prefills its time (17:00, 18:30 or 08:00, Copy gap 26 b), so the time is empty only on first paint. The disabled reason reads "Pick a moment and at least 1 day", then names only what is still missing.
- **Empty time, in code:** a transparent native `input type=time` covers the whole 44 pill. A sibling span shows "Pick a time" while the value is empty and is `aria-hidden`. The name stays "Time" through `label for`.
- **Skip:** throws away the picks on this screen and never deletes a schedule that is already saved. To clear one, the learner uses Settings.
- **Storage:** the installed Home Screen app has its own storage, so it reruns onboarding with nothing prefilled. A calendar event added from Safari stays, so the TOM-54 Calendar row must warn before offering a second one. `navigator.storage.persist()` runs on the first committed answer.

## The confirmation checks every choice and supersedes the TOM-48 one

`Onboarding · confirmation` has a row per choice: polite word, free pack and "Your days". The subline reads "You can change any of them here.". It replaces `First run · confirmation` and its `· Pro` variant, which carry a "superseded" label on the canvas and in `First run · index`.

- **Row actions:** Change, Pick and Add are one soft pill button style, not underlined links.
- **Edit mode:** a row action opens its step with the primary "Back to summary". There is no Skip, and Back returns to the summary. This is the TOM-48 Goal Pack edit rule, now applied to the polite word and the routine anchor.
- **Unset rows:** a skipped polite word reads "Not picked yet · Pick", and a skipped routine reads "Your days · Not set · Add".

## Selection is one soft pattern for every choice

A selected item uses 12% `--foreground` over the surface it sits on, plus the [TOM-64](TOM-64.md) 16 check and a medium label, with no edge. Unselected items are borderless. This replaces the outline-and-check selection and the hollow radio, which the owner rejected as dated.

| Surface | Unselected | Selected |
| --- | --- | --- |
| Cream page | `--card` | `color-mix(in srgb, var(--foreground) 12%, var(--background))` |
| White TOM-54 days sheet | `--secondary` | 12% `--foreground` over `--secondary` |

- **No reflow:** every pill and card reserves its 16 check slot (trailing, before Play on cards), and anchor pill labels stay medium in both states. Every day chip reserves its check slot above the label, so all seven labels share one baseline.
- **Forced colours:** `@media (forced-colors: active)` gives a selected item a 2px `Highlight` outline, and the check uses `CanvasText`.
- **Where it applies:** the TOM-52 anchor pills and day chips, the TOM-54 day chips on both days sheets, and all 18 TOM-48 polite word and Goal Pack cards. It is logged in the TOM-37 Decisions Log.

## Back follows history and never leaves the app

Each step keeps its index in `history.state`, and moving forward pushes an entry. The in-app Back reads "Back" on every step, so its name never disagrees with the heading it lands on. It calls `history.back()` when the entry below is an onboarding step from this session, so the in-app Back, Android back and the Safari swipe all behave the same. Only on a resume or a cold-page start, where no such entry exists, does Back replace the entry with the previous step. "Go to Home" replaces, so Back from Home never returns to onboarding.

- **Cold-page entry:** learners from [TOM-49](TOM-49.md) "Practise in the app" start at the polite word. Back is hidden there, and "Already started? Sign in" shows in its place.
- **Resume:** each answer is saved when its step is left. Reopening returns to the last unfinished step with earlier answers shown as picked.

## One glyph joined the TOM-64 library

transit (a train front) is drawn once on `Pattern · icons` in the library style and marked "added by TOM-52", so it is added to the [TOM-64](TOM-64.md) library (see its glyph table). The other glyphs are library copies: dumbbell, utensils, clock, check, back, play, stop, refresh, speech bubble and the pack tiles.

## Copy gap 27 holds the onboarding strings

Copy "Gaps for the owner" 27 lists every new English line and asks:

- (b) whether the intro headline and subline say what StreetThai is
- (c) whether "On my commute" stays as the third preset
- (d) whether "Setup takes about a minute." stays true
- (e) the audit and Thai script for "mâi mii" (with gap 20 a)
- (f) "Street Thai" in the headline against the wordmark "StreetThai"
- (g) the Safari calendar warning line in the TOM-54 Calendar row

## Each screen borrows from Mobbin references, and five skills shaped it

Links are in `Onboarding · notes`. All references are iOS screens.

- **Intro:**
  - Borrowed: Babbel "Listen and repeat" (the word inside one tappable chip), Speak (one phrase, its meaning and one play control) and Duolingo "Tap what you hear" (an escape for learners who can't listen now).
  - Rejected: Preply's quiz as the first touch and 5 Minute Journal's progress bar.
- **Routine anchor:**
  - Borrowed: Brick (a question headline, day chips and Skip under the primary) and Atoms habit settings (the anchor as a cue).
  - Rejected: Numo's wheel picker and guilt line.
- **Skip:**
  - Borrowed: Atoms (Skip as a quiet text button) and Deepstash (an honest per-question skip).
  - Rejected: Google Health's setup checklist on Home.

Skills applied:

- `apple-design`: agency, so nothing auto-plays, nothing is preselected and every step skips itself.
- `emil-design-eng`: steps cross-fade with no slide, and the frequent swaps (play to stop, selection) have no transition.
- `mobile-native`: the native time input at 16px so iOS never zooms, 44 targets and no swipe-only navigation.
- `break-ui` thinking: 200% text, 12-hour phones, a pick that could re-wrap a row and an empty time.
- `mobbin:search`: one screen type per query.

## Two panel rounds took the design from 8.08 to 8.68

| Reviewer | r1 | r2 |
| --- | --- | --- |
| owner | 7.6 | 8.4 |
| ux | 8.2 | 8.8 |
| visual | 8.2 | 8.6 |
| a11y | 8.6 | 9.0 |
| adversary | 7.8 | 8.6 |
| average | 8.08 | 8.68 |

A polish pass followed round 2. It raised the selected tint to 12% over the item's surface, restored the reserved check slot on unpressed day chips so labels share one baseline, replaced the history rule with the push and history.back model, marked the TOM-48 confirmation superseded, and gave every row action the soft pill style.

## Follow-ups go to device testing and other units

- **Device:** check the timed pill highlight against the clip, and the transparent time input on iOS Safari and the installed app.
- **TOM-45:** review behaviour with no polite word chosen.
- **TOM-54:** the Calendar row warning after a Safari install.
- **TOM-55:** Your days and the polite word in Settings, including clearing a saved schedule.
