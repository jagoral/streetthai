# TOM-51 mid-fi Desktop base: breakpoints, navigation and main screens at 1280

StreetThai is one PWA (ADR-0001), so the phone design stays the source and desktop only adds a 240 left rail, one centred 640 column and a few desktop rules. Owner answer Q4 in TOM-37 asked for "just the most important things", so each 1280 frame recomposes a cloned 390 screen and everything else is inferred from its 390 design. The frames live in the Paper file "Street Thai" on the new page "Desktop". The panel reached an average of 9.12 in round 2, and a polish pass followed before approval. After an owner review found the first rail dated, the rail was reworked to follow the soft pill sidebars of ChatGPT, Claude and Linear, with a clear divider to the content and a collapsed state.

## The Desktop page holds one band with screens above their notes

**Band · TOM-51 · Desktop base** sits under the page header. Screens run in one row in flow order, and each screen's notes frame sits directly under it in the annotation row, so every 1280 viewport, side space included, holds only product UI.

- **Screens, in flow order:**
  - `Breakpoints · table`
  - `Shell · 1280`
  - `Home · 1280`
  - `Phrases · 1280`
  - `Phrase card · 1280`
  - `Review · 1280`
  - `Dish page · 1280`
  - `Show the vendor · 1280`
  - `Shell · 1280 · rail collapsed`
- **Annotation row:**
  - `Desktop · rule note`, under the breakpoint table
  - `Shell · 1280 · notes`, `Home · 1280 · notes`, `Phrases · 1280 · notes`, `Phrase card · 1280 · notes`, `Review · 1280 · notes`, `Dish page · 1280 · notes`, `Show the vendor · 1280 · notes` and `Shell · 1280 · rail collapsed · notes`, each under its screen
  - `Desktop · states`, the DoD-7 table, and `Desktop · notes`, which holds sources, worst case, references, skills and follow-ups

Each 1280 frame is a recomposition, not a redesign, and its notes frame names the source:

| 1280 frame | Source (cloned) |
| --- | --- |
| `Home · 1280` | `Home · review due` (page Home, TOM-39) |
| `Phrases · 1280` | `Phrases · Free` (page Shell & Patterns, TOM-40) |
| `Phrase card · 1280` | J5.1 Phrase card (v2) (page Journeys) |
| `Review · 1280` | `Review · progress` (page Core loop, TOM-45, J4.2) |
| `Dish page · 1280` | `Dish page · preview audio`, rest state (page Cold pages, TOM-50 on J1.1) |
| `Show the vendor · 1280` | `Dish page · 1280` as the backdrop |

## Six container and breakpoint tokens live on Foundations and as file tokens

The frame `Foundations · Breakpoints and containers` on page Foundations documents them, and the same six exist as Paper file tokens of type breakpoint and container.

| Token | Value | Use |
| --- | --- | --- |
| `--breakpoint-md` | 768 (48rem) | 768-1023 keeps the tab bar with the 640 column centred |
| `--breakpoint-lg` | 1024 (64rem) | The rail replaces the tab bar, sheets become dialogs |
| `--breakpoint-xl` | 1280 (80rem) | The drawn desktop width |
| `--container-rail` | 240 | The left rail |
| `--container-content` | 640 | The one content column |
| `--container-card` | 560 | Phrase card, review card and dish card |

Breakpoint tokens are documented values only, because CSS cannot use `var()` inside a media query. Code writes the Tailwind v4 defaults, which have the same values. Legal keeps its page-local 1100 contents rail (TOM-47); it is not a global token.

## Touch keeps the tab bar to 1023, and the rail starts at 1024

`Breakpoints · table` gives each width its range, navigation, column, sheets, Show the vendor behaviour and frames.

| Width | Range | Navigation | Column | Sheets |
| --- | --- | --- | --- | --- |
| 390 phone | under 768 | bottom tab bar | full width, lanes 16 and 24 | bottom sheets |
| 768 tablet (rule only, no frame) | 768-1023 | bottom tab bar | 640 centred | bottom sheets |
| 1280 desktop | 1024 and up | 240 left rail | 640 centred right of the rail, cards 560 | centred dialogs, max 480 |

Tablets are touch, so a third navigation pattern (an icon rail at 768-1023) was rejected. Layout switches by CSS media queries only, never `matchMedia`, so hydration never shifts the layout.

## Zoom lands on the phone layout because the breakpoints are rem

At 200% and 400% zoom, or with 200% browser text, a 1280 window falls below 48rem and gets the phone layout, which reflows at 320 like the 390 design. A window from 1152 to 1535 at 150% lands on the tablet rule, and 1024 to 1151 at 150% gets the phone layout. The rail exists only from 64rem of CSS width. It scrolls inside itself when the viewport is short, for example 1366x768 at 125%.

## The rail is a soft pill rail that mirrors the tab bar and never shows colour alone

`Shell · 1280` draws the rail on `--background`, the same cream as the page, sticky at the top with `100dvh` height. The same rail is used in `Home · 1280`, `Phrases · 1280` and `Phrase card · 1280`, with the parent item active.

- **Divider:** a full-height 1px line on the rail's right edge in `--input` at 40% (`color-mix(in srgb, var(--input) 40%, transparent)`). `--border` was tried first and is too faint on `--background`; `--input` at 40% reads clearly and stays calm. The collapsed rail and the 1280 schematic in `Breakpoints · table` keep the same divider.
- **Top:** the Logo D lockup, cloned from page Brand ("Logo · master sheet", section 7 top bar lockup), linking to Home. It is a 24 tall lockup with a 20 symbol on the glyph lane of the nav items. Its colours follow [TOM-50](TOM-50.md): navy from `--brand-navy`, red from `--destructive`. Beside it sits a 44 "Collapse sidebar" button with the sidebar glyph at 20 in `--muted-foreground`, `aria-expanded="true"` and a "Collapse sidebar" tooltip.
- **Items:** Home, Phrases, Food and Settings in tab bar order. Rows are 44 tall with 12 inline padding, a 20 TOM-64 tab glyph and a label, with a gap of 4 between rows. The active item sits in a soft `--card` pill (`--radius-xl`) with the filled glyph, a medium label and `aria-current="page"`, so state is shown by shape, glyph and weight, never by colour alone. There is no ink bar. Inactive items use the rest glyph and `--muted-foreground`. There are no badges or counts.
- **Hover and focus:** hover adds a `--muted` pill only under `(hover: hover)`. Focus shows a 2px `--ring` outline (5.17:1 on `--background`) around the pill shape.
- **Account slot:** 76 tall in both states. Signed out it holds a quiet text row, the person glyph at 20 and "Sign in" in `--foreground`, with a pill on hover and focus; it opens the [TOM-42](TOM-42.md) sign-in as a centred dialog. Signed in it holds a quiet avatar row at the same height, an initials circle and "Account", with the same pill on hover and focus; it opens Settings > Account ([TOM-55](TOM-55.md)). `Desktop · states` draws the signed-out row with its hover and focus state and annotates the signed-in row.
- **Markup:** `nav aria-label="Main"` with a list of links. Focus order is Skip to content, logo, Collapse sidebar, the four items, the account slot, then `main`. On a route change focus moves to the page H1 (`tabindex=-1`).
- **When it shows:** on roots and on pushed screens (Pack, Topic, phrase card) with the parent item active. It hides on focus tasks (review, hands-free, drills, builder steps, paywall, sign-in), which show Close instead and keep a `main` landmark and an H1.

## The learner can collapse the rail to 72, and expanded is the default

`Shell · 1280 · rail collapsed` draws a 72 wide icon rail: the symbol-only logo link, an "Expand sidebar" button with the same sidebar glyph (`aria-expanded="false"`), and 44 icon buttons with a gap of 4. The active item keeps `aria-current="page"`, the `--card` pill and the filled glyph, and every link keeps its accessible name. The Sign in row becomes the person icon at the bottom.

- **Rule:** only the learner collapses the rail, with the sidebar button. The choice is remembered per device as a local setting, not synced. The default is expanded, and nothing collapses the rail on its own.
- **Tooltips:** annotated on Phrases. They sit right of the icon on `--primary` with `--primary-foreground` text, open on hover and on keyboard focus after 300 ms and then instantly while one is open, and close on Escape. They repeat the visible name only.
- **Column:** the 640 column re-centres in the 1208 right of the rail. The divider stays.

The sidebar glyph is new: TOM-51 added "Icon · sidebar" to the [TOM-64](TOM-64.md) library on Shell & Patterns (24 grid, stroke 2, a rounded rectangle with a line for the panel), and it is added to the TOM-64 library (see its glyph table).

## One 640 column, and the side space stays empty

Every app screen uses the 640 column, centred in the 1040 right of the rail. Nothing goes in the side space: no aside, widgets, stats or upsell. A 576 column was rejected because Home and lists need more room; 576 stays Legal's prose width.

- **Home:** the [TOM-39](TOM-39.md) order is unchanged at column width, and Start review is the one filled button. The wordmark moves to the rail, so the top bar keeps only the "Works offline" badge, which shows only when the pack audio is cached. Slots A, B and C take the 16 lane at column width when filled.
- **Phrases:** the [TOM-40](TOM-40.md) rows at 640, with the "Phrases" title as the H1. The 390 "later: TOM-58" pill moved into the notes so the My cards row reads as product UI.

## Card screens share one 560 lane, and the dock follows the content

`Phrase card · 1280` and `Review · 1280` inset the top bar to the 560 card lane, so Back or Close, the title and the tiles share one left edge, and the trailing actions end on the card's right edge. The 32 gap from bar to title matches 390.

- **Tiles:** Sound Spelling tiles wrap in balanced rows, 3 + 3 as at 390, so the polite word "kráp" never sits alone. A line that would orphan one tile at 560 widens the card to the full 640.
- **Dock:** it follows the content with a fixed 32 gap and becomes sticky only when the content runs past the viewport. This replaces the brief's "sticky at the column bottom", which left a dead band of about 200 above the dock. The dock is intentionally full card width, keeping the J5.1 12 inset.
- **Review:** a focus task with no rail, Close plus "Review · 4 of 11".

## Review keys fire only while the card group has focus

The review card is a focusable group (`tabindex 0`, name "Review card 4 of 11") that takes focus when each card loads. With a keyboard it shows the same 2px `--ring` as the rail.

- Shortcuts fire only while the card group itself has focus, never when a child button has it and never in inputs, which meets WCAG 2.1.4.
- Space plays or replays only once Play is enabled; before reveal it does nothing, and Enter reveals. Number keys grade in on-screen order, and Esc leaves.
- Key hints and `aria-keyshortcuts` show only under `(hover: hover) and (pointer: fine)`. Keyboard actions never animate.
- No shortcuts sheet is drawn.

## The mic stays on desktop as a click toggle

Recording is a toggle with `aria-pressed`: click to start, click to stop, with an auto-stop at about 5 s, because holding a mouse button is awkward. [TOM-41](TOM-41.md) states apply with desktop wording: no microphone found (the learner keeps listening), denied (steps for the address-bar site settings and the system microphone setting), and busy. The docks draw "Record yourself and compare" and "A/B" as desktop placeholders instead of the "Hold" wording.

## The dish page keeps one public shell for everyone

`Dish page · 1280` is the most likely desktop landing from search, so it uses a public shell with no rail, signed in or not. The prerendered page never swaps shell on hydrate.

- **Top bar:** Logo D, "How to read this" and a fixed 144 wide account slot. Signed out the slot shows "Sign in". Signed in it shows "Open StreetThai", which goes to Home. Both states are drawn in `Desktop · states`.
- **Back:** with in-app history the page shows a text "Back" that goes back in history, as the [TOM-47](TOM-47.md) Legal rule does, so the installed window always has a way back.
- **Card:** max 560 in the 640 column. The dish title is the H1 at `--text-ui-lg` medium, so a planner reads what the page is before the Thai. Play shows its rest state, named "Play: Holy basil stir-fry, with kráp" as in TOM-50, because kráp is picked in this frame and nothing autoplays on load. The TOM-50 order and polite word rule are otherwise unchanged.
- **Thai wrapping:** Thai lines use `lang="th"` word breaking with `text-wrap: balance`, so ครับ is never left alone on a line. The Sound Spelling pills keep the 390 measure so "kráp" never sits alone.
- **Save area:** static at the end of the content, not pinned. "Save card" is the one filled button and downloads on desktop. The outlined "Open on your phone" replaces Add to Home Screen.

## Show the vendor becomes an "Open on your phone" QR dialog with a mouse

`Show the vendor · 1280` shows the dialog only at 1024 and up with `(hover: hover) and (pointer: fine)`, never by width alone, because a touch iPad is already the phone-like device. It covers Show the vendor, from the dish page and the allergy card, and "Open on your phone", with the same copy. The TOM-50 polite word gate runs first. An iPad with a trackpad may report a fine pointer and get the dialog; "Show it here instead" covers it.

- **Dialog:** `role="dialog"`, `aria-modal="true"`, labelled by the title and described by the body. It is max 480 wide and max `calc(100dvh - var(--space-6) * 2)` tall. The header with the 44 Close stays pinned and the body scrolls inside. Nothing is filled.
- **Copy:** title "Open on your phone", body "Scan with your phone camera. Your order opens there, ready to show the vendor." The allergy card uses the same copy.
- **QR:** at least 200, quiet zone 4 modules, `--foreground` modules on a `--card` tile in both themes, generated on the device into a fixed 264 box. Accessible name "QR code: open this order on your phone". The drawn pattern is a placeholder.
- **Below the QR:** the link as selectable text, "Copy link" (toast "Link copied", `role="status"`, at the bottom centre of the dialog), "Share" only where `navigator.share` exists, and the text button "Show it here instead" with the expand glyph. Without Share, Copy link goes full width; Share is never shown disabled.
- **Focus:** lands on the title, stays in the dialog, and returns to the button that opened it.
- **Offline:** the QR and the link are made on the computer, so the dialog still opens; the phone needs a connection or a cached dish page to open the link.

The QR holds the public dish URL with the order choices in the fragment only, for example `/dishes/pad-kra-pao#end=krap&meat=moo-sap&spice=none`. A fragment never reaches server logs. The QR carries no user id and no session, and as a product rule there are no allergy or diet exclusions in the link; the cook card QR carries the dish only. There is no third-party short link. Query parameters and an email-me option were rejected.

## The rule note covers every screen that is not drawn

`Desktop · rule note` says every other screen (dialogs, paywall, sign-in, drills, settings, error pages, mic features) uses the 640 column and is inferred from its 390 design. Its rules:

1. Roots and pushed screens keep the rail. Focus tasks hide it and show Close.
2. Bottom sheets become centred dialogs, max 480, at 1024 and up. Every dialog, including the inferred sign-in and paywall, gets the QR dialog's max height, a pinned header with Close and a body that scrolls. Confirm dialogs stay dialogs.
3. The mic is a click toggle, and every desktop mic caption uses a click wording, never "Hold".
4. Nothing autoplays on page load, and a rejected `play()` falls back to the visible Play.
5. Hover never reveals information, and hover styles live under `(hover: hover)` only. The one exception is a tooltip that repeats the accessible name of an icon-only control in the collapsed rail; it also shows on keyboard focus.
6. Cards cap at 560. English prose caps at 68ch, Thai and Sound Spelling are sized in rem, and every Thai span carries `lang="th"`.
7. Dish pages and Legal keep their public shell with no rail, and the dish page shows a text Back with in-app history.
8. "This phone" strings need a device variant (Copy gap 25).
9. Signed in, the rail account slot stays empty at the same height, because Settings holds the account.
10. In an installed desktop window the same media queries apply when the window is resized, and pushed screens keep their own Back, because a standalone window has no browser back.

## Desktop · states references every DoD-7 state

Loading points to the TOM-41 skeletons at 640; the rail is static shell HTML and never shows a skeleton. Empty is N/A because the shell holds no data of its own. Error points to TOM-41 and is inferred at 640, and if the QR cannot be made the dialog keeps the link, Copy link and Show it here instead. Offline points to TOM-41 and the cached-audio badge rule. Locked points to [TOM-44](TOM-44.md); rail items never lock. The frame also draws both rail account slot states, both dish top bar slot states, the active item per root, and where focus tasks and dialogs are shown.

## Copy gap 25 holds the desktop strings

Copy "Gaps for the owner" 25 asks the owner to confirm:

- (a) a {this phone | this computer} variant for TOM-41 and TOM-42 "this phone" strings, chosen by device, not width
- (b) a click wording for the J4.2 "Hold to record yourself and compare" caption and "Hold: A/B" label
- (c) every new English line, including "Sign in", "Open StreetThai", "Back", "Skip to content", "Open on your phone", the dialog body, "Copy link", "Link copied", "Share", "Show it here instead", "Record yourself and compare", "A/B" and the QR accessible name
- (d) the desktop mic state wording

Banned on desktop: "iPhone", "Get / Download / Install the app" and "not available on desktop".

## Every icon and mark comes from a shared source

Every icon comes from the [TOM-64](TOM-64.md) library on Shell & Patterns, including the sidebar glyph this unit added. The six Logo D lockups and the collapsed rail's symbol use `--brand-navy` and `--destructive` as TOM-50 describes, so the page carries no raw hex.

## Each screen borrows from Mobbin references, and the design skills shaped it

All references are web screens on Mobbin, with links in `Desktop · notes`.

- **Rail:**
  - Borrowed: Claude (a cream sidebar on the page colour, a soft active fill, a collapse toggle beside the wordmark, the account at the bottom), Pi (a cream rail, a soft rounded active fill, a divider line to the content), ElevenLabs (a rounded active pill, a sidebar toggle icon, airy rows), Duolingo Learn (a labelled rail mirroring the phone tabs one to one) and ChatGPT logged out (sign-in pinned at the bottom).
  - Rejected: Claude's and ChatGPT's history lists, Pi's oversized rail type, ElevenLabs' section headers, and Duolingo's upsell column.
- **Column:**
  - Borrowed: Notion AI home (about 600 wide, secondary items below, never beside).
- **Review:**
  - Borrowed: Duolingo lesson (rail hidden, Close plus progress, a card about 570 wide) and Gemini Notebook flashcards (one key hint, the full list hidden).
  - Rejected: Duolingo's mascot.
- **QR:**
  - Borrowed: Telegram QR login (one card, title, one line, text alternatives) and OKX (a Copy link fallback).
  - Rejected: numbered steps, and Email me because there is no backend.
- **Dish shell:**
  - Borrowed: Voicenotes public page (a slim header, a column about 620 wide, play under the title).

Skills applied:

- `apple-design`: wayfinding on every screen (one active rail item, Close on focus tasks), the active item shown by shape, glyph and weight together, and the dialog is a modal task with a dimming scrim.
- `emil-design-eng`: keyboard-driven review actions never animate, the dialog stays centred, and hover lives under `(hover: hover) and (pointer: fine)`.
- `design-taste-frontend`: equal left and right edges around the centred column in both rail states, one quiet rail with no ink bar, one button style, and no sideways scroll.
- `mobbin:best-practices` and `mobbin:search`: one query for the soft pill rail, three new references.
- `break-ui` thinking: zoom, 3-digit counts, long pack and dish names, short viewports and the narrowest 1024 window.

## Two panel rounds took the design from 8.46 to 9.12

| Round | Version | owner | ux | visual | a11y | adversary | Avg | Gates |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | r1 | 8.6 | 8.6 | 8.3 | 8.4 | 8.4 | 8.46 | 5/5 pass |
| 2 | r2 | 9.1 | 9.2 | 9.2 | 9.1 | 9.0 | 9.12 | 5/5 pass |

A polish pass followed round 2. It added the 150% zoom range to the zoom rule and the focus ring on the review card group, and wrote the dialog rule (pinned header, scrolling body, the QR dialog's max height) into `Desktop · rule note`. It gave the dish page a text Back in the installed window, noted Thai word breaks, relabelled each 1280 frame with its cloned source, added the desktop strings to Copy gap 25 and moved the dock rule into the rule note.

## Eight follow-ups go to the owner and other units

- **Review:** a keyboard shortcuts sheet and a Settings "Keyboard shortcuts" toggle.
- **Hover:** rows and text links still need their own hover specs.
- **TOM-63:** dark theme at 1280.
- **Owner:** what a cold "/" shows on desktop.
- **Copy:** a desktop sign-in nudge, because free progress is kept per device and desktop Home starts at first run until sign-in.
- **Brand:** align the Legal and Home text wordmarks with the rail's Logo D lockup; the reference size is in `Shell · 1280 · notes`.
- **Allergy cards:** a QR handoff for the allergy card that carries no health data in the URL.
- **TOM-39 and TOM-40:** the signed-out Home shows "Your Gym pack" while Phrases shows Street Food as "Your pack" with Gym locked; both sources treat the chosen pack as a variable.
