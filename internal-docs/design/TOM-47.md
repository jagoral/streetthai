# TOM-47 mid-fi legal page template at 390 and 1280

One mid-fi template serves Terms, Privacy and Refund. It is drawn as the Privacy page because Privacy has the sub-processor table, and it lives on the Paper page "Legal & Email" in the file "Street Thai". The pages are public, prerendered `_marketing` routes outside the app shell: there is no tab bar and no sign-in, so Paddle's domain reviewer can open them. All legal text is draft placeholder copy for layout. A lawyer writes the final text. The panel converged in round 2 at an average of 9.08.

## The Legal & Email page holds these frames

The page frames sit in one row from x 0. The annotations sit to the left at x -1600 and x -880.

| Frame | What it holds |
| --- | --- |
| `Legal · draft copy marker` | A chip above the frames saying all legal text is draft. It is design-only: never shipped or shown to Paddle, and removed when legal review signs off |
| `Legal · 390` | The Privacy page drawn at full height, not clipped at 844 |
| `Legal · 390 · contents open` | The "On this page (9)" disclosure opened into 9 anchor links, each 44 tall |
| `Legal · table scrolled` | The sub-processor table after a sideways scroll of 390, shown with keyboard focus |
| `Legal · 1280` | A 760 text column with prose capped at 576, and a sticky 240 "On this page" rail |
| `Legal · Refund differences` | What changes on the Refund page, with a mini mock of its top at 390 |
| `Legal · Terms differences` | What changes on the Terms page, with a mini mock including 4.1 Prices |
| `Legal · index` | The AC map, the shared anatomy and the DoD checks |
| `Legal · states` | The DoD-7 table, reflow, focus rules and the focused "Skip to content" link |
| `Legal · notes` | Mobbin references, design skills, Foundations follow-ups and doc follow-ups |

The status bar, the home indicator and the top bar pattern are cloned from TOM-41's `404 · 390`. No frame has a filled button.

## Every page shares one anatomy

The order is the same at both widths:

1. A skip link ("Skip to content") as the first tab stop, shown only on focus.
2. A text Back and the wordmark, which links to "/". Both are 44 targets.
3. The H1.
4. The line "Last updated 6 Dec 2026 · Effective 6 Dec 2026", muted, directly under the H1 and never in the footer.
5. A plain summary of 2-3 lines.
6. The contents list.
7. Numbered H2 sections with numbered H3 subsections (2.1, 2.2). Section text is always expanded and never in accordions, so find-in-page and shared `#anchors` work.
8. A contact block. Privacy adds a data-protection line.
9. The footer:
   - "[Seller legal name] · Sold by Paddle.com Market Ltd, our merchant of record."
   - "English is the binding version."
   - plain links to the other two pages, each a 44 target, with the current page as plain text.

```mermaid
flowchart TD
  Open["Legal page opens"] --> Marker{"Return marker present? (?from=app or sessionStorage)"}
  Marker -->|yes| BackApp["Back goes to the marked app URL"]
  Marker -->|no| BackRoot["Back goes to /"]
  Anchor["Contents link or Back to contents"] --> Replace["replaceState(null, '', location.pathname + location.search + '#id')"]
  Replace --> Focus["Focus moves to the H2 (tabindex=-1) or the summary row"]
```

- **Back never calls `history.back()`.** An installed PWA has no browser back, and anchor jumps would add history entries. The app opens legal pages with a same-origin return marker. Back goes to that URL when it exists and to "/" otherwise. Anchor jumps use `replaceState` with the query string kept, so the `?from=app` marker survives.
- **Contact us is a plain support email.** The address `support@[domain]` is shown as visible, selectable text with a `mailto` link and a prefilled subject. There is no form, because there is no admin panel or CMS to receive it, and an iOS Home Screen app may have no mail app. The same address serves TOM-43's "Didn't get an email? Contact us" sheet, the TOM-42 sign-in legal line and the Settings footer (later: TOM-55), which closes TOM-43's Copy gap 16(f).

## Type stays inside the tokens and steps up at 1280

| Level | 390 | 1280 |
| --- | --- | --- |
| H1 | `--text-ui-lg` medium | 36/44, the `--text-sound-lg` size and line height in Geist (Foundations follow-up) |
| H2 | `--text-ui-md` medium, `--space-8` above | `--text-ui-lg` medium |
| H3 | `--text-ui-sm` medium | `--text-ui-md` medium |
| Body | `--text-ui-md` | `--text-ui-md` |
| Meta and table | `--text-ui-sm` | `--text-ui-sm` |

At 1280 the prose is capped at 576, about 70-75 characters of 16px Geist, and only the table breaks out to the full 760 column. The grid is the 760 column, a 64 gap and the 240 rail, centred. Links are the only accent: ink with an underline. The disclosure outline uses `--border`, so it never outweighs the H1.

## Contents is a disclosure at 390 and a sticky rail at 1280

- **At 390:** one native `details` with `id=contents`, closed on load, under the summary. It opens in place with no animation and needs no manual `aria-expanded`. Each H2 has `tabindex=-1`, so focus moves to it after a jump. The top bar is not sticky, so `scroll-margin-top` only adds breathing room. A quiet "Back to contents" link after the last section jumps to `#contents`, reopens it and moves focus to the summary row.
- **At 1280:** a sticky `nav aria-label="On this page"` rail of 240 lists the H2s only. Rows are at least 44 with `--space-1_5` vertical padding, so wrapped items keep the rhythm. The current section has an ink bar, medium weight and `aria-current`, never colour alone.
- **The breakpoint is 1100.** At 1100 and below the rail collapses into the same disclosure and "Back to contents" shows. Above 1100 it is hidden.

## The sub-processor table scrolls inside its own region

The page never scrolls sideways at any width; only the table region does.

- **Columns:** Name, Purpose, Data, Location, Transfer safeguard, Link.
- **Rows:** 10 rows from ch.04 §4. Fly.io is left out because it is an inactive fallback.
- **Independent controllers:** Paddle, Apple, Google and Mozilla are labelled in their Purpose cells. Mozilla appears for push reminders only.
- **Unsourced facts:** every transfer safeguard that ch.04 does not give reads "[to confirm]". Only Supabase, Vercel, Paddle and RevenueCat have sourced values.

How the table is wired:

- **Label:** the visible label "Who processes your data (10)" has `id=subproc-caption`, and the table also holds a visually hidden `caption` with the same words.
- **Region:** a `div` with `role=region`, `tabindex=0` and `aria-labelledby=subproc-caption`. It uses `overflow-x: auto` and `overscroll-behavior-x: contain`, so a sideways fling never fires browser back. Its border is `--input`, so the focusable region is visible at rest.
- **Headers:** `th scope=col` for the column headers and `th scope=row` for each Name.
- **Focus:** a 2px `--ring` outline at offset 2 on `:focus-visible`, and arrow keys scroll the region.

| Width | Table | Behaviour |
| --- | --- | --- |
| 390 | 774 wide in a 358 column: Name 136, Purpose 150, Data 140, Location 100, Transfer safeguard 150, Link 98 | Name is `position: sticky` on the card fill and gets an edge shadow (150ms fade) once scrolled. A right fade starts below the `--muted` header and hides at the end of the scroll. The visible line "Scroll sideways for more" stays static at every position |
| 1280 | 758 wide, breaking out of the 576 prose: Name 136, Purpose 164, Data 128, Location 100, Transfer safeguard 150, Link 80 | All 6 columns fit, with no scroll and no fade. The region stays for zoom |
| Below 360 | Same as 390 | Name stops being sticky, so it never takes most of the screen |

`Legal · table scrolled` shifts the whole table left by 390 with every column width unchanged, so its row heights match `Legal · 390`. With 28 still to scroll, the right fade shows over the Link column. Reflow was checked at 320 CSS px and 400%, and links and the email use `overflow-wrap: anywhere`.

## Refund and Terms differ only in their sections

**Refund Policy (6 sections, no table):**

- **Summary:** the TOM-43 line, "7-day refund, no questions asked. Your local consumer rights still apply." It stays word for word in sync with the paywall. Only the legal fix in Copy gap 19(e) may change it, and then on both surfaces at once.
- **Section 1:** the promise. It adds "This is on top of your legal rights, not instead of them." It also carries bracketed legal questions about when the 7 days start and how the promise fits with the Art. 16(m) waiver.
- **Section 2:** Paddle as merchant of record, with plain links to Paddle's refund policy and paddle.net.
- **Section 3:** how to ask, and the statement name "PADDLE.NET* STREETTHAI".
- **Section 4:** opens with "This is a separate legal right. The 7-day promise is extra." It then covers the EU/UK 14-day withdrawal right, the Art. 16(m) waiver and Paddle's withdraw function (TOM-55 hook).
- **Section 5:** the plan rules.
- **Section 6:** contact.

**Terms of Service (10 sections, no table):**

- **Section 1:** names the seller in the body, because Paddle's domain review looks for it.
- **4.1 Prices:** the TOM-43 prices, "90-Day Pass $19.99 one time, never renews. Monthly $9.99/mo. Annual $59.99/yr. [Tax included where it applies.]" The cold pages ship after Dec 21, so this is where the review sees prices.
- **Refunds section:** one line and a link to the Refund page, so the two pages cannot disagree.
- **Liability, governing law and changes:** left for legal.

## Every state but offline is N/A, and offline comes from the precache

`Legal · states` gives each N/A a reason.

- **Loading, empty and error:** N/A, because the pages are prerendered HTML with fixed content and make no requests after load. A wrong URL gets TOM-41's 404, and a server failure gets TOM-41's generic error.
- **Locked:** N/A, because the pages are public.
- **Offline:** the three pages are small files in the service worker precache. They open offline in the installed app and in any browser that has loaded StreetThai once, and the meta line shows which version is cached. Only a first-ever visit with no connection and no service worker gets the browser's own offline page.

## These decisions are logged in the TOM-37 Decisions Log

The entry is "Legal template (TOM-47)". It records the one template for three pages, the text Back, the meta line under the title, the 390 disclosure and the 1280 rail, sections that are never in accordions, the sub-processor table in its own labelled region, the plain support email, and the Refund page must-haves. The rounds then made these calls:

- **Round 1:**
  - The draft marker moved out of the page anatomy into a chip.
  - The Back return-marker rule.
  - The 1100 rail breakpoint.
  - The prose cap at 576.
  - The visible Terms prices.
  - Bracketed safeguards.
  - "Who processes your data".
- **Polish pass:** `replaceState` keeps the query string, and the auth row became a hosting question.

## Open copy and owner questions: Copy gap 19

Copy "Gaps for the owner" 19 lists every English UI string on the page and these questions:

- (a) The seller legal name and postal address (Polish JDG, ch.04 §2 virtual office). They appear in Privacy §1, the Privacy contact block, Terms §1 and every footer.
- (b) The support domain for `support@[domain]`. This also closes gap 16(f).
- (c) Who hosts the auth and progress database. Better Auth is a library we run, not a processor, while ch.04 §4 and ADR-0005 name Supabase. The row is drawn as "[Auth provider]".
- (d) Other unknown sub-processor facts:
  - the voice provider (Azure or Google) and its policy link;
  - the safeguards for AWS Bedrock, the voice provider, Cloudflare, Plausible, Resend and Apple/Google/Mozilla;
  - the UK Art. 27 representative.
- (e) Legal questions:
  - Does "7 days" read as additional to the EU/UK 14-day right and Paddle's own 14-day window?
  - When do the 7 days start, for Early Access buyers and for renewals?
  - Does "on top of your legal rights" fit with the Art. 16(m) waiver?
  - The fix may reword the TOM-43 refund line on both the paywall and the Refund page.
- (f) Confirm "English is the binding version", and whether a Thai summary is wanted later.
- (g) Doc cleanup: ch.04 §4 still lists the PDPA age gate, which contradicts Q2. No age section is drawn.
- (h) Terms §10 (liability, governing law and changes) is left for legal.
- (i) Confirm the Terms 4.1 prices and "[Tax included where it applies.]".

## Mobbin references and design skills

All references are on Mobbin, with links in `Legal · notes`. They are used for structure only, because none of the calm brands searched had legal pages.

- **Borrowed:**
  - Brave Terms of Use: one closed contents row.
  - Clue Terms of Service: the last-updated line under the H1, and numbered sections.
  - Mintlify docs: the right "On this page" rail.
  - Stake Financials: a table scrolling in its own container with the first column fixed.
  - Klook Compare packages: the shadow edge on the fixed column.
- **Rejected:** talabat's closed accordion per section, because it breaks find-in-page and anchors.

Skills applied:

- `design-taste-frontend`: equal left and right edges on one grid per width, a prose measure of about 70-75 characters, one link style, and no sideways page scroll.
- `mobile-native`: `overscroll-behavior-x: contain` on the region, selectable body text and email, zoom never disabled, and 44 targets on every link.
- `apple-design`: way-finding on every screen (Back, the contents list, the current-section mark, Back to contents), and scroll edge effects instead of extra dividers.
- `emil-design-eng`: the disclosure opens with no animation, and the edge shadow fades in over 150ms only once scrolled.
- `break-ui`:
  - long bracketed names kept to 2 lines;
  - 3-line location cells;
  - the longest H2 wrapping in the 240 rail;
  - reflow at 320 / 400%;
  - a missing mail app.

## Follow-ups

- **Reading line height (Foundations).** Long-form reading wants a body line height of 24-26 instead of `--text-ui-md-line-height` (22). The frames stay at 22 until the token exists.
- **Desktop title token (Foundations).** There is no desktop display size in the UI scale. The proposal is `--text-ui-xl` at 36/44, replacing the borrowed `--text-sound-lg` value on the 1280 H1.
- **H2 step (Foundations).** The 390 H2 is body-sized, so weight and spacing carry the step. The proposal is a heading size of about 19-20 between `--text-ui-md` and `--text-ui-lg`.
- **ch.04 §4 age gate (docs).** Remove the PDPA age gate, which contradicts Q2.
- **Auth sub-processor (docs).** Make ch.04 §4 and ADR-0005 name whoever hosts the auth and progress database, to match the TOM-42 Better Auth decision.
- **Legal review before Paddle goes live.** Gap 19(e), plus the TOM-43 legal follow-ups.

## Expert loop scores

| Round | Version | owner | ux | visual | a11y | adversary | Avg | Gates |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | r1 | 8.6 | 8.6 | 8.2 | 8.2 | 8.2 | 8.36 | 6/6 pass |
| 2 | r2 | 9.2 | 9.1 | 8.8 | 9.2 | 9.1 | 9.08 | 7/7 pass |

The bar was an average of 8.5 with a floor of 8.0. A polish pass followed round 2. It fixed the fade clip regression, the 1280 column widths, the region labelling, the query string in `replaceState`, and the auth hosting question.
