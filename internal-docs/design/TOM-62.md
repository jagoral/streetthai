# TOM-62 mid-fi learner email template at 600 and 390

One 600 px email template serves all five learner email triggers: the nudge (max 3 a week), the Day-80 pass reminder, the Day-358 annual renewal notice, the Returning refresher and the 30-day deletion warning. Each trigger changes only slot content: eyebrow, headline, body, optional fact block, one ink button and footer. The frames live in the Paper file "Street Thai" on the page "Legal & Email", in **Band · TOM-62 · Learner email**, under the [TOM-47](TOM-47.md) legal band. All copy is placeholder that has not been audited, logged in Copy gap 35. The panel reached an average of 8.96 in round 2, and a polish pass followed before approval.

## The band holds one row of emails and pages, then the tables

A cloned `Email · draft copy marker` sits above the frames and says every string is placeholder copy, never shipped. Each email frame starts with a dashed envelope annotation (subject, preheader, stream) that is not part of the email.

| Frame | What it shows |
| --- | --- |
| `Email · template · 600` | The canonical template with nudge content and the [anchor] slot: "[Before dinner]: 2 minutes of listening" |
| `Email · template · 390` | Phone width, the no-anchor fallback subject, a full-width button and the 390 footer |
| `Email · deletion warning · 600` | The same template with the deletion content: date in the headline, a stacked fact block, "Keep my account", neutral styling |
| `Email · dark` | A forced-dark render check (Apple Mail with the `--dark-*` tokens) using Day-358 content; the cream tile stays cream |
| `Email · long names` | Day-80 at 390 with a 66-character address, the longest date and time, and a 60-character seller name |
| `Email · images off` | The blocked tile keeps its 32 px box; the live wordmark carries the name |
| `Email · plain text` | The `text/plain` part of the nudge, with the button written as "Start review: URL" |
| `Email · unsubscribed` | The page the footer link opens: "You won't get practice reminders" and a resubscribe link |
| `Email · unsubscribed · pass reminders` | The "Stop pass reminders" variant |
| `Email · unsubscribed · scripts off` | The no-script fallback: one "Unsubscribe from reminders" button and a quiet "Keep reminders" link |
| `Email · resubscribed` | "Reminders are back on", with "Change your days any time in Settings" as a link |
| `Email · triggers` | The AC table: a precedence block, then one row per trigger, then the "copy later" emails |
| `Email · states` (DoD-7) and `Email · notes` | Annotations: states, suppression, the unsubscribe flow, platform and legal notes, references and owner questions |

## Every email uses one calm layout with one filled button

The layout follows the first TOM-62 entry in the [TOM-37](https://linear.app/tomasz-goral/issue/TOM-37) Decisions Log. Letters such as "TOM-37 k" cite the lettered items of its TOM-62 entries: logo tile, eyebrow, headline, body, optional fact block, one ink button and footer, with no hero image, header bar or divider. The fact block is always stacked, a label over its value on a filled `--secondary` block with no border, so it survives a forced inversion. The button is bulletproof: the padding sits on the table cell, because desktop Outlook ignores padding on a link, and a 1px border in its own fill keeps its edge when Gmail inverts colours. The deletion warning uses the same ink button and no red, because the email preserves the account and deleting happens by doing nothing.

The footer always reads in the same order: why you got this, the way out, "Reply to this email if you need help.", the seller name and address, then Privacy and Terms. At 390 the way-out links stack one per row, each at least 32 tall and 8 apart, and Privacy and Terms share one row with spacing and no dot, as in the TOM-47 footer. Weights come only from tokens: the H1, wordmark and button label use `--font-weight-medium`.

## The nudge is listening-led and carries a preset anchor

The nudge subject and headline are "[Before dinner]: 2 minutes of listening" and the body is "A few phrases are ready to hear and say back." The [anchor] comes from a preset list in Settings with no free text (TOM-37 n), so a subject never carries Thai script or personal details. A learner with no anchor gets "2 minutes of listening, whenever suits you". The button stays "Start review" to match the Home primary (TOM-37 o).

The nudge body has no "Open StreetThai from your Home Screen" line (TOM-37 k). On iOS a mail link always opens Safari, which does not share the installed app's storage, so the platform-neutral hint lives on the web landing page the button opens. No email says "opens the app".

## One email a day, in a fixed order, with transactional mail always sent

These rules come from TOM-37 (b), (c), (d), (l) and (m) and are drawn as the precedence block on `Email · triggers`:

- **Transactional mail** (sign-in code, You're set, delete outcomes, pass ready, waitlist confirm) always sends, is uncapped and has no unsubscribe.
- **Everything else shares 1 email a day** in the order service notice (Day-358, deletion), then Day-80, then the refresher, then the nudge. A bumped email moves to the next day at its usual time and is never dropped; a bumped nudge is skipped.
- **Nudges** send at most 3 a week, and the refresher counts as one of the 3. Email nudges stop after 4 weeks with no review and resume on the next app open. Days inside a Leaving pause don't count toward the 4 weeks, and the refresher restarts nudges. The 4-week stop is email only.
- **Send times:** reminders go at the learner's chosen time and anchor. Service notices and the Day-80 pass reminder go at 9:00 in the learner's last-known time zone, never between 22:00 and 08:00.

Day-80 is 10 days before the current pass end ([TOM-44](TOM-44.md)), so it moves with every extension. Day-358 is the renewal date minus 7 days. The refresher is one email on day 1 of the 5-day pre-return refresher.

## Unsubscribe acts only on POST, and service notices have no unsubscribe

A GET never changes anything, so mail scanners that prefetch links can't unsubscribe anyone (TOM-37 e). The `List-Unsubscribe-Post` one-click header (RFC 8058) unsubscribes directly. The footer link opens `Email · unsubscribed`, which posts on load and renders the result on the server; with scripts off it shows the confirm button instead. Resubscribe is also a POST and re-consents with a new timestamp and copy version ([TOM-54](TOM-54.md)). Each unsubscribe page adds the Logo D tile to the Legal top bar on purpose: the learner arrives from an email that carries the tile, so the brand carries over.

Who can unsubscribe from what:

- **Nudge and refresher:** one-click "Unsubscribe from reminders".
- **Day-80:** a pass reminder with a scoped "Stop pass reminders" (TOM-37 g). If legal says it is promotional, only reminder opt-ins get it.
- **Day-358 and the deletion warning:** service notices with a "why you got this" line ("This is a notice about your account, so it's sent even when reminders are off") and no settings link (TOM-37 f).

Two Resend streams keep complaints apart: `mail.` for reminders and `notify.` for transactional mail and service notices, so nudge complaints never block sign-in codes. Open and click tracking stay off, because a pixel needs ePrivacy consent and link rewriting breaks the RFC 8058 POST target.

## The deletion warning counts app use, not sign-ins

The deletion clock counts the last app open or sync (TOM-37 a), so the copy reads "You haven't used StreetThai since [9 Jan 2025]" and "To keep your account, open StreetThai while online, or sign in once, before [9 Jan 2027]". The warning goes to free accounts only, because an account with an active plan is never auto-deleted (ch.04 §4). It does not cite the Privacy page until Privacy §6 says free accounts only (TOM-37 j). A hard bounce is retried, and the account is still deleted after 30 days to keep the ch.04 retention promise (TOM-37 h). That harsher path is the current fallback and stays an owner question.

## Accessibility and client rendering are designed in

- **Images off:** the logo tile is the only image and has empty alt, because the live wordmark beside it already says StreetThai (TOM-37 i). No text lives in an image.
- **Dark:** `color-scheme` and `supported-color-schemes` metas plus a `prefers-color-scheme` block map to the `--dark-*` tokens for Apple Mail. Gmail iOS ignores that and inverts the light email itself, and Outlook.com partly inverts it. The tile ships as an opaque 2x PNG so inversion can't recolour it. The dark frame is a render check despite DoD-2, because mail clients force dark on their own.
- **Reflow:** one column at any width, 600 max and fluid to 320, with nothing scrolling sideways at 200% text. Body text stays at 16 so iOS Mail never rescales it, and links are underlined, never colour alone.
- **Unsubscribe pages:** 44 targets, and the masked address carries an aria-label.
- **Privacy:** no Thai script, learning data, or food and allergy data in any subject, preheader or body.

## Four owner questions wait in Copy gap 35

Copy "Gaps for the owner" 35 holds every subject, preheader, body line, button, footer line and page string, plus these questions. Each is drawn with its fallback:

1. Is a forced-dark render check frame acceptable under DoD-2? Fallback: one `Email · dark` frame, labelled not a theme.
2. Does Paddle send its own renewal reminder for Annual? Fallback: StreetThai sends Day-358 and turns off Paddle's reminder if possible.
3. Do the bracketed facts ([date], [price], [app domain], [support domain], [seller legal name], [seller postal address]) stay in brackets? Fallback: yes.
4. If the deletion warning hard-bounces, do we still delete? Fallback: the harsher path, retry and still delete after 30 days. The owner may hold deletion until a warning is delivered instead.

Eight more emails that earlier units assigned to TOM-62 sit in the table as "copy later" rows with subject and button only: the sign-in code, You're set, four delete outcomes, pass ready and the waitlist confirm, whose link becomes "Open StreetThai".

## Each choice borrows from Mobbin references and known patterns

Mobbin has no received lifecycle emails, so these are the closest structures, with links also in `Email · notes`:

- [Flodesk one-button template](https://mobbin.com/screens/ae8ba0ad-700b-4e4a-9602-812457555cf0): small logo, narrow column, one button, quiet footer. The centred layout and social row were rejected.
- [Fresha footer](https://mobbin.com/screens/c87e7082-009c-43d3-805d-aac80be1d512): the reason first, then the way out.
- [Xbox deletion grace period](https://mobbin.com/screens/7aa3a780-7910-47eb-9d88-343f8e0f3a5f): the date in the headline and one line on how to reverse it. Red buttons and countdowns were rejected.
- [stoic. welcome back](https://mobbin.com/screens/a5abe2dc-a0d4-4204-964e-5188d12f99f3): one warm line and one button, with no guilt.
- [Buddy renewal](https://mobbin.com/screens/258a1f05-2a9c-464d-ad79-b8f16b7bb15b): "Renews on" as a plain fact with one Manage button. The upsell was rejected.

Linear and Notion transactional mail (not on Mobbin) set the left-aligned, small-logo, one-dark-button model. Skills applied: `apple-design` (simplicity over minimalism, the date never only in the body, wayfinding in every footer) and `emil-design-eng` (non-breaking spaces in dates, a reserved image box, no hairline that carries meaning, no motion in email).

## Two panel rounds reached 8.96, and a polish pass closed the last blockers

| Round | Version | owner | ux | a11y | adversary | visual | Avg | Gates |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | r1 | 8.2 | 8.2 | 8.4 | 7.8 | 8.4 | 8.20 | 6/6 pass |
| 2 | r2 | 9.1 | 9.0 | 9.0 | 8.6 | 9.1 | 8.96 | 6/6 pass |

A polish pass after r2 closed the adversary's precedence and logging blockers by drawing TOM-37 (k)-(o) on the canvas.

## Follow-ups go to legal, the build and TOM-54

- **Privacy §6:** reword it to say only free accounts are auto-deleted, then let the deletion warning cite the Privacy page (Copy gap 19).
- **Day-80 legal check:** confirm under Polish law whether a factual pass reminder with an Extend button is promotional. If it is, send it only to reminder opt-ins.
- **TOM-54:** decide whether the 4-week quiet stop also applies to push and calendar reminders.
- **Real-device test:** send each email through Resend to Apple Mail, Gmail iOS and Android, and Outlook.com, in light and forced dark.
- **Paddle:** check in the sandbox whether Paddle sends its own upcoming-renewal email for Annual, and turn it off if StreetThai's Day-358 covers it.
