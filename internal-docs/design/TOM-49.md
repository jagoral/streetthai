# TOM-49 hi-fi /muay-thai and /prices quiz pages at 390pt

The two cold quiz pages are public, prerendered pages that turn a visitor into an app learner. Each page plays one sample and has one filled "Start". It runs a short listening quiz on the [TOM-46](TOM-46.md) answer pattern, then ends on a count and one filled "Practise in the app". The frames live in the Paper file "Street Thai" on the new page "Cold pages", which [TOM-50](TOM-50.md) shares, in two bands under the page header. The panel reached an average of 8.9 in round 2, and a polish pass followed before approval.

## The Cold pages page holds these frames

**Band · TOM-49 · /muay-thai:**
- Screens: `Muay Thai · landing`, `Muay Thai · Kru calls`, `Muay Thai · question`, `Muay Thai · correct`, `Muay Thai · incorrect`, `Muay Thai · end`, `Cold quiz · needs sound` (shared by both pages), `Muay Thai · landing · in-app browser`.
- Annotations: `Cold quiz pages · index` maps every acceptance criterion to its frames. `Muay Thai · notes` holds the rules, references and design skills. `Muay Thai · states` is the DoD-7 table.

**Band · TOM-49 · /prices:**
- Screens: `Prices quiz · landing`, `Prices quiz · question`, `Prices quiz · correct`, `Prices quiz · incorrect`, `Prices quiz · result`, `Prices quiz · result · in-app browser`, `Prices quiz · result · waitlist`, `Waitlist · sign-up`, `Waitlist · joined`, `Waitlist · sign-up · invalid email`, `Waitlist · sign-up · couldn't send`, `Prices quiz · share card` (1080x1080).
- Annotations: `Prices quiz · notes`, `Waitlist · notes`, `Prices quiz · states`, `Share card · notes`.

The quiz frames on both pages are clones of TOM-46 `Prices · question`, `Prices · correct` and `Prices · wrong`. /prices keeps them unchanged apart from the [TOM-41](TOM-41.md) hint. /muay-thai changes the count ("n of 6"), the question, the English meaning tiles and the Replay name ("Replay call"), and hides the voice label because there is one Kru voice. The result frames are clones of TOM-46 `Prices · results`.

## The app is the goal, so every frame has one filled button

The thin slice is live, and Gate 4 counts paying, returning learners, so the end of each quiz sends people to the app, not to a list. The decision is in the TOM-37 Decisions Log, "Cold quiz pages (TOM-49)".

- **Landing:** "Start" is the only filled button. It has the same label on both pages. A sample Play sits above it, and nothing autoplays.
- **End and result:** "Practise in the app" is the only filled button. It opens First run (TOM-48) with nothing preselected, and its subline reads "Free to start. No account needed." on both pages.
- **Sign-in:** "Keep your progress" sits in the top bar of the end, result and waitlist frames. It opens the [TOM-42](TOM-42.md) `Sign-in sheet · from cold page`, which is not redrawn. It never shows before or during the quiz.
- **No tab bar.** The pages use the [TOM-47](TOM-47.md) public chrome: the wordmark, plus Privacy and Terms links.

## The waitlist lives on /prices only, under the result

The product manager decided where the waitlist lives and what it says. The copy is exact and shows no date.

- **Where it shows:** /muay-thai has no waitlist. On /prices the waitlist is a section that appears with the result only, so it never shows before or during the quiz. Every Waitlist frame is the result page scrolled down, with the share row above and "Practise in the app" still pinned.
- **The two buttons:** the result page has an outlined "Email me on opening day". It scrolls to the section and focuses the field, then hides while the section is in view, so the label never shows twice. The form's submit uses the same label, also outlined.
- **Sign-up:** there is one email field, tapping the button is the sign-up, and there is no checkbox. Under it sits "The app is open now. One email on opening day, when the full version launches. Nothing else." The Privacy link goes to TOM-47.
- **Joined:** "Check your inbox to confirm" replaces the form in place, repeats the email and takes focus on its title. There is no live region.
- **No "already joined" state.** Any email gets the same joined message, so the form never reveals who is on the list.
- **After confirming:** the section shows "You're on the list. One email on opening day."
- **Double opt-in:** the confirm email (subject "Confirm your opening-day email") is annotated for TOM-62.
- **Errors:** an invalid email shows on submit only, and the input gets `aria-invalid=true`. "Couldn't send" shows only after the request fails, as TOM-41 requires, and keeps the typed email.
- **Spam:** a honeypot field, Vercel BotID and a firewall rate limit. No CAPTCHA.

## The share card carries a count and nothing personal

The card is 1080x1080 on `--primary`.

- **Layout:** the wordmark at 64 is the one brand line. The library baht glyph is scaled into the corner. "13/15" is set at the TOM-46 display formula times 6 (`calc((var(--text-sound-lg) * 2 - var(--space-2)) * 6)`), above "Thai prices, heard right". The footer reads "Can you hear a Thai price?" and the page URL.
- **What it leaves out:** no name, date, place, misses, percent, rank or photo. The baht glyph is an icon under the owner's icons-everywhere rule, so "type-only" means no photos or art.
- **Size:** the numerals' cap height is about 28% of the card, and about 36% with the line under them.
- **Sharing:** the page prefetches the PNG and calls Web Share with the PNG file only, with no url, title or text, because iOS then offers Save Image. The link is printed on the card. Desktop falls back to "Copy link" and "Save image".
- **Tags:** `Share card · notes` holds the templated alt text ("Prices quiz: N of 15 Thai prices heard right. StreetThai."), og:title, og:description and og:image:alt for both URLs, plus a 1200x630 Open Graph layout.

## Audio needs one tap, and in-app browsers get a way out

- **Unlocking audio:** the first Play or Start tap resumes the one AudioContext and sets `navigator.audioSession.type = "playback"` before any await. Clips preload 3 ahead, and tiles wait for each clip's `ended` event as in TOM-46.
- **The hint:** the TOM-41 string "Can't hear it? Check volume or silent mode" sits under the sample Play and under Replay. The TOM-46 app frames don't need it, because the app handles the silent switch elsewhere through TOM-41. Cold pages often open in in-app webviews with the switch on, so these frames add it on purpose.
- **Plays:** row Plays keep the TOM-64 rest. Only the 80 hero Play on each landing is unfilled, which is the hero exception in Pattern · icons.
- **In-app browsers:** these frames add an "Open in your browser" row. LINE adds `?openExternalBrowser=1`. Android hands off with `intent://` to Chrome. iOS Instagram, Facebook and TikTok have no way out a page can trigger, so the same 44 row shows "Tap ••• then Open in browser". On the result, "Copy link" always comes first.

## Cold quiz · needs sound shows only when audio cannot play

The screen shows only when Web Audio is missing or decoding fails. Pages can't detect the silent switch, so the hint handles it instead.

- **Content:** a sound-off glyph, the h1 "This quiz needs sound" (which takes focus), a filled "Try again" and a text button "Skip the quiz".
- **Skip:** goes to the end or result screen with no count, showing only the funnel buttons.
- **Shared:** both states frames say the same.

## Kru calls 5 and 6 are researched placeholders for the Thai reviewer

Calls 1 to 4 come from the Copy page.

- **Calls 5 and 6:** the PM researched them using Muay Thai gym glossaries and Thai learner sites. Call 5 is สู้ ๆ sûu sûu, "Keep fighting": encouragement from the corner, not an order to attack. Call 6 is เตะ dtè, "Kick".
- **Landing sample:** ศอก sɔ̀ɔk, "Elbow". It is not a quiz call or a tile, so the landing gives nothing away.
- **Tiles:** each call has four English tiles, listed in Copy gap 9, and the frames shuffle their order.
- **Status:** every Thai line and Sound Spelling is placeholder - not audited, for the Thai reviewer. No Thai goes into `src/content`.

Questions for the reviewer, also in Copy gap 9:
- (a) Is การ์ด said with tone gàat or gáat?
- (b) Which word do trainers use for "punch": ต่อย, ชก or หมัด?
- (c) Is "Keep fighting" or "Don't give up" the better meaning for สู้ ๆ?
- (d) Is "Push kick" the clearest English for the teep?

## Copy gaps 9 and 22 hold every new string

- **Gap 9** holds calls 5 and 6, the landing sample, the 24 tile strings, the rejected candidates and the reviewer questions.
- **Gap 22** lists every English line on the page, including the exact waitlist copy from the Decisions Log, the confirm email, the alt and Open Graph strings, and the needs-sound copy.
- **Gap 22 owner questions:**
  - the two h1s and the eyebrows;
  - "about a minute" for 6 calls;
  - the waitlist heading;
  - the domain for the card and links.

## Pattern · icons gained two glyphs and one exception

On the page "Shell & Patterns", the library gains "share" (a box with an up arrow) and "sound off" (a speaker with a cross). Both use the 24 grid, stroke 2, with round caps and joins. Play states gain a note on the 80 hero Play exception. `Icon pass · index` lists all three as TOM-49 additions.

## Each screen borrows from Mobbin references, and five design skills shaped them

All links are in the notes frames.

- **/muay-thai:**
  - Borrowed: Speak (one sentence, then one button at thumb height), Babbel (word and meaning rows with a speaker, and missed and right groups that can each be replayed) and Polarsteps (only one row plays at a time).
  - Rejected: Nibble's illustrated tiles, and Speechify's mascot and percent.
- **/prices:**
  - Borrowed: Babbel web (one centred speaker), Brink (a type-only share card), Beli (one solid token block) and Microsoft Copilot (plain counts).
  - Rejected: Duolingo Year in Review (rank, rewards for sharing) and Udemy's confetti.
- **Waitlist:**
  - Borrowed: Digg (one field, one button), Stripe (the joined state replaces the form in place) and incident.io (a small check and one quiet action).
  - Rejected: Solflare's quests.

Skills applied:

- `apple-design`: Play comes before any ask, and the card carries nothing personal.
- `emil-design-eng`: no celebration motion. The only motion is the TOM-46 strip fade.
- `mobile-native`: 44 targets, a 16px email input and Web Share instead of a custom sheet.
- `design-taste-frontend`: type and real UI only, with no illustration.
- `break-ui`: 0 and full counts, long meanings, long emails and 200% text are noted in every notes frame.

## Two panel rounds took the design from 8.44 to 8.9

| Round | Version | owner | ux | visual | a11y | adversary | Avg | Gates |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | r1 | 8.6 | 8.4 | 8.4 | 8.2 | 8.6 | 8.44 | 6/6 pass |
| 2 | r2 | 8.8 | 9.1 | 8.7 | 9.1 | 8.8 | 8.9 | 6/6 pass |

A polish pass followed round 2. The waitlist submit took the exact label from the Decisions Log, and `Cold quiz · needs sound` gained the sound-off glyph and the "Skip the quiz" text button. Row Plays went back to the [TOM-64](TOM-64.md) rest state, with the 80 hero Play as the one exception. The Sound Spelling placeholder became plain text, call 6 got its four tiles, Copy gap 9 was cleaned up, and `Muay Thai · landing · in-app browser` was added.

## Five follow-ups go to the owner, Foundations, TOM-62 and later units

- **Owner and Thai reviewer:** Copy gap 9 questions (a) to (d) and the gap 22 owner questions.
- **Foundations:** add a display token, so the TOM-46 hero and the share card use `--text-display` instead of the calc formula.
- **TOM-62:** send the double opt-in confirm email from the updates subdomain, with the subject and body annotated in `Waitlist · notes`.
- **/muay-thai end share action:** the end screen has no share row or card, which is outside the acceptance criteria. A later unit should decide whether /muay-thai gets a "5/6" card like /prices.
- **TOM-50:** shares the "Cold pages" page and adds its own band below /prices.
