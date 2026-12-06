# TOM-42 hi-fi sign-in and account access at 390pt

Sign-in is one bottom sheet with three methods (Apple, Google, email), and an account is only ever asked for when it does something for the learner: a pass, keeping progress, or another phone. Free never needs an account. The frames live in the Paper file "Street Thai" on the page "Account & Checkout", in six group artboards in its own band (the page header lists every band, including TOM-43 and TOM-44). The panel reached an average of 8.88 in round 2.

Since TOM-64, `Home · progress restored` shows the download status tile, and both Home frames carry the pack mark and the settings cog tab; see `internal-docs/design/TOM-64.md`.

## The Account & Checkout page holds these TOM-42 frames

**Group · Sign-in sheet:** `Settings · signed out`, `Sign-in sheet · from paywall`, `Sign-in sheet · from Already have a pass`, `Sign-in sheet · from Already have a pass · no pass found`, `Sign-in sheet · from cold page`, `Sign-in sheet · from Settings`, `Sign-in sheet · notes`, `Settings · signed out · notes`.

**Group · Email:** `Email · enter email`, `Email · wrong email`, `Email · check your inbox`, `Email · link opened on another device or browser`, `Email · check your inbox · installed app or in-app browser`, `Email · check your inbox · wrong code`, `Email · link opened elsewhere · request from installed app or in-app browser`, `Email · link expired`, `Email · notes`.

**Group · Progress and errors:** `Sign-in sheet · in progress`, `Sign-in sheet · cancelled by user`, `Sign-in sheet · provider error`, `Sign-in sheet · offline`, `Progress and errors · notes`.

**Group · Installed app return:** `Installed app · finishing sign-in`, `Installed app · return to the app`, `Installed app · browser tab error`, `Installed app · sign-in didn't come back`, `Installed app · enter code from browser`, `Installed app · enter code from browser · wrong code`, `Installed app return · notes`.

**Group · In-app browser:** `Sign-in sheet · in-app browser`, `Sign-in sheet · in-app browser · copy link`, `In-app browser · notes`.

**Group · Session and new device:** `Sign-in sheet · session expired`, `Home · progress restored`, `Home · signed in`, `Session and new device · notes`.

**Annotations:** `Sign-in · index` maps every acceptance criterion to its frames and holds a path map (entry, method, outcome, landing). `Sign-in · states` is the DoD-7 table for each screen.

Every sheet uses the TOM-40 bottom sheet with a new header: a 28 leading slot (empty, Back or spinner) keeps the title on the same 40 lane in every step, so the title never jumps when email swaps in. The header is recorded on "Shell & Patterns" as `Sheet header · with reason line (added by TOM-42)`.

## Free has no account, and every entry says why it asks

The sheet opens from four places, and each states its own reason under the title: the paywall ("Your pass is saved to your account, so it works on any phone."), "Already have a pass", a quiet "Keep your progress" row on cold pages, and the Sign in row in Settings. There is no guest button and no age gate, because the learner is never forced to sign in to use Free (TOM-37 Decisions Log, sign-in entry). Progress lives on this phone until sign-in attaches it.

## Button order is fixed, with two logged exceptions

The order is Apple (the one filled button), Google, then email. A fixed order means the learner finds the same method in the same place on every sheet. There are two exceptions, both logged in the TOM-37 Decisions Log:

- **Session expired** shows "You used Google last time" and puts the last-used method first and filled, so the learner does not create a second account by accident. When the last method is unknown, the default order applies. The round-2 visual reviewer asked to restore Apple as the filled button here; that request was rejected because the exception is deliberate.
- **No pass found** has no filled button at all. The method that was just checked turns outlined and moves last, so nothing pushes the learner back into the account that has no pass.

## One email carries both a link and a 6-digit code

The email holds a link and a code because an iPhone opens mail links in Safari, which cannot sign in an installed app or an in-app browser. The link works only in the phone and browser that asked for it. In the installed app and in in-app browsers the inbox step leads with the code and says "The link opens in Safari. Use the code here." on iOS, or "The link opens in your browser" elsewhere. A link opened anywhere else lands on "Open the link on your phone", or "Type the code in StreetThai" when the request came from the app. Links and codes work once, for 10 minutes, and a new email invalidates the old one.

## The installed app opens a popup and keeps a code fallback

An installed iPhone web app has its own cookies, separate from Safari, so a plain redirect can sign in Safari and leave the app signed out.

```mermaid
flowchart TD
  Tap["Tap Apple or Google"] --> Wait["Installed app · finishing sign-in"]
  Wait -->|"BroadcastChannel success"| Toast["Sheet closes into the sign-in toast"]
  Wait -->|"Result lands in Safari"| Return["Safari: return to the app + 6-digit code"]
  Return -->|"App polls pending id, or learner types code"| Toast
  Wait -->|"Provider fails in the Safari tab"| Error["Sign-in sheet · provider error"]
  Wait -->|"Window closed, no result"| Back["Sign-in didn't come back: Try again, Use email code instead"]
  Wait -->|"About 75 s, no result"| Timeout["Same frame: Try again, Enter the code from your browser"]
```

`window.open` runs synchronously in the tap handler so the window stays inside the app. The app holds a secret pending id and polls it, so a failure in the Safari tab reaches the app by itself, and the tab only says "Go back to StreetThai to try again." The platform split uses `display-mode: standalone`, not the user agent.

## In-app browsers hide Apple and Google

Apple and Google sign-in fail inside Instagram, Facebook, TikTok, WhatsApp and LINE browsers, so the sheet hides them instead of letting them fail. Email is the filled button, because the code works there. The second button is "Open in Safari" in LINE (it honours `?openExternalBrowser=1`) and "Copy link" elsewhere. "Copy link" changes to "Copied" for 4 s, announced by a polite live region in the sheet. The "Link copied" toast is a visual mirror, marked `aria-hidden`, so the change is announced once.

## Progress merges without asking

Sign-in merges the phone's progress into the account with no dialog: review logs and saved phrases are combined and de-duplicated by id, schedules are recomputed from the full log, and food exclusions are combined and never removed silently. The plan is always the account's. Home · progress restored shows "Your progress is on this phone now" once, only when the account brought progress this phone did not have; otherwise Home · signed in shows "Signed in as <email>". The "Works offline" badge follows the cache rule (TOM-37 Decisions Log, badge entry) in both frames: it shows once the pack audio is cached on this phone, and sign-in never hides it.

## "Already have a pass" checks the account before it merges

On this path the app checks the account for a pass before attaching this phone's progress. If there is no pass, nothing merges and the learner is signed straight back out, so a wrong account never collects progress. The sheet stays open with "This account has no pass. Try another way." (role=alert, focus on it), and choosing another method is a fresh sign-in.

## Session expiry never interrupts review

Sessions last 7 days and extend on use. Review, listening and everything local keep working without a session, so the session-expired sheet appears only when the server is needed: checkout, restoring a pass, or account settings. It keeps the current screen, holds the failed action, and retries it after sign-in.

## Copy only says what is true

- "Sign-in needs a connection" shows only after a request fails (about 8 s), because the web cannot know earlier (TOM-41 rule).
- "Nothing changed here" on the didn't-come-back sheet is true because no partial account state exists, and no frame promises that progress is safe.
- No copy says "magic link", "OTP", "session" or "token", and none claims the email link opens the app or that sign-in through Safari signs in the app.
- A learner who cancels a provider window sees the sheet unchanged, with no warning.

## Copy gap 14 asks four questions, from the sign-in email to Hide my email

Copy "Gaps for the owner" 14 holds every English string on these frames and asks four questions:

- (a) confirm "scores" in the cold-page reason (fallback "phrases and progress");
- (b) the sign-in email itself (subject, body, the WICG code line) is unwritten (later: TOM-62);
- (c) Apple "Hide my email" can create a second account: build a "Link email" flow later, or rely on the pass-sheet line and the session sheet's last-used method (fallback: the latter);
- (d) legal line wording and links depend on TOM-47.

## Each group borrows from iOS references, and five design skills shaped them

All references are iOS screens from Mobbin, with links in each group's notes frame:

- **Sign-in sheet and Settings:**
  - Borrowed: Lifesum and Cal AI (Apple as the one filled row, the rest outlined at the same size), Photoroom (title plus one reason line), Coursera and NYT Cooking (account status as a plain row at the top of Settings).
  - Rejected: Wolt (two filled buttons and a guest button) and Duolingo ABC (a loud sign-out button).
- **Email:**
  - Borrowed: Alma (email stays in the same sheet), Sora (one code field, quiet resend), Swarm (resend countdown), Substack (link or code in one sentence) and Yahoo News (error line under the field).
  - Rejected: Substack's six code boxes and "Open email app", which a web app cannot do reliably.
- **Progress and errors:**
  - Borrowed: Kraken (inline message above the actions, form intact) and Comet (the sheet stays while a method runs).
  - Rejected: adidas (blocking error modal) and Plenty of Fish (illustrated full-screen error).
- **Installed app:** borrowed Lime (a code as the way out), Sora (a visibly separate sign-in window) and Spotify for Creators (saying how long the code works).
- **In-app browser:** borrowed Yubo (the alternative at the same width) and Fixtured (email as the whole sign-in).
- **Session:**
  - Borrowed: Meta AI (re-auth over the current screen with the user's initial) and Vocabulary ("keep it when you switch phones").
  - Rejected: Binance (warning and error code) and CapCut (a toast that says nothing about your stuff).

Skills applied:

- `apple-design`: show the common path first and go one level deeper inside the sheet; every waiting state has a way out.
- `emil-design-eng`: the content swap inside the sheet is a 200ms cross-fade, and button press is 100ms scale(0.97), never on keyboard actions.
- `mobile-native`: 16px inputs with the right `inputmode` and `autocomplete`, 44pt targets, and the sheet follows `visualViewport` above the keyboard.
- `gestures`: the TOM-40 sheet dismisses on distance or velocity with the scrim linked to the drag.
- `break-ui` thinking: the 66-character email wraps and is never truncated, and every group annotates 200% text.

## Two panel rounds took the design from 8 to 8.88

| Round | Version | owner | ux | a11y | adversary | visual | Avg | Gates |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | r1 | 8.3 | 8.1 | 8.3 | 7.4 | 7.9 | 8 | 6/6 pass |
| 2 | r2 | 9.1 | 8.8 | 9.1 | 8.6 | 8.8 | 8.88 | 8/8 pass |

The round 2 blockers were fixed in Paper before approval. One request was rejected: restoring Apple as the filled button on session expired, because the last-used exception is logged in the TOM-37 Decisions Log.
