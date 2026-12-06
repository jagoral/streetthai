# TOM-56 hi-fi Delete Account and Data at 390

Delete Account & Data is a short pushed flow from the Settings · Account "Your rights" card. It says plainly what goes and what stays, takes one deliberate tap, and then lets the server own the outcome, so the learner can close the app at any point after confirming. The frames live in the Paper file "Street Thai" on the page "Settings", in their own band under the [TOM-55](TOM-55.md) band. The panel reached an average of 8.92 in round 2, and a polish pass followed before approval.

## The Settings page holds a second band with eight screens and six insets

**Band · TOM-56 · Delete** sits under Band · TOM-55 · Settings. The screens run in one row in flow order, and the insets sit directly under the screen they belong to.

- **Screens:** `Delete · explanation`, `Delete · active plan warning`, `Delete · active plan warning · Pass`, `Delete · confirm`, `Delete · in progress`, `Delete · deleted and signed out`, `Delete · error`, `Delete · clear this phone`
- **Insets:**
  - Plan warning: `Delete · active plan warning · Annual, Pass and trial copy` and `Delete · active plan warning · dark`
  - Confirm and progress: `Delete · re-auth before confirm` and `Settings · Account · deleting didn't finish`
  - Result and errors: `Delete · other phones · account deleted` and `Delete · error · other cases`
- **Annotations:** `Delete · states` (the DoD-7 table) and `Delete · notes`

Every screen is a clone where a source exists:

| Part | Source (cloned) |
| --- | --- |
| Shell, top bar, title, grouped cards and setting rows | `Settings · Account` (TOM-55) |
| Plan card on the warning | TOM-55 Manage plan status card, with a TOM-64 object tile added |
| Confirm dialog, scrim and pending spinner | `Settings · Cancel confirm` and `· pending` (TOM-55, on the [TOM-40](TOM-40.md) dialog) |
| Re-auth sheet | `Sign-in sheet · session expired` ([TOM-42](TOM-42.md)) |
| Signed-out backdrop | `Settings · signed out` (TOM-42), whose TOM-56 placeholder slot is now a real row |

The Settings page header now lists both bands.

## The flow pushes two screens, asks once and then replaces history

```mermaid
flowchart TD
  Account["Settings · Account > Delete Account & Data"] --> Explain["Delete · explanation"]
  Explain -->|"subscription, pass or trial"| Warn["Delete · active plan warning (or · Pass)"]
  Explain -->|"Free"| Check
  Warn --> Check{"Online?"}
  Check -->|"no"| Offline["Dialog with inline offline error"]
  Check -->|"yes, session older than 24 h"| Reauth["TOM-42 session sheet"]
  Check -->|"yes, fresh session"| Confirm["Delete · confirm"]
  Reauth --> Confirm
  Confirm -->|"Delete Account & Data"| Progress["Delete · in progress (router replace)"]
  Progress -->|"server confirms"| Done["Delete · deleted and signed out (history reset)"]
  Progress -->|"failure"| Error["Delete · error / other cases"]
  Done --> FirstRun["Signed-out first run"]
```

- **History:** in progress and the result use the router's replace, never `location.replace`, because a page reload would kill the in-flight request and the live region. While deleting, a popstate guard re-pushes the entry, and Escape, the scrim and the iOS edge swipe do nothing. After the result, history is reset to one signed-out first-run entry, so Done and system Back both land there, and nothing can reach the explanation or a deleted account.
- **Connection check:** `navigator.onLine` is read at the delete tap and again before the re-auth sheet opens. An offline learner therefore sees one message, never the TOM-42 sheet's own offline error first.
- **Re-auth:** a session older than 24 h (Better Auth `freshAge`) opens the TOM-42 sheet before the dialog, last-used method first. If the server still rejects an old session after the tap, the sheet opens and the dialog comes back. The pending email-code request is kept in storage, so it survives iOS closing the installed app while the learner is in Mail.

## The explanation says what goes, what stays and what can't be reached

The explanation has three cards: "Deleted when you confirm", "Kept" and "Good to know". Each fact row carries a TOM-64 glyph.

- **Deleted when you confirm:** the account and sign-in, progress and reviews, saved phrases, recordings (only ever on this phone), the food profile, reminders and push, and what is saved on this phone.
- **Kept:** "Paddle keeps your invoices for as long as tax law requires."
- **Good to know:**
  - "Backups are gone within 7 days, by 13 Dec", with "We don't restore deleted accounts."
  - The calendar event stays, with how to delete it, because the app can't reach the calendar.
  - Other phones are signed out and cleared the next time they connect.

The group label says "when you confirm" because the lead says nothing changes until the last step. Every list row shows for every learner, since the list describes what deleting does, not what exists. "This can't be undone." sits directly above Continue, in flow, so it stays there at 200% text. The page runs past one screen on purpose; a dashed design-only line marks the 844 fold behind the content.

## Only subscriptions run the Paddle cancel first

Billing must stop before data goes, so for a Monthly or Annual subscription the server cancels through Paddle immediately (not at the period end) and only then deletes. A 90-Day Pass is a one-time purchase and a trial runs in the app, so neither has a Paddle step.

- **Subscription warning:** one heading, "Your plan stops first". The plan card is an object card (a TOM-64 tile plus the plan name). It differs from the TOM-55 status card on purpose: here the plan is something that ends, while Manage plan shows a status to read.
- **Pass frame:** "Your pass ends now, with 62 days left on it", with no Paddle line.
- **Copy inset:** holds the Annual, already-cancelled and trial lines.
- **No refund:** the Refunds row title states "Deleting doesn't refund anything" and links to the [TOM-47](TOM-47.md) Refund page. The app never computes eligibility.
- **Buttons:** "Continue to delete" is the neutral pill. The way out is a quiet text button, "Keep my plan, go to Manage plan", so the two never look the same.

## One neutral confirm acts on one tap

The confirm is the TOM-55 dialog: "Delete your account?", one sentence on the plan result and "This can't be undone.", then stacked, equal, neutral buttons labelled `Delete Account & Data` and "Cancel". There is no typed word and no hold, so "1-tap" in ch.04 holds: self-service with no ticket or email loop. Focus opens on Cancel with a visible ring. The dialog has `aria-labelledby` and `aria-describedby`, and at 200% it scrolls inside a max-height of `100dvh` minus the safe areas.

## After the tap the server owns the outcome

Delete · in progress says "Deleting your account..." and "You can close StreetThai. We'll email you when it's done, or if it can't be." That promise is true on every path, because the server retries both the Paddle cancel and the delete for 24 h and emails the result either way.

```mermaid
stateDiagram-v2
  [*] --> Cancel: subscription
  [*] --> Delete: pass, trial or Free
  Cancel --> Delete: Paddle confirms (or already cancelled)
  Cancel --> CancelFailed: still failing at 24 h
  Delete --> Deleted: transaction and cleanup job succeed
  Delete --> Stuck: still failing at 24 h
  CancelFailed --> [*]: email: nothing was deleted, plan still active
  Stuck --> [*]: support alerted, email with support address, Finish deleting stays
  Deleted --> [*]: confirmation email
```

- **Order:** the delete is one database transaction, then a retried cleanup job. That job removes what lives outside the database: push subscription records, the email contact and its send history, the in-app purchase record, and any server-side upload of the learner's own phrases. Recordings never reach the server.
- **Idempotency:** every attempt reuses one request key, so Try again and Finish deleting can never delete twice. Paddle's "already cancelled" counts as success, and an account already deleted goes straight to the result.
- **Backup date:** "13 Dec" is the server's deletion time plus 7 days, never the phone clock, and it is kept together with a non-breaking space.
- **Result:**
  - A check tile, "Your account is deleted", and a card listing the backup date, the confirmation email, the calendar event and the kept invoices.
  - One filled "Done" leads to the signed-out first run.
  - The app never says deleted before the server confirms.
- **Other phones:** the server answers `account_deleted`, not 401. Those phones clear themselves and show "This account was deleted" once, never the TOM-42 sign-in sheet, because signing in would create a new account. Progress pushed after the delete is rejected.

## Every error states the account's real state

- **Offline before sending:** the dialog keeps its title and both original buttons and adds "Deleting needs a connection. Nothing was removed." with a 16 info mark (the TOM-50 prompt-line exception in TOM-64).
- **Paddle cancel failed (subscriptions):** "We couldn't cancel your plan, so nothing was removed. Try again."
- **Delete failed after the cancel:** Delete · error says "Your plan is cancelled, but deleting didn't finish." It adds that Pro has ended, the account and data are still here until deleting finishes, and the server keeps retrying for 24 h.
- **Unknown result:** the screen stays on Deleting while the app polls the delete status, then shows the true state.
- **Second failure:** adds "Still not working? Email support@[domain]".
- **Partial failure in Settings:** `Settings · Account · deleting didn't finish` shows a "Deleting didn't finish" row and "Finish deleting". "Finish deleting" runs the connection check and the old-session re-auth first, then re-sends with the same request key. The plan card reads "Pro ended", a new plan-card state recorded in TOM-44 and TOM-55.

## Focus and announcements say each state once

- **In progress:** focus moves to the status heading (`tabindex=-1`) when the dialog closes. "Deleting your account..." is spoken by one polite live region that sits outside any `aria-busy` container.
- **Full-screen errors:** focus moves to the error heading, which is announced by that focus only, with no live region and no `role=alert`. Try again is never auto-focused, so a repeated Enter or a switch can't resend the delete.
- **Offline dialog:** focus moves to the inline error. The reading and Tab order is the drawn order (error, `Delete Account & Data`, Cancel).
- **Result:** focus moves to the H1.
- **Contrast:**
  - Light: `--muted-foreground` on `--card` is 6.2:1.
  - Dark, measured in `Delete · active plan warning · dark`: 11.4:1 on the pill and 5.8:1 for muted text.

## One local-clear list serves Delete and Clear this phone

Delete runs it after the server confirms, and Clear this phone runs it at once, offline included:

1. Ask other tabs over a BroadcastChannel to close their RxDB connections (and close on `versionchange`), then delete the IndexedDB databases.
2. Delete the user caches (pack audio, API responses, own-phrase audio), but keep the app-shell precache and the service worker so first run still opens offline.
3. Remove localStorage and sessionStorage keys and the session token.
4. Call `pushSubscription.unsubscribe()`; the server row goes on its next 410.
5. If a step is blocked, set a "clear pending" flag and retry on the next launch before anything reads local data.

The signed-out TOM-42 Settings now has a "Clear data on this phone" row (trash glyph, "Works offline"). Its dialog says "This removes StreetThai data from this phone only... If you signed in before, your account and progress stay on our server.", with "Clear this phone" and "Keep it". A polite region says "This phone is cleared" once.

## Seriousness comes from the words, not from red

There is no red text, button or glyph anywhere, following the TOM-55 neutral destructive rule and the TOM-64 rule that icons never use destructive colours. Buttons on cream screens are `--card` pills (`--dark-secondary` in dark, one step above the card surface). Dialog buttons stay TOM-55 `--secondary`. The only filled buttons are Done, Try again and OK, one per frame. The copy has no guilt, no confirmshaming and no exclamation marks. The re-auth inset draws the Google mark in grey only so no red appears; the build uses the official asset.

## Copy gap 30 holds the Delete strings

Copy "Gaps for the owner" 30 lists every new English line and asks:

- (b) the immediate Paddle cancel for subscriptions
- (c) the invoice wording and whether to name retention years
- (d) the four outcome emails
- (e) the 24 h re-auth and retry windows
- (f) the labels "Cancel", "Keep my plan, go to Manage plan", "Finish deleting", "Clear this phone" and "Keep it"
- (g) an Early Access pass deleted before opening day
- (h) the support domain and the "we'll finish it for you" promise
- (i) the no-restore policy

## Each screen borrows from Mobbin references, and the design skills shaped it

Links are in `Delete · notes`. All references are iOS screens.

- **Explanation:**
  - Borrowed: World App (deleted and kept cards), Tempo (glyph rows), Cleo AI (keep only what the law requires).
  - Rejected: checkbox gates and red buttons.
- **Plan warning:**
  - Borrowed: Deezer (plan row, then Continue), Dropbox (plain no-refund line), Cursor (Manage beside delete).
  - Rejected: DailyArt's confirmshaming.
- **Confirm:**
  - Borrowed: Dot and Headspace (one calm sentence, a strong Cancel).
  - Rejected: Notion's typed email and Glow's slide to delete.
- **Progress and result:**
  - Borrowed: Ahead (full-screen spinner), MoonPay (check badge, email line, neutral Done), Airalo (honest 7-day wording).
- **Errors:**
  - Borrowed: PlayStation App and Photoroom (neutral icon, one Try Again).
- **Clear this phone:**
  - Borrowed: Skype and Copilot (one sentence on what goes).
  - Rejected: Family's red warning.

Skills applied:

- `apple-design`: confirm only the one irreversible tap, and every waiting or error state has a way out.
- `emil-design-eng`: nothing celebrates a delete. Dialogs scale from 0.96, and the spinner stops under reduced motion.
- `mobile-native`: 52 pill targets, `env(safe-area-inset-bottom)` under footers, and no hover-only cues.
- `break-ui` thinking: the 66-character email, 200% text, and rows that always show.

## Two panel rounds took the design from 8.34 to 8.92

| Reviewer | r1 | r2 |
| --- | --- | --- |
| owner | 8.6 | 8.9 |
| ux | 8.4 | 9.1 |
| visual | 8.4 | 8.8 |
| a11y | 8.3 | 9.1 |
| adversary | 8.0 | 8.7 |
| average | 8.34 | 8.92 |

A polish pass followed round 2:

- The fold marker moved behind the content, with its label outside the artboard.
- The close-app promise was made true with the 24 h server end states.
- The error copy now says Pro has ended and the data is still there.
- Error headings are focus-only.
- "13 Dec" keeps a non-breaking space.
- Dark screen pills moved to `--dark-secondary`.

## Follow-ups go to infra, the product chapters and TOM-62

- **Retention:** server backups, database history and provider logs must keep personal data 7 days or less, or "Backups are gone within 7 days" can't be backed. This needs an ADR after ADR-0007, and a Linear issue so the line can't ship first.
- **ADR-0008:** sign-in is Google plus an email code. The consults flagged Apple on the TOM-42 screens; the TOM-42 update that drops Apple now covers the cloned re-auth sheet.
- **ch.04 §4:** it omits the Paddle cancel for subscriptions, the 24 h server retry and the confirmation email.
- **TOM-62:** the four outcome emails: the confirmation, "nothing was deleted, your plan is still active", "deleting didn't finish" with the support address, and the confirmation after a successful retry.
