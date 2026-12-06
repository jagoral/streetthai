# TOM-41 hi-fi system states: storage, offline, errors, audio and mic

Every system state is now designed once at 390pt, so other screens point at it by frame name instead of redrawing it (DoD-8). The frames live in the Paper file "Street Thai" on the page "Shell & Patterns", in its own band, separate from the TOM-40 band (the page header lists every band). The row has three labelled groups and ends with an index. The panel reached an average of 8.98 in round 2.

Since TOM-64, the downloading, re-download and storage cards carry a 40 status tile that is never a tap target, "Allow microphone" is text only, and `Home · re-download audio` clips More ways under the tab bar, following the Home convention; see `internal-docs/design/TOM-64.md`.

## The Shell & Patterns row holds these TOM-41 frames

**Storage, offline and general**

| Frame | What it holds |
| --- | --- |
| `Home · pack audio downloading` | TOM-39 first-run with the Slot A "Saving audio to this phone" card |
| `Pack · downloading` | The same download card on Pack 2 |
| `Home · re-download audio` | TOM-39 review due with the Slot A "Download again" card |
| `Pack · re-download audio` | Pack 2 with the "Audio isn't saved on this phone anymore" card |
| `Pack · storage full` | "Not enough space to save audio", stopped count, Try again |
| `Topic · online-only audio offline` | Uncached rows swap Play for a crossed-cloud mark and "Needs a connection" |
| `Skeleton · list` | Phrases · Free block for block, before the data lands |
| `Skeleton · card` | The TOM-40 Topic phrase card at real row size |
| `Error · generic` | "This page didn't load", Try again, Go to Home |
| `Update · available` | The TOM-40 toast "Update ready" + Reload on Home |
| `404 · 390` | "This page isn't here", Go to Home |
| `Offline badge · component` | Shown, hidden and rejected variants plus the spec |
| `Sync · annotation` | Why sync is silent and where the unsynced-progress note appears |
| `Storage, offline and general · notes` | Rules per frame, live regions, worst case, references, skills |

**Audio:** `Topic · audio failed`, `Review · audio interrupted`, `Review · can't hear it hint`, `Audio · notes`.

**Mic:** `Review · mic pre-prompt`, `Review · mic denied`, `Review · mic unsupported`, `Review · mic busy`, `Mic · notes`. All mic and review frames are clones of Journeys J4.2 with its "Hold to record yourself and compare" dock. Their dock is pinned to the bottom so the meaning line sits at the same height in every Review frame.

**Annotations:** `System states · index` lists every state, its owner frame and which tasks reference it. `System states · states` is the DoD-7 table.

## The badge says what is on the phone, not whether the network is up

The offline badge keeps one wording, "Works offline", and shows only when every clip the current screen can play is cached (TOM-37 Decisions Log, badge entry). It is re-checked on load, after each download finishes, and after any cache miss or decode failure, so it hides the moment a clip turns out to be gone. Its accessible name is "Works offline once saved to your phone", and the same caveat sits in both download cards' meta line.

TOM-39's crossed-cloud "Offline - your phrases still work" variant was rejected for three reasons. First, the Decisions Log keeps one wording. Second, the web only learns it is offline after a request fails (about 8 s), and Thai street wifi reports online, so a network badge would arrive late and flicker. Third, offline already shows where it matters, as "Needs a connection" on the item that can't work. The crossed cloud survives only as that inline mark.

## Home cards follow the slot anatomy and never dismiss

The Home re-download card uses TOM-39 slot anatomy: one sentence ("Gym audio isn't saved on this phone anymore.") plus one text-button action, "Download again". A title plus a pill pushed Start review below the TOM-39 limit, while this layout ends it at about 484 of 844. Both TOM-41 system cards (downloading and re-download) have no dismiss X, because dismissing would hide a required fix. That exception is written on TOM-39 `Home · slots · rules` and in the Storage notes.

The download card reads "Saving audio to this phone" on both Home and Pack, with the same count (clips of the pack) and "Keep StreetThai open to finish", because downloads only run while the app is open. On first-run Home the card triggers the TOM-39 shrink order, so "Start your Gym pack" ends at about 508 of 844. The coordinator accepted this as inherited from TOM-39 first-run.

## Copy only promises what the web can do

Each state is written against the TOM-41 platform consult, whose rules are logged in the TOM-37 Decisions Log system-state entries:

- **Removed audio.** The web can't know why a clip is gone, so the copy says "isn't saved on this phone anymore", never "iPhone removed it". Eviction can also clear the session and unsent progress, so no frame claims progress is safe.
- **Not enough space.** The fix path is swapped per platform. `navigator.storage.estimate()` after the QuotaExceededError picks the per-browser line when usage is near quota while the device still has room.
- **Audio interrupted.** One frame covers calls, other apps and Bluetooth, because the web gets no reason. Resume replays the clip from its start after a tap: no mid-clip continue and no background play.
- **Silent switch.** The switch can't be detected, so "Can't hear it? Check volume or silent mode" is a static hint. It shows on the first play of each launch, and after an interruption only on the next play.
- **Mic denied.** The page can't ask again and can't open Settings, so the sheet shows platform steps (iOS Safari drawn; iOS Home Screen app and Android Chrome or installed app in `Mic · notes`) and one dismiss, "Got it". There is no fake fix button.
- **Mic unsupported.** In-app browsers fail silently, so they are detected by user agent first ("Open in your browser to record"). Other browsers without getUserMedia get "This browser can't record. You can keep practising."
- **Sync.** Sync is silent because iOS has no background sync. The one quiet note, "Some progress is only on this phone", appears only after about 3 days unsynced or at sign-out, in Settings and the sign-out dialog (later: TOM-55, TOM-42).
- **Update.** "Update ready" + Reload never appears mid-review or while audio plays, and never auto-reloads.
- **404.** Unknown routes render the in-app 404 from the precached shell, even offline.

## Live regions announce state changes once

- **Dock.** The review dock has one `role="status"` polite node that announces only state messages: Paused, can't hear it, mic busy, mic unsupported. The idle "Hold to record" line sits outside it. The can't-hear announcement waits until the clip ends.
- **Download progress.** The progressbar is not live; it carries `aria-valuetext` such as "12 of 30 clips saved". When the download finishes, one polite "<Pack> audio saved" is announced.
- **Not enough space.** It announces once when it appears.
- **Static text.** Re-download cards, "Needs a connection" rows, the sync note and the badge are static text, not live regions.
- **Reduced motion.** The badge appears without its 200ms fade, and the play-to-retry icon swaps without a cross-fade.

## TOM-39's Home page got three authorised edits

On the page "Home", TOM-41 changed only these:

- `Home · offline`: the badge now reads "Works offline", and `Home · offline · notes` gained a note saying "updated by TOM-41 per Decisions Log".
- The badge lines in `Home · offline · notes` and the offline row in `Home · states` now say the crossed cloud is "superseded: Works offline per TOM-37 Decisions Log".
- `Home · slots · rules` gained the no-dismiss exception line.

Copy gap 11 got the same "superseded" edit.

## Copy gap 13 asks about the re-download label, mobile data and the mic pre-prompt

Copy "Gaps for the owner" 13 holds every new English string on these frames, including the Android storage help line "Free up space in Settings, Storage, then try again." and the per-browser quota line. It asks three questions:

- (a) confirm "Download again" as the single re-download label (provisional);
- (b) whether a download over mobile data shows the pack size first (fallback: no);
- (c) whether the mic pre-prompt returns once per session after "Not now" (fallback) or only after the learner taps the mic twice.

## Each group borrows from iOS references, and five design skills shaped them

All references are iOS screens from Mobbin, with links in each group's notes frame:

- **Storage and general:**
  - Borrowed: Headspace (the download row on the content's own page), Mercury (the skeleton keeps real chrome), PayPal (one Try again plus a quiet way out) and LARQ (offline marked on the item).
  - Rejected: Blinkist (percent ring with an illustration), Bolt Food and Eventbrite (illustrated errors), Qantas (an offline screen that replaces content) and Insight Timer (an update sheet).
- **Audio:**
  - Borrowed: HBO Max (retry in place) and Netflix (one plain line, no codes).
  - Rejected: Muse (a modal sheet) and Finch (a full-screen error).
- **Mic:**
  - Borrowed: Headspace Ebb (why plus privacy plus an equal decline), Duolingo ("Can't speak now") and YouTube ("You're in control").
  - Rejected: Microsoft Copilot (an "Allow access" button a web app can't honour) and Duolingo ABC (mascot).

Skills applied:

- `apple-design`: the control that failed is the control that retries, and the mic is asked for at the moment of use.
- `emil-design-eng`: skeletons appear after 300ms with no shimmer.
- `mobile-native`: min-heights, 44pt targets, and the toast and sheets clear the safe area.
- `gestures`: the mic sheets reuse the TOM-40 sheet (distance or velocity dismiss).
- `break-ui` thinking: 3-digit counts, long lines and 200% text, annotated per group.

## Two panel rounds took the design from 8.28 to 8.98

| Round | Version | ux | owner | visual | a11y | adversary | Avg | Gates |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | r1 | 8.3 | 9 | 8.3 | 7.6 | 8.2 | 8.28 | 6/6 pass |
| 2 | r2 | 9.1 | 9.3 | 9 | 8.9 | 8.6 | 8.98 | 6/6 pass |

Bar: avg 8.5, floor 8.0. The round 2 adversary blockers were fixed after scoring and before approval.
