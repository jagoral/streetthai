# TOM-58 hi-fi Add a phrase, Beta Tone Card, My cards and /try at 390

A learner types English or pastes Thai from a chat, taps Make card, and gets a Beta Tone Card they can hear: the meaning, Sound Spelling tone pills and Play, saved to My cards without a Save button. The same capture card runs on the public `/try` page, and any card can be reported. The frames live in the Paper file "Street Thai" on the page "Add a phrase". The panel reached an average of 8.94 in round 2, and a polish pass followed before approval.

## The Add a phrase page holds one band with one row per acceptance criterion

**Band · TOM-58 · Capture** runs one row per AC, and a sixth row holds the annotations and the one tall inset.

- **AC 1, capture and card:** `Add a phrase · empty`, `· English typed`, `· Thai pasted, numbers hidden`, `· making card`, `Beta Tone Card · saved toast`, `· result`, `· about this card`, `· More sheet`, `· prompt copied`
- **AC 2, states and limits:** `Add a phrase · offline queued`, `· not recognised`, `· server error`, `Add a phrase · counter (Free, 3 of 10 left)`, `Add a phrase · limit reached (Free)`, `Beta Tone Card · number hidden`
- **AC 3, My cards:** `My cards · list`, `My cards · empty`, `My card · detail`, `My card · delete confirm (Free)`, `My card · audio locked (Free)`, `My card · offline Play (Free, inset)`, `My cards · pending failed (inset)`
- **AC 4, /try:** `/try · landing`, `/try · browser check`, `/try · check failed`, `/try · result`, `/try · limit reached`, `/try · check failed twice (inset)`
- **AC 5, Report a mistake:** `Report · reason sheet (Beta card)`, `Report · sent toast`, `Report · offline queued`, `Report · reason sheet (studio card)`
- **Annotations:** `Capture · states` (DoD-7), `Capture · notes`, `Capture · index` and `Capture · 200% text`, the only frame taller than 844, with an "844 fold" label

Every 390 screen is exactly 844 tall and has at most one filled primary. All Thai and Sound Spelling carry the label "placeholder - not audited" until the Thai review in Copy gap 32. The TOM-44 Add a phrase frames on Account & Checkout and the old "later: TOM-58" tags on Shell & Patterns, Food & Messages, Home and Desktop now read "see TOM-58 · Capture".

Every screen is a clone where a source exists:

| Part | Source (cloned) |
| --- | --- |
| Input shell, counter line, limit sheet, locked row | [TOM-44](TOM-44.md) `Add a phrase · Free · 3 of 10 left`, `Pattern · limit reached`, `Pattern · locked row` |
| Beta Tone Card and My card detail | J5.1 Phrase card (v2), page Journeys |
| More sheet and the Report entry | J5.4 More options sheet (v2), page Journeys |
| Studio card behind the studio Report sheet | J5.1 Phrase card (v2), exact clone |
| Sheet, toast, neutral confirm, top bar | [TOM-40](TOM-40.md) patterns |
| Making skeleton, "Needs a connection" | [TOM-41](TOM-41.md) `Skeleton · card` and the offline audio state |
| `/try` shell | [TOM-49](TOM-49.md) cold-page shell |
| auto-voice badge | [TOM-50](TOM-50.md) voice chip |
| My cards list cards and the Play sibling | [TOM-57](TOM-57.md) soft cards |
| Soft selection (redaction chip, Report options, listened chip) | [TOM-52](TOM-52.md) |
| Disabled Make card | [TOM-48](TOM-48.md) shared disabled look |

## Capture is one native textarea with no Paste button

The input is a native textarea at 16px, so iOS never zooms, with `lang="th"` set once Thai is detected. There is no Paste button, because `clipboard.readText` triggers the iOS Paste callout and a Chrome permission prompt; native long-press paste is the way in. Make card is the one filled primary and text only (TOM-64: no icon on a primary), and the word "decode" never reaches the learner.

- **Long paste:** over about 200 characters a persistent line under the field reads "Paste one message at a time", linked by `aria-describedby`. It is never placeholder text, so it does not vanish while the learner edits.
- **Notice:** "What you paste makes the card and isn't stored." sits under the field on every capture frame, as ch.04 requires.
- **Making:** the TOM-41 skeleton appears in the result slot after 300 ms and "Making your card" is announced once. "Still working" is announced once at 8 s, and the server error replaces it at 20 s. Cancel shows from the start, keeps the text, is not counted and returns focus to the field.

## Hidden numbers read as "···" in the field, on the card and in My cards

The redaction chip "Hide phone and room numbers" appears only when the text has digits and is on by default (owner question 1). Phone and room digits are replaced in the field text by "···" before anything is sent, so the field literally contains what is drawn and no chip sits inside the textarea. A note line under the field, "1 number hidden. It stays on your phone.", is announced once. Digits before บาท or ฿ and times stay, so prices and times still teach.

On `Beta Tone Card · number hidden` the headline reads "AC isn't cold. Room ···". The hidden number is a neutral tile with a thin edge and the hash glyph, it plays nothing, and the line under the pills says "Numbers you hid don't play." The card offers no redo, because making it again would spend another add and leave two cards. The My cards row reads "AC isn't cold. Room ···" to match. [ch.09](../product-vision/09-nlp-pipeline-and-qa-eval.md) teaches room numbers digit by digit, so that conflict is part of owner question 1.

## Beta cards follow ADR-0006: no Thai script by default

The default Beta Tone Card is ear-first under [ADR-0006](../../docs/adr/0006-one-focus-per-screen.md) and J5.1: the meaning, the Sound Spelling tone pills, and Play as the hero. The Thai is one tap away in More > Show the vendor, as on studio cards. The only Thai on screen by default is what the learner pasted into the input.

- **Label:** "Beta Tone Card (auto-generated)" is a quiet 44 row with the sparkle mark under the meaning. It opens "About this card": "Made automatically from what you typed. Tones can be wrong. Ask a Thai friend if unsure." plus a line on the computer voice and dashed tones.
- **Check tone:** one chip per low-confidence syllable, neutral with a dashed edge, never yellow (owner question 2). The matching pill gets a dashed border so colour is never the only cue. A tap plays that syllable alone, and the chip then shows the soft selection with a check. The example uses sèt, because the two ʉ crossbars in rʉ̌ʉ merge at size (Copy gap 31 h). "How to read this" sits beside the chip as a 44 link.
- **auto-voice:** a static badge on the now-playing line, named "auto-voice, computer voice". It has no info glyph, because it is not a button.
- **Hidden on Beta:** Checked by a teacher, Voice and Local Tip.
- **Saving:** the card auto-saves once written (owner question 4). The TOM-40 toast "Saved to My cards" with View confirms it, and there is no Save button competing with Play.
- **More:** Show the vendor, "Ask a Thai friend to verify" (the ch.07 wording; Web Share with the Thai, the English and "Does this sound natural?", no link; without `navigator.share` it copies and shows "Copied"), "Practise talking in ChatGPT" (J5.4 wording, owner question 3: `writeText` of a prompt with the card's Thai and English inside the tap, never the raw paste, then "Prompt copied" with an "Open ChatGPT" link), Report a mistake, and Delete card last.

## Toasts never cover a control

A toast with an action follows the TOM-40 rule: it stays until it is used, the learner scrolls, the learner taps elsewhere, or the next action happens. It sits 12 above the dock. Card content is top-aligned with "How to read this" beside the Check tone chip, so the toast stays clear of Try from memory, Word by word and every other control. The offline Report toast "It sends when you're online" has no icon, because TOM-64 allows a toast icon only for success and a queued send has not succeeded yet.

## One error rule: the footer button recovers, the inline area only explains

On every error frame the recovery action is the filled footer button, and the inline area holds the message only. Its icon tile is not interactive and uses info or cloud off, never refresh, so nothing in the message reads as tappable. The tile follows the [TOM-41](TOM-41.md) inline state pattern, where the `Pack · storage full` card carries a 40 status tile that is never a tap target. The TOM-64 rule against icons on error and 404 bodies covers page-level bodies such as `Error · generic` and `404 · 390`, which stay bare.

| Frame | Inline message | Footer |
| --- | --- | --- |
| `Add a phrase · offline queued` | "Saved. Your card is made when you're back online." | Open My cards |
| `Add a phrase · not recognised` | "We couldn't read that. Type it in English, or paste Thai script." | Edit text |
| `Add a phrase · server error` | "Couldn't make the card." and "Your text is still here." | Try again |
| `/try · check failed` | "We couldn't check this browser." | Try again |
| `/try · check failed twice (inset)` | the same message | Open StreetThai, with Try again and Copy link as text |

Not recognised keeps Make card `aria-disabled` until the text changes, and Edit text focuses the field. If "Not detected" is known before the tap, the hint shows early and Make card stays disabled. A partly unknown phrase still makes a card, with Check tone chips. Nothing on an error frame is counted. An offline add is sent the next time the app is open and online, because iOS has no background sync.

## Limits are the TOM-44 counter and sheet on the real input

`Add a phrase · counter (Free, 3 of 10 left)` and `Add a phrase · limit reached (Free)` clone the TOM-44 counter line and limit sheet onto the TOM-58 input, so the hi-fi loop exists in one place. Free has 10 adds for life, `/try` included, never reset (owner question 5). Pro adds 150 a month from the plan start, and at 0 the TOM-44 `Limit reached · Pro at 0` sheet shows the reset date. An offline add at last-known 0 shows the limit sheet (owner question 8).

## My cards shows the queued input until the card is made

The list uses soft cards with no dividers, newest first, a Play sibling on each made card, and a Beta pill on captured cards. Trailing chevrons are vertically centred on multi-line cards (TOM-64).

- **Pending row:** it shows what the learner queued, as typed, with "Waiting for a connection" and the clock pill. It has no meaning yet, no Play and no chevron, and it is not a link.
- **Failed row:** when a queued add later fails, the row reads "Couldn't make this card." plus the reason, and the action matches the reason: not recognised offers Edit text, server error offers Try again, and limit reached opens the TOM-44 limit sheet. Remove is always there with no confirm, because nothing was counted. The learner finds out from the row and, the next time the app opens, from the toast "A waiting card couldn't be made" with View.
- **One polite word:** every row ends in kâ or ká by the TOM-50 rule, ค่ะ on statements and คะ on questions, with นะคะ taking ká.
- **Empty:** the TOM-64 cards glyph, its My cards mapping, in a 64 tile on `--card` (the TOM-64 rule for a tile on the page background), "No cards yet", "Save phrases you want to say back." and the one filled Add a phrase.
- **Delete:** the TOM-40 neutral confirm, word for word: "Delete this card?" and "It leaves My cards and its review history goes with it. You can't undo this." Free adds "It still counts toward your 10."; Pro adds nothing. There is no red and no Undo, because a delete gives no phrase back.
- **Kept-on-phone audio is Pro (owner question 6):** Free offline Play shows the TOM-41 "Needs a connection", and More carries the TOM-44 locked row "Keep audio on this phone". Captured cards stay reviewable after a plan ends and are never Paused.

## /try is ear-first and claims nothing it cannot keep

`/try` is the TOM-49 cold page with no tab bar. It shows Sound Spelling and audio only, with no Thai script and no More, so the purpose line says "Hear how to say it, with its tones." The eyebrow "Try it free, no sign-up" has no icon.

- **AI disclosure:** the result card keeps the "Beta Tone Card (auto-generated)" label row, the Check tone chip and the auto-voice badge, as on the in-app card. ADR-0009 (`0009-ai-generated-content-and-preview-audio.md`, on main) requires a visible Preview Audio badge, and EU AI Act Art. 50 requires generated content to be disclosed, so `/try` drops no part of it.
- **Result:** the J5.1 three-lane transport with Play centred and filled as the one primary; the Hold lane stays empty at the same width because `/try` has no mic. Below the card a quiet text banner on the background reads "Get the app to make and keep your own cards.", with Get the app and Make another as 44 text buttons. Nothing says the `/try` card is kept or carried over.
- **Browser check:** managed mode with `appearance: interaction-only`, run on the Make card tap, with the script loaded on first focus and the token verified on the server. A challenge shows only when needed, inline as "Quick check", never as a modal. The words never name the vendor or say captcha.
- **Failure:** focus moves to the message and the footer reads Try again. After 2 failures the footer offers Open StreetThai, so the flow never dead-ends. Open StreetThai leads to the app's own sign-in, which does not run the `/try` browser check, so a browser that failed is not blocked again. Copy link, with the toast "Link copied", shows only inside an in-app browser.
- **Limit:** a TOM-44 sheet clone, "You've used your free 10. Get the app to make and keep your own cards. Pro lets you add 150 a month.", with Open StreetThai filled and See Pro as text. The copy never says how the limit is counted.

## Report works on Beta and studio cards with reasons only

Report a mistake opens from the More row, where the flag glyph sits; the sheet title "What's wrong?" has no icon, under the TOM-64 no-icons-on-headings rule. Five soft-selection option cards with glyphs replace radios: Wrong tone (pitch line), Wrong sound spelling (type), Wrong meaning (speech), Audio sounds wrong (headphones) and Something else (more). There is no free text, for privacy (owner question 7). "Sends this card and your reason." sits above Send, the one filled primary, which is enabled after a choice. `Report · reason sheet (studio card)` sits over an exact J5.1 clone, and "Checked by a teacher" lives only in the More sheet. After an offline send the sheet closes back to the card, and More shows Reported the next time it opens. J5.4 keeps the Report row hidden until this ships.

## Deviations from the brief are logged with their reasons

These are recorded in the TOM-37 Decisions Log entry for TOM-58:

- **No sparkle on Make card:** TOM-64 bans icons on a filled primary, so the sparkle marks the Beta label row and the Beta pill instead.
- **Toast timing:** the saved toast with View follows the TOM-40 persistence rule instead of the brief's 4 s.
- **Thai on the Beta card:** removed in round 1 to follow ADR-0006 and J5.1; the brief had shown it.
- **Composite paste example:** the pasted Thai joins the ch.07 line แอร์ไม่เย็นค่ะ and the ch.09 room fragment ห้อง.
- **Audio locked:** `My card · audio locked (Free)` is the More sheet with the locked row, plus a separate inset for offline Play.
- **Error recovery:** one filled footer action per error frame, replacing the brief's inline actions.
- **Free 10 counting on `/try`:** the copy never says the limit is counted per browser.

## The states table covers five states per screen

`Capture · states` is the DoD-7 table, with "because" on every N/A:

- **Add a phrase:** Loading is `· making card`; Empty is `· empty`; Error is `· not recognised` and `· server error`; Offline is `· offline queued`; Locked is the counter and limit frames, also at last-known 0 offline.
- **Beta Tone Card:** Loading is the making card, with audio loading on the first Play; Empty is N/A because the card exists only once written; Error covers the share fallback, a failed prompt copy and TOM-41 audio errors; Offline keeps the saved card with "Needs a connection" on Play; Locked is N/A because a written card never locks.
- **My cards and My card:** Loading is N/A because cards render from the local store at once; Empty is `My cards · empty`; Error is the failed pending row; Offline is the pending row and offline Play; Locked is N/A for the list, and kept-on-phone audio is `My card · audio locked (Free)`.
- **/try:** Loading reuses the making card; Empty is `/try · landing`; Error is the check-failed pair; Offline is N/A because a loaded cold page is online and nothing is queued without a local store; Locked is `/try · limit reached`.
- **Report:** Loading and Empty are N/A because Send closes at once and the reasons are fixed; Error keeps a rejected send in the queue; Offline is `Report · offline queued`; Locked is N/A because reporting is free.

## Accessibility is drawn, not only labelled

- **Language and Sound Spelling:** `lang="th"` goes on every Thai run (the input and Show the vendor). Sound Spelling is `aria-hidden`; the meaning and the Play names carry the content.
- **Targets:** every inline action is drawn at 44 or more with 8 between targets, including Check tone, How to read this, row actions, toast actions and the `/try` text buttons.
- **Names:** Check tone keeps its visible label first, "Check tone, syllable 3 of 6", with the description "Plays this syllable alone", and adds ", listened" after playing; it is not `aria-pressed` and never reads Sound Spelling. The redaction chip is a switch with `aria-checked`. Play siblings in My cards are "Play: <meaning>". Report options are a radiogroup.
- **Focus and announcements:** the making state is `role=status` and announced once, focus moves to the meaning on the result, and errors are inline with `tabindex=-1` and take focus. When the `/try` challenge appears, the Quick check slot (`role=group`, the vendor iframe titled) takes focus and "Quick check before we make your card" is announced once.
- **Sheets and dialogs:** sheets follow TOM-40 (title focus, focus trap, history entry, 44 Close); the delete dialog takes initial focus on Keep card.
- **200% text:** `Capture · 200% text` shows the pills reflowing to two per row, the footer staying above the keyboard while it takes under 25% of the visible height, the dock unpinning to the end of the content, and the toast action wrapping under its text.

## Copy gap 32 holds the strings and eight owner questions

Copy "Gaps for the owner" 32 lists every new English string, the accessible names and the Thai sources: [ch.07 §3C](../product-vision/07-ux-wireframes-and-core-flows.md) messages 3, 5 and 6, the Copy · Phrase Card "Your line", and [ch.09](../product-vision/09-nlp-pipeline-and-qa-eval.md) for the room number. All Thai and Sound Spelling are labelled "placeholder - not audited". The questions, each drawn with its fallback:

1. Redaction default. Fallback: on, keeping baht and time digits. This conflicts with ch.09, which teaches room numbers digit by digit, and a hidden number cannot be learned from that card.
2. Check tone chip colour, where ch.07 says yellow. Fallback: neutral with a dashed edge.
3. The ChatGPT row label. Fallback: the J5.4 wording "Practise talking in ChatGPT", not the ch.05 "Practise in ChatGPT Voice".
4. Auto-save against an explicit Save. Fallback: auto-save, and a delete gives no phrase back.
5. The `/try` allowance. Fallback: it shares the Free 10.
6. Whether Free cards keep audio on the phone. Fallback: no.
7. A free-text note in Report. Fallback: reasons only.
8. An offline add at last-known 0. Fallback: the limit sheet.

## Each screen borrows from Mobbin references, and four design skills shaped it

Links are in `Capture · notes`. All references are iOS screens unless marked.

- [Apple Translate input card](https://mobbin.com/screens/cf689737-095a-4b23-895c-7d60fc5a3ee8): one rounded input card with a clear button and one filled primary; its language chevrons were rejected because the language is detected.
- [Klook Bee (Beta)](https://mobbin.com/screens/ea8f4e8d-c133-4722-88ea-071f7d1ba921): a small Beta pill and soft verdict chips, the model for Check tone; its saturated purple was rejected.
- [Google AI Overview](https://mobbin.com/screens/80192158-e12d-4716-a4bb-61dbc8ddb34c): a sparkle with a label and one muted disclosure line; the stacked feedback bar and toast were rejected.
- [Beside Saved Replies, empty](https://mobbin.com/screens/fdbb73d2-2609-4860-b095-e40362df5898): an icon in a soft circle, a title, one line and one full-width button.
- [Imprint Report sheet](https://mobbin.com/screens/af7c5fec-f207-4e14-9d10-b05346cacfc0): learning-content reasons under a flag; its divider rows with chevrons became soft option cards.
- [Alta Delete item sheet](https://mobbin.com/screens/529ac58a-c13e-426a-99a9-d57f190b97c4): one consequence line and two equal buttons; the red fill was replaced by the TOM-40 neutral confirm.
- [Quo deleted toast](https://mobbin.com/screens/304d3dfc-8227-4035-979b-4d85a52d8958): a dark pill toast; Undo on delete was rejected because no phrase comes back.
- [Telescope usage limit (web)](https://mobbin.com/screens/df9f222f-adfb-48c8-b54a-2cd39a327899): an honest counter and a quiet secondary; the centred desktop modal and daily limits were rejected.

Mobbin has no strong browser-check reference, so the inline Quick check follows general practice.

Skills applied:

- `apple-design`: feedback in its four kinds (status while making, a completion toast, inline errors next to their cause), a confirm only for the irreversible delete, and a skeleton that keeps the card's place.
- `emil-design-eng`: the result replaces the skeleton with a 200 ms opacity cross-fade and no shimmer, press feedback is scale(0.97) at 160 ms, and the listened check swaps without animation.
- `mobile-native`: a 16px input, native paste, `user-select: none` on chips and buttons with the Thai left selectable, and toasts, sheets and the footer above the safe area and the keyboard.
- `design-taste-frontend` for `/try`: the h1 names what the visitor gets, one hard fact on the first screen ("free, no sign-up"), the real product UI instead of an illustration, and one main action per screen.

## Two panel rounds took the design from 8.04 to 8.94

| Round | owner | ux | a11y | visual | adversary | Avg |
| --- | --- | --- | --- | --- | --- | --- |
| r1 | 8.4 | 7.8 | 8.0 | 8.4 | 7.6 | 8.04 |
| r2 | 8.9 | 8.9 | 9.1 | 9.1 | 8.7 | 8.94 |

Gates: 6/6 pass.

The three biggest changes the panel drove:

- **One error rule:** round 1 mixed inline links with a live Make card, so recovery sat in two places. Every error frame now has one filled footer action and an inline message only, and `/try` never dead-ends.
- **Ear-first `/try` with honest claims:** round 1 made "Save it in the app" the filled primary above a dimmed Play and promised the card would be kept. Play is now the centred hero, the banner is quiet text, and nothing claims a carry-over.
- **Honest data on screen:** the pending row now shows the queued input instead of a meaning that cannot exist offline, every My cards row uses one polite word, the number-hidden path has its own card, and the counter and limit sheet exist in hi-fi on the real input.

A polish pass followed round 2. Hidden numbers read "···" in the field, the headline and My cards, with a hash tile and "Numbers you hid don't play." My cards empty went back to the TOM-64 cards glyph on a `--card` tile. The studio Report sheet sits over an exact J5.1 clone. Each pending failure got its own action and a next-open toast, and the offline copy became "Saved. Your card is made when you're back online."

## Follow-ups go to the build, the Thai review and the owner

- **ChatGPT hand-off on a real phone:** check whether "Open ChatGPT" opens Safari from an installed PWA on iOS, and keep it a plain link with no await before it.
- **hɔ̂ng Thai review:** the Sound Spelling hɔ̂ng (ห้อง, falling) on the number-hidden card and in My cards is the maker's reading and needs the Thai reviewer, along with every "placeholder - not audited" line.
- **Copy gap 32:** the owner answers questions 1 to 8; until then the fallbacks above are what is drawn.
