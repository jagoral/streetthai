# TOM-43 hi-fi paywall, plan picker and checkout handoff at 390pt

The paywall is one screen with one filled button. The 90-Day Pass comes first and is preselected, and the buy label follows the chosen plan. The trial is a text button that runs in the app with no Paddle involvement. Paddle draws its own checkout overlay. The app draws only the screens around that overlay, and it never calls a pass active until the server confirms it. The frames live in the Paper file "Street Thai" on the page "Account & Checkout", in four group artboards from y 40000, below TOM-42 (y 0 to 18000) and TOM-44 (y 20000 to about 34000). The panel reached an average of 9.0 in round 2.

## The Account & Checkout page holds these TOM-43 frames

**Group · Paywall (y 40000):** `Paywall · default` (the 390 x 844 first view), `Paywall · matrix open` (the full scroll), `Paywall · Monthly selected`, `Paywall · extend mode`, `Paywall · notes`.

**Group · Consent and legal (y 43000):** `Paywall · consent unchecked (buy disabled)`, `Paywall · consent checked (buy enabled)`, `Paywall · outside EU (no consent box)`, `Consent and legal · notes`.

**Group · Checkout (y 46000):** `Checkout · signed out, sign-in first`, `Checkout · Paddle overlay handoff`, `Paywall · in-app browser (Apple Pay note)`, `Checkout · overlay closed without paying`, `Checkout · activating your pass`, `Checkout · activation taking long`, `Checkout · payment success`, `Paywall · payment received, still unlocking`, `Checkout · payment failed`, `Checkout · offline at checkout`, `Paywall · starting trial`, `Paywall · trial started`, `Checkout · notes`.

**Group · Early Access (y 49000):** `Paywall · Early Access`, `Paywall · Early Access bought, before opening day`, `Early Access · notes`.

**Annotations (x -1600):** `Paywall · index` maps every acceptance criterion to its frames and holds the path map. `Paywall · states` is the DoD-7 table for each screen, and every N/A in it carries its reason.

Every group has a notes frame with Mobbin references, design skills and worst cases. TOM-44's `Paywall - later: TOM-43` placeholder now ends with "Now drawn: see TOM-43 Paywall · default (updated by TOM-43)". The TOM-42 frames are unchanged.

## Reused patterns come from the earlier units

TOM-43 draws no new component. It reuses these:

- **TOM-40:** the status bar, `Pattern · bottom sheet` with TOM-42's `Sheet header · with reason line` (success, taking long, still unlocking and the Early Access sheet are clones of TOM-44's limit sheet), `Pattern · toast`, and `Pack · Free` as the backdrop for the screen that raised the paywall.
- **TOM-41:** the inline "needs a connection" message.
- **TOM-42:** the sign-in sheet from the paywall, and the in-app browser Copy link pattern.
- **TOM-44:** the reason lines its locks pass in, the pass date format ("90 days left - until 6 Mar"), "Your pass does not renew." and `Pass · extension confirmed`.

## One filled button, and the label names the plan

Buy is the only filled button on every paywall frame. Its label is "Get 90-Day Pass - $19.99", "Start Monthly - $9.99/mo", "Start Annual - $59.99/yr" or "Extend by 90 days - $19.99", so the learner always sees what the tap costs.

The trial is a text button with the exact ch.02 wording, using the house hyphen: "Start 7-Day Free Trial - No Card Required". It needs no consent box, so it stays enabled while buy is disabled. It is hidden in extend mode, in Early Access and once the account has used its trial.

The layout has no crossed-out prices, ribbons, savings percentages, per-day maths or countdowns.

- **First view:** plan rows are 64 tall, so `Paywall · default` fits everything from Close to the trial button inside 844.
- **Matrix:** "What happens after it ends" expands in place. The footer is sticky, so buy never leaves the screen.
- **Single-plan rows:** extend mode and Early Access show their one plan as static text with a 1.5 `--border`, not as a one-option radio.

## The matrix keeps ch.02's labels and says the values plainly

The four matrix labels are ch.02's "Exact Post-Expiry Matrix" rows, word for word. The values are in plain words, without "FSRS" or "(active account)". Labels are medium weight and values are `--muted-foreground`, in a `dl` that the disclosure button controls with `aria-controls`.

Row 4 deviates from ch.02 on purpose. It reads "Pause cleanly on expiry; resume when you extend (early extensions stack on remaining days)." ch.02's version promised that nothing is lost and that resuming is instant. The first breaks the rule that no copy promises progress is safe, and the second is false because activation waits for the server.

When Monthly or Annual is selected, the row reads "After a 90-Day Pass ends". In Early Access, row 4 adds "Early Access: Pack 4 stays yours."

## Art. 16(m) consent is a plain row above the footer

The consent box is a native checkbox inside a label. It is unchecked by default and drawn as the last plain row above the footer: a `--border` hairline on top, no card, and `--text-ui-sm` in `--foreground`. The text is the European Commission model wording, which names both immediate performance and the loss of the right of withdrawal. "Lose" is legal text and the only exception to the copy bans.

Buy stays disabled until the box is ticked:

- It uses `aria-disabled`, so it stays focusable, and `aria-describedby` points to the visible line "Tick the box above to continue".
- A tap on the disabled buy scrolls the box into view and moves focus to it.
- The `--opacity-disabled` value applies to the fill only, so the label keeps `--primary-foreground`.
- The tick survives a plan change, because every plan uses the same wording.

The box shows for buyers whose billing country is in the EU or EEA. Paddle asks for the country inside its overlay, after our box, so the app uses the country from the account's last purchase and otherwise shows the box. The tick is sent in Paddle `customData` and repeated in the receipt email.

The refund line "7-day refund, no questions asked. Your local consumer rights still apply." and the statement name `PADDLE.NET* STREETTHAI` appear on every paywall frame.

## Checkout never charges twice

Signing in, completing payment and leaving early all lead to a state where the learner cannot start a second payment.

```mermaid
flowchart TD
  Buy["Tap buy"] -->|signed out| SignIn["TOM-42 sign-in sheet"]
  SignIn --> Check{"Account already Pro?"}
  Check -->|yes| Close["Paywall closes, TOM-42 sign-in toast"]
  Check -->|no| Back["Back to paywall, plan and tick kept, focus on buy"]
  Buy -->|signed in| Overlay["Paddle overlay"]
  Back --> Overlay
  Overlay -->|closed| Same["Paywall unchanged, no message"]
  Overlay -->|declined| Failed["Payment didn't go through. You weren't charged."]
  Overlay -->|completed| Activating["Unlocking your pass..."]
  Activating -->|server confirms| Success["Success sheet on the screen that raised the paywall"]
  Activating -->|about 30 s, no answer| Long["Ready in a few minutes. We'll email you when it's ready."]
```

- **Sign-in first.** A signed-out buy raises the TOM-42 sheet. The app then checks the account's entitlement and never jumps straight to Paddle. This stops a learner who already paid on another phone from paying again.
- **Paid is not active.** `checkout.completed` starts "Unlocking your pass...". The app polls the entitlement endpoint about every 2 s for about 30 s, because Paddle's webhook has no guaranteed timing. The busy button stays at full `--primary` and receives focus.
- **Closing early keeps the check running.** The success or taking-long sheet opens on the screen that raised the paywall, or a toast shows if the learner has moved elsewhere.
- **Still unlocking.** While a completed checkout has no entitlement, every lock, "See Pro" and "Extend pass" opens `Paywall · payment received, still unlocking` instead of the paywall. It is the same sheet with no plans, no buy and one OK. "Didn't get an email? Contact us" appears only after 24 h without activation.
- **Early Access bought.** Before opening day, an Early Access buyer gets `Paywall · Early Access bought, before opening day` from every paywall entry, with no buy.
- **Close is silent.** Closing the overlay without paying shows no message and keeps the plan and the tick.
- **Decline only.** "Payment didn't go through. You weren't charged." appears only for `checkout.payment.failed`. Focus moves to the filled "Try again".
- **Offline after a failed request.** "Checkout needs a connection" with "Nothing was charged." appears only when the request fails before the overlay opens, following the TOM-41 rule, and focus returns to buy. If the connection drops after the overlay opened, the app runs the activating check instead, and says "If you were charged, Paddle has emailed you a receipt" only when the server can't be reached.
- **No interior drawn.** The handoff frame shows our dimmed paywall under a labelled placeholder, "Paddle checkout (Paddle draws this)". In Instagram, Facebook, TikTok and LINE browsers one quiet line says "For Apple Pay, open in Safari." with Copy link.

Success says what unlocked ("Street stalls and the other Pro packs are open now."; Packs 4 and 5 stay "Coming soon"), "90 days left - until 6 Mar" and "Your pass does not renew." The Monthly, Annual and Early Access versions are listed in the index. The success and taking-long sheets move focus to their title and use no live region, so nothing is announced twice.

## The trial runs in the app and never says it converts

Paddle's cardless trials work only through its API, send no emails and restart the EU withdrawal clock, so the trial runs in the app with a server-side end date. A signed-out tap raises the TOM-42 sheet with the reason "Sign in to start your free trial".

`Paywall · starting trial` shows a text button with a spinner and `aria-busy`, and hides the consent hint. `Paywall · trial started` closes to the screen that raised the paywall, with a toast in the TOM-44 format: "Free trial of Pro is on" / "7 days left - until 13 Dec". If the request fails, the message is "Starting a trial needs a connection". No copy says the trial turns into a paid plan, because there is no card to charge.

## Early Access says "soon" and sells only the Pass

`Paywall · Early Access` reads "Starts soon. Your 90 days begin on opening day." and "Buy now and Pack 4 stays yours after your 90 days." No frame in the group names a date, a month or a countdown, following parent Q3. Monthly, Annual and the trial are hidden. The variant is switched off server-side on launch day so "soon" never goes stale.

## Extend mode uses TOM-44's example dates

Extend mode opens from TOM-44's "Extend" with one static plan. It uses the same example as TOM-44: seen on 25 Jan, "Your pass ends in 12 days, on 6 Feb." and "Now ends 7 May - 102 days left". The new end is the stored end plus 90 x 24 h, shown in the phone's timezone. The footer is pinned to the bottom edge, and success lands on TOM-44's `Pass · extension confirmed`.

## These decisions are logged in the TOM-37 Decisions Log

- **Paywall:** one filled buy labelled by plan. The Pass is first and preselected. The trial is a text button run in the app. Paddle's interior is never drawn. Activating is "Unlocking your pass..." and then "we'll email you when it's ready". A closed overlay is silent, and only a decline shows the failure message. The Art. 16(m) box is unchecked, with buy disabled behind a visible reason.
- **Round 1:**
  - Never charge twice: the still-unlocking sheet, and the entitlement check after sign-in.
  - Matrix row 4 deviates from ch.02.
  - Early Access drops "everything is free", shows only the Pass as static text, and states the Pack 4 reason.
  - Success no longer says "every pack", because Packs 4 and 5 stay Coming soon.
  - "Nothing was charged" only before the overlay opens.
  - Extend dates align with TOM-44.
  - The trial path: busy state, offline line, sign-in reason and started toast.
  - The 844 first view.
  - Focus rules and spoken names.
- **Round 2:**
  - Consent label at `--text-ui-sm` in `--foreground`.
  - The still-unlocking screen redrawn as a sheet with a 24 h contact link.
  - The Early Access pre-launch sheet that closes the double-pay hole.
  - Spoken names for every buy label.
  - The landing after closing during activation.
  - The disabled opacity on the fill only.

## Open copy and owner questions

Copy "Gaps for the owner" 16 holds every English string on these frames and these questions:

- (a) Decided by the coordinator: matrix row 4 deviates from ch.02. ch.02 should be updated to match.
- (b) The paywall title "Learn with Pro" is a placeholder (fallback: keep).
- (c) Decided by the coordinator: Early Access shows only the Pass, as static text (the owner may override). Confirm the Pack 4 wording.
- (d) Legal questions, listed in the next section.
- (e) The Annual Day-358 reminder line is not drawn (later: TOM-55, TOM-62).
- (f) The "Contact us" destination is not decided (later: TOM-47).

## Legal follow-ups need review before Paddle goes live

These are consultant-reported and need legal review. The acceptance criteria are unchanged.

1. CJEU C-234/25 (9 July 2026) may treat an adaptive subscription as a digital service, where the Art. 16(m) waiver does not remove the 14-day right.
2. Since 19 June 2026 a "withdraw from contract" function is required. Paddle's customer portal has one. Link it from Account (TOM-55) and mention it before purchase.
3. Run a Paddle sandbox checkout with an EU address to see whether Paddle already collects this consent. If it does, drop ours so nobody is asked twice.
4. With Early Access's deferred start, the immediate-performance waiver may not apply, so the withdrawal right may run until opening day. Check this before Early Access sales.

## Mobbin references and design skills

All references are iOS screens from Mobbin, with links in each group's notes frame:

- **Paywall:**
  - Borrowed: Linktree (stacked radio rows, a dark border on the chosen one), ABY Journal ("one time payment" sub-line), 5 Minute Journal (one sub-line per row), Mesh (one filled button, the other option as text) and WHOOP (a label/value list for the matrix).
  - Rejected: savings chips and "Best value" badges (Linktree, ABY Journal, Bevel), laurels (TIDE) and testimonial walls (Stoic).
- **Consent:**
  - Borrowed: Insight Timer (unchecked box right above "Pay now"), HelloFresh (box text states the deal plainly) and Speak (one reassurance line above the button).
  - Rejected: Klook's pre-ticked box.
- **Checkout:**
  - Borrowed: Uxcel (busy button with an inline spinner), Waymo (calm failure with no red icon), KOHO and YouTube Music (text-only success with one button).
  - Rejected: Brink's system alert that says nothing about what unlocked.
- **Early Access:**
  - Borrowed: ZARA ("Coming soon" with no date), Flo (a sub-line that says when the plan starts) and Waymo (a calm "not yet").

Skills applied:

- `apple-design`: the common path comes first, every wait has a way out (Close), and feedback is a status while activating, a completion on success and an error only on a decline.
- `emil-design-eng`: no animation when choosing a plan, press scale 0.97 over 100ms, and the TOM-40 sheet curve with a 200ms cross-fade under reduced motion.
- `gestures`: the success, taking-long and still-unlocking sheets close on distance or velocity, and the scrim follows the drag.
- `mobile-native`: whole-row radio targets, a sticky footer above the 34 safe area, and no hover styles.
- `break-ui` thinking: 200% text, long local-currency strings, a German consent label and a double tap on buy.

## Expert loop scores

| Round | Version | ux | owner | a11y | visual | adversary | Avg | Gates |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | r1 | 8 | 8.6 | 8.4 | 8.3 | 7.8 | 8.22 | 9/9 pass |
| 2 | r2 | 9 | 9.1 | 9.1 | 8.8 | 9 | 9 | 9/9 pass |

The round-2 polish (consent legibility, the still-unlocking sheet and the Early Access pre-launch sheet) was verified by gates after round 2.
