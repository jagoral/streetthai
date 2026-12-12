# Phase 1 Pro copy keeps "lock-screen" for the Commute Loop because iOS Safari played it locked and silenced on a real iPhone

Status: Accepted, 2026-12-13.

The decision is Go: Phase 1 Pro copy may promise that the **Commute Loop** ("Listen hands-free") keeps playing on the lock screen, in a Safari tab and in the installed Add-to-Home-Screen PWA, with the hardware mute switch on. On a real iPhone running iOS 27.0.1 (Safari 27.0.1), Silent mode on and no headphones, every test in the [TOM-80](https://linear.app/tomasz-goral/issue/TOM-80) spike passed in both modes. That covered plain `<audio>` playback with the switch on, per-clip auto-advance while locked with lock-screen controls, and both continuous-stream fallbacks. Screen-on mode is no longer the planned fallback for Phase 1. The Phase 2 NitroUI app remains the place where background audio is guaranteed by the platform rather than by Safari's current behavior.

```mermaid
flowchart LR
  G["One user tap: Listen hands-free"] --> S["navigator.audioSession.type = 'playback' (if supported)"]
  S --> A["Single reused <audio> element"]
  A --> M["Media Session metadata + play / pause / next handlers"]
  A -->|"ended"| N["Gap, then set src to next clip and play()"]
  N --> A
  A -.->|"if per-clip auto-advance regresses"| F["Continuous stream: Blob or server-joined MP3"]
```

## TOM-70 plays the Commute Loop through one reused `<audio>` element unlocked by a single tap

The spike harness used exactly this shape, so TOM-70 inherits a tested approach rather than a theory:

- **One `<audio>` element, reused.** The first play happens inside the user's tap on "Listen hands-free". Every later clip is started by setting `src` on the same element in its `ended` handler and calling `play()`. This is the pattern that kept advancing while locked; creating a new element per clip was not tested and needs its own gesture.
- **Media Session metadata and handlers.** Set `navigator.mediaSession.metadata` (title, artist, artwork) and handlers for `play`, `pause`, `nexttrack` and `previoustrack`. This put the loop on the iOS lock screen with working controls.
- **`navigator.audioSession.type = 'playback'` when the API exists.** Audio was audible with the mute switch on with and without it, so it is a harmless safeguard, not a requirement. Guard it with a feature check and a `try`.
- **`preservesPitch` stays on for slow playback.** 0.75x and 0.5x kept the natural voice pitch with `preservesPitch` (and `webkitPreservesPitch`) set to `true`, so the slow-replay control can use `playbackRate` directly.
- **Audio is served with `Accept-Ranges: bytes` and `206 Partial Content`.** Safari probed every clip with `bytes=0-1` before fetching the rest, so an origin that ignores Range breaks playback. Preview Audio on R2 ([ADR-0009](./0009-ai-generated-content-and-preview-audio.md)) and any API route that streams audio must keep this behavior, including through the app's service worker.
- **The continuous-stream fallback stays in reserve.** If a future iOS release stops auto-advancing between clips while locked, TOM-70 switches to one long stream: either clips and silence concatenated client-side into a `Blob` URL, or a server-joined MP3. Both played while locked in the spike. Plain CBR MP3 clips without ID3 or Xing headers byte-concatenate into a valid stream, which is what makes either variant cheap.

## The evidence is one device, owner-attested, with server logs corroborating part of it

The owner ran every test on one iPhone in a Safari tab and again as an installed standalone app, and reports a pass on each: audible playback with the mute switch on, natural pitch at 0.75x and 0.5x, output from the bottom loudspeaker, seeks landing on the spoken markers, the lock-screen loop crossing clip boundaries with Media Session controls, and both continuous-stream variants playing while locked. The harness's JSON reports were not kept, so the per-test pass record rests on the owner's account.

The harness server logged one JSON line per audio request on Railway, and those logs corroborate part of the account:

- **Device.** The user agent was `iPhone; CPU iPhone OS 18_7 ... Version/27.0.1 Mobile/15...`. Safari 26 and later freeze the OS token at `18_x`, so `Version/27.0.1` is what identifies iOS 27.0.1.
- **Range handling.** Every audio request from the device got `206 Partial Content`. The 60-second seek file (960,470 bytes) was fetched whole in one 206 response and seeks were served from the buffer, so mid-file Range requests on seek were not observed.
- **Per-clip auto-advance.** In the Safari-tab pass, `clip1` to `clip4` were fetched between 17:27:02 and 17:27:29 UTC at about 6-second spacing (a 3-second clip plus the gap), consistent with the loop advancing across clip boundaries on its own.
- **Server-joined stream.** `/loop.mp3` (2,340,544 bytes) was requested at 17:28:26 and the next request arrived at 17:30:53, so that stream ran about 2.5 minutes.
- **What the logs cannot show.** In the Safari-tab pass the Blob variant ran about 23 seconds before `/loop.mp3` started, so the logs do not corroborate a locked Blob run of 2 minutes or more. The standalone-pass lock tests reused HTTP-cached files (`Cache-Control: max-age=3600`), so their durations rest on owner observation alone.

The harness had no service worker, while the StreetThai PWA has one. A service worker that intercepts audio requests can strip Range handling, which is why the TOM-70 re-check below runs against the real app.

## Considered options

- **Fall back to screen-on and Safari-tab copy, and reserve lock-screen audio for Phase 2:** Rejected. It was the planned outcome if iOS blocked background PWA audio, and the spike showed iOS 27.0.1 does not block it. Dropping the promise would weaken Pro copy for a limitation the device did not show.

## Consequences

- **Copy may say "lock-screen" for the Commute Loop.** Phase 1 Pro copy and the "Listen hands-free" flow in [chapter 07](../../internal-docs/product-vision/07-ux-wireframes-and-core-flows.md) can promise that audio keeps playing with the screen locked and with the mute switch on, as an installed app or in Safari.
- **TOM-70 QA re-checks lock-screen playback on a real iPhone before the copy ships.** The check runs the production Commute Loop, through the PWA's service worker and with R2-served clips, on a physical iPhone with the mute switch on, in Safari and installed, locked for at least 2 minutes. If it fails, the copy does not ship until the continuous-stream fallback passes the same check.
- **iOS regressions are the standing risk.** The result covers one device on one iOS version, and Safari documents no guarantee for background audio in web apps. Each major iOS release should get the same real-device check, and the continuous-stream fallback is the first response to a regression.
- **Phase 2 NitroUI stays the path to guaranteed background audio.** Native background audio sessions do not depend on Safari policy, so the native app is where the promise becomes a platform guarantee.
- **Zero spike code merged.** The harness lived outside the repository in `tom-80-ios-audio-spike/` next to this checkout and ran on an ephemeral Railway service. Both are torn down after this ADR lands.
