# TOM-54 hi-fi Reminders and install reminder at 390

Reminders are three opt-in channels that share one schedule: up to 3 days a week and one time, at most one nudge on each chosen day. Every channel starts off. Push works only in the installed app, so Home carries an install reminder in the Safari tab and a guide that shows how to add StreetThai to the Home Screen. The frames live in the Paper file "Street Thai" on page "First run". The panel reached an average of 8.78 in round 2, and a polish pass followed before approval.

## The First run page holds one band with twelve screens

**Band · TOM-54 · Reminders** sits under the TOM-48 band. Screens run in one row in flow order, and the annotation row sits underneath.

- **Screens, in flow order:**
  - `Home · install reminder`
  - `Install guide · iOS`
  - `Push · pre-prompt`
  - `Push · denied`
  - `Push · not installed`
  - `Email · opt-in`
  - `Email · on`
  - `Calendar · days sheet`
  - `Calendar · days sheet · Save days`
  - `Calendar · event opened`
  - `Settings · Reminders block`
  - `Settings · Reminders row states`
- **Annotation row:**
  - `Reminders · states`, the DoD-7 table per screen group
  - `Reminders · notes`, which holds the schedule rule, each channel, ownership, accessibility, clones, references and skills
  - `Calendar · event opened · after Download again`, under its screen

Every screen is a clone. The table names the source of each.

| Frame | Source (cloned) |
| --- | --- |
| `Home · install reminder` | `Home · re-download audio` (TOM-41, TOM-39 slot anatomy) |
| `Install guide · iOS` | the J1.2 guide card shell, scrim, pointer and Safari toolbar (page Journeys) |
| `Push · pre-prompt`, `Push · denied` | the TOM-41 mic pre-prompt and mic denied sheets (TOM-40 sheet) |
| Settings screens | `Settings · signed out` (TOM-42) |
| `Calendar · event opened` | Done v3 ordinary day (Done screen) |
| Sample notification tile | Logo D cream app tile (page Brand) |

## One schedule drives every channel, and push wins when it is allowed

The learner picks up to 3 days and one time in "Your days". Calendar, push and email all read it.

- **One nudge per day:** when push and email are both on, push sends whenever it is allowed, and email sends only when push cannot reach the learner (denied, unsubscribed device or not installed). The calendar alarm is the learner's own event and is not counted.
- **Cap and skip:** nothing sends more than 3 a week, and push or email is skipped on a day the learner already reviewed (the [TOM-45](TOM-45.md) done rule) when the server knows it from a synced review.
- **Footnote:** the block says exactly this: "At most one nudge on each of your days, never more than 3 a week, and none on a day you already reviewed."
- **Time zone:** push and email follow the learner's current zone, re-read on each app open, so 18:30 follows a traveller to Bangkok.
- **Pause:** the Leaving pause ([TOM-44](TOM-44.md) card) stops push and email. The calendar event can't pause, and Settings says so.
- **No days yet:** turning on notifications or email first opens `Calendar · days sheet · Save days`. Closing it leaves everything off.

The Save days helper names what happens next for each entry point:

| Entry point | Helper under Save days |
| --- | --- |
| Notifications (drawn) | "Next, your phone asks about notifications." |
| Email or Your days | "Notifications and email use these days." |
| Change days with a calendar event | "Download again to update your calendar." |

The push pre-prompt then repeats the same words: "Next, your phone asks. You can turn it off any time."

## The install card shows at most three times, only in iOS Safari

`Home · install reminder` fills [TOM-39](TOM-39.md) Slot A, last in its priority list after the TOM-41 audio and TOM-44 account cards. It clones the TOM-41 slot card: a 40 tile, "Add to your Home Screen", "One tap to open, and reminders work.", the text button "Show me how" and a 44 Close named "Dismiss Add to your Home Screen". After Close, focus moves to the pack link.

- **Who:** iOS Safari only, because Chrome and Edge on iOS put Share elsewhere. On Android the text button reads "Install app" and calls the saved `beforeinstallprompt` event from the tap. Never in the installed app (`display-mode: standalone` or `navigator.standalone`), never on desktop, never in in-app browsers. `appinstalled` hides it for good.
- **When:** after the first finished review on the 2nd active day, then on day 14 after a dismiss, then day 70, then never. Safari can't see whether the Home Screen app exists, so Close covers that case.
- **Browser chrome:** both browser-tab frames carry Safari's bottom bar, cloned from J1.2, with the app's tab bar above it. The ••• button is the iOS 26 compact bar; older iOS shows Share there.
- **Fold:** with one-line copy, Start review ends at 524 of 844, 18 past the TOM-39 60% line. It was accepted because the card shows at most 3 times ever, and Copy gap 26 (f) leaves the veto to the owner.

## The install guide shows all three steps at once in the J1.2 card

`Install guide · iOS` keeps the J1.2 card shell: the scrim covers the app and its tab bar, the card sits above Safari's bar, and its pointer leaves the card's bottom edge at •••. There is no pager and no step counter.

- **Steps:** an ordered list (`ol`): "Tap ••• then Share", "Scroll down, tap Add to Home Screen", "Keep Open as Web App on, then tap Add", followed by a muted hint for older bars and View More.
- **Dismissal:** the one text button "Got it" or Close, and both return focus to the trigger. It never reopens on its own and comes back only from the Home card or the Settings "Show me how".
- **Journeys:** J1.2 carries a note "Steps updated in TOM-54 Install guide · iOS"; J1.2 itself is unchanged.

## Push asks only from a tap, in the installed app

The pre-prompt opens only when the learner taps "Turn on notifications", either the Done v3 row or the Settings row. There is no soft ask after a lesson and no re-prompt schedule.

- **Pre-prompt:** tile, title "Get a nudge on your days", a sample notification with the Logo D app tile, the real schedule ("On Mon, Wed, Fri at 18:30. Never more than 3 a week."), one filled "Turn on notifications" that calls `Notification.requestPermission()` inside the tap handler, and "Not now". Close and Not now log the same "not now", so nothing re-asks. The sample card is `aria-hidden`.
- **Row semantics:** while permission is `default` the Settings row is a button with `aria-haspopup="dialog"` named "Notifications, off". It becomes `role=switch` with `aria-checked` only once permission is granted. Blocked is a button with a chevron.
- **Allowed:** the sheet closes, the row turns on, focus returns to the trigger and one polite line says "Notifications on".
- **Don't Allow:** the sheet closes, focus returns to the trigger and one polite line says "Notifications are off in phone settings". The row becomes "Blocked in phone settings", and the Done v3 text button becomes "Notifications are off · How to turn on", which opens `Push · denied`.
- **Denied:** the app can't ask again or open Settings, so the sheet lists the steps in an `ol` and offers two outlined ways out, "Email me instead" and "Add to calendar". There is no fake Enable and no filled button.
- **Not installed:** `Notification` is undefined in a Safari tab, so the row reads "Notifications need the app on your Home Screen. Or use email or calendar below." with "Show me how". Android and desktop tabs hide the row.
- **The notification:** title "StreetThai", body "Your review is ready.", a tap opens Home. No Thai, no counts, no badge. Declarative Web Push on iOS 18.4 and later, the imperative path elsewhere. Installed iOS before 16.4 reads "Needs iOS 16.4 or later".

## Email is signed in only, and turning it on is the consent

The email row is a native `role=switch` named "Email me on my days", off by default. Turning it on stores the consent timestamp and copy version; there is no double opt-in, because sign-in already confirmed the address.

- **Signed out:** the row reads "Sign in to get reminder emails" and opens the [TOM-42](TOM-42.md) sign-in sheet. After sign-in the switch is still off.
- **On, push off:** the row reveals "To alex@example.com, Mon, Wed, Fri at 18:30" (the address wraps, never truncated) and the [TOM-40](TOM-40.md) toast "Email reminders on" with Undo.
- **On, push on:** email is the backup. The row reads "Only when a notification can't reach you" and the toast says "Email on, as a backup". `Email · on` draws this variant, scrolled so the block sits higher, and `Settings · Reminders row states` draws both side by side.
- **Unsubscribe:** every email carries `List-Unsubscribe` (mailto and https) and `List-Unsubscribe-Post: List-Unsubscribe=One-Click` (RFC 8058), plus a footer link that works without sign-in. Unsubscribing turns the switch off.

## The calendar confirms only that the event opened

The app never learns whether the event was saved, so the confirmation is the status line "Calendar event opened", never "added" or "saved".

- **Days sheet:** a TOM-40 sheet with seven day chips (buttons with `aria-pressed` and full day names), a native `input type=time` and a polite summary. Since [TOM-52](TOM-52.md) the chips use the shared soft selection: a pressed chip is 12% `--foreground` over its surface with a medium label and the 16 check glyph, and no chip has an edge. On the white sheet unpressed chips are `--secondary`, so pressed is 12% `--foreground` over `--secondary`. Every chip reserves the 16 check slot, empty when unpressed, so all labels share one baseline. A 4th tap keeps 3 and says "Up to 3 days. Tap a day to remove it."
- **Primary:** from a calendar entry it is "Add to calendar"; from Your days, email or notifications it is "Save days" and downloads nothing.
- **Event opened:** the Done v3 clone shows a check glyph plus "Calendar event opened" with "Save it in your calendar to get the alarm." The text link "Download again" downloads once more, then shows "Delete the old event in your calendar so it doesn't repeat." inline under it, as drawn in `Calendar · event opened · after Download again`. Back to Home is the only filled button.
- **Event:** title "StreetThai, 2 min (Mon, Wed, Fri)", 5 minutes, weekly on the chosen days (`RRULE BYDAY`), an alarm at the start (`VALARM PT0M`), a stable UID, no Thai, in floating local time so it follows a traveller. The fallback is a fixed TZID with "Your calendar reminder is set for Warsaw time. Update it?".
- **Delivery:** iPhone gets a served https `text/calendar` .ics, Android a Google Calendar template link, desktop both. There is no webcal subscription, because iOS can strip its alarms.
- **Days change after an event exists:** push and email move at once, and the Calendar row reads "Your calendar still has the old days" with the muted delete line above "Download again".

## Settings rows follow the TOM-64 setting row rule

TOM-54 owns the Reminders block and every row state; TOM-55 clones it into Settings and owns its position. Rows use a bare 20 glyph (clock, bell, mail, calendar) at inset 24, gap 12, a 56 text lane, dividers on the text lane at `calc(100% - var(--space-13) - var(--space-1))`, and a centred trailing switch or chevron. The glyph is centred on rows of one or two lines and sits on the title line from three lines.

`Settings · Reminders row states` draws blocked, off with permission default, email signed out, email on with push off and with push on, calendar with old days, and iOS before 16.4.

## Accessibility and motion stay on the shared patterns

- **Focus:** one polite announcement after the system prompt, never focus plus announcement. Sheets put focus on the title, trap it, have a 44 Close, and Back or an edge swipe closes only the sheet.
- **Targets:** all 44 or more. Glyphs are `aria-hidden`.
- **Motion:** sheets and the guide card use the TOM-40 curve and cross-fade under reduced motion. Switches move the knob in 150 ms ease-out. Nothing animates on Home for the card, and there are no haptics.
- **Worst case:** a 66-character email wraps; at 200% the chips wrap to rows of 4 and 3 and the install card pushes Start review below the fold; zero days uses the shared disabled primary with "Pick at least 1 day."; 12-hour locales show "6:30 pm".

## Three glyphs joined the TOM-64 library

mail, add to home and more (•••) are drawn once on `Pattern · icons` in the library style and marked "added by TOM-54", which brings the library to 50 ([TOM-64](TOM-64.md)). Every other glyph is a library copy: bell, calendar, clock, share, check, close and chevron. The Logo D tile maps its fills to `--background`, `--brand-navy` and `--chart-1`, because the brand red has no token of its own.

## Copy gap 26 holds the reminder strings

Copy "Gaps for the owner" 26 lists every new English line and asks the owner to confirm:

- (b) the default time when the learner never picks one (drawn 18:30)
- (c) the install card return days, day 14 and day 70
- (d) the Android label "Install app"
- (e) "nudge" in the push title, the footnote and the denied fallback line
- (f) the install card fold at 524 of 844

Banned: "Remind me", streak, missed, "don't forget", "come back", daily, "Install" on iOS, exclamation marks, emoji, Thai in push or email subjects, and "added" or "saved" for the calendar.

## Each channel borrows from Mobbin references, and six skills shaped it

Links are in `Reminders · notes`.

- **Push ask:**
  - Borrowed: Claude (a sample notification as the visual, plain "Turn on notifications" and "Not now"), Ahead (the real reminder copy tied to the learner's plan) and Strava ("your phone will ask next").
  - Rejected: promotions bundled into the ask, and a single CTA with no decline.
- **Off state:**
  - Borrowed: Zocdoc (a calm off state with the other channels usable right below).
  - Rejected: Vestiaire's whole screen for the off state.
- **Install guide:**
  - Borrowed: talabat (numbered steps and one "Got it") and Arc Search (one quiet way out).
  - Rejected: gradient art.
- **Email:**
  - Borrowed: Waking Up (a switch row with a one-sentence cadence promise), Craft (details revealed only when on) and Fabric (a confirmation toast).
  - Rejected: stacked dropdowns.
- **Calendar:**
  - Borrowed: Insight Timer (the calendar glyph in the button) and Monzo (a compact when-and-repeats summary).
  - Rejected: Marriott Bonvoy's "added to your calendar", which a web app can't verify.

Skills applied:

- `apple-design`: the system prompt is asked only at the learner's tap, and every channel starts off.
- `emil-design-eng`: nothing seen often animates, and switches use 150 ms ease-out with no bounce.
- `mobile-native`: 44 targets, sheets clear `env(safe-area-inset-bottom)`, and a native time input.
- `gestures`: every sheet is the TOM-40 sheet with a visible Close.
- `break-ui` thinking: long email, 200% text, zero days, a 4th day tap and 12-hour locales.
- `mobbin:search`: one screen type per query.

## Two panel rounds took the design from 8.12 to 8.78

| Round | Version | owner | ux | visual | a11y | adversary | Avg | Gates |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | r1 | 8.3 | 8.0 | 8.2 | 8.3 | 7.8 | 8.12 | 6/6 pass |
| 2 | r2 | 9.1 | 8.6 | 9.0 | 8.6 | 8.6 | 8.78 | 6/6 pass |

A polish pass followed round 2. It made email the backup when push is on, gave Save days one helper per entry point, showed all three install steps at once in the J1.2 card with one "Got it", aligned the day chip labels on one baseline with an `--input` edge, centred the glyph on short Settings rows, and drew the delete line under Download again.

## Follow-ups go to device testing and other units

- **Device:** check the guide pointer position on a current iPhone, floating time in the .ics, and the .ics download inside the installed app.
- **TOM-52:** it saves the anchor (preset label, up to 3 days, a time) and needs a time row; one shared day-chip component.
- **TOM-55:** places the Reminders block in Settings.
- **TOM-62:** the one-time "You're set" email.
