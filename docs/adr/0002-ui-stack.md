# shadcn/ui on Base UI with Tailwind CSS is the UI stack for `apps/web`

StreetThai builds its PWA screens with shadcn/ui components on Base UI primitives, styled with Tailwind CSS. shadcn/ui gives us component source we own and edit, Base UI handles accessibility, focus trapping and dismissal, and Tailwind is the only styling layer. This was the owner's call before the Design Prototype ([TOM-6](https://linear.app/tomasz-goral/issue/TOM-6)) starts, so the prototype's tokens and components land in a known stack. No spike was run.

## Components are owned source, not a dependency

shadcn/ui copies each component's source into the repo instead of shipping a versioned package. A component that the Design Prototype restyles is edited in place, and no upstream release can change how a screen looks. The cost is that upstream fixes have to be pulled in by hand with the shadcn CLI.

shadcn/ui primitives live in `apps/web/src/components/ui/`, shared cross-feature UI widgets and layout frames live in `apps/web/src/components/`, and feature screens plus feature-local logic live in `apps/web/src/features/<feature>/`.

## Only the design tokens are shared with the mobile app

`@streetthai/ui` (`packages/ui`) holds the design tokens and no components. The Phase 2 mobile app is a native [NitroUI](https://nitro-ui.com) app, not a Capacitor shell ([ADR-0001](0001-frontend-framework.md)). NitroUI renders native views, so it cannot use DOM components, Base UI or Tailwind. The token values are the one UI layer both apps can read, which keeps the PWA and the native app on the same colors, spacing and type scale.

Today the tokens hold CSS values, such as `px` sizes, `em` tracking and CSS font stacks. Before the NitroUI app starts, they need a platform-neutral form (plain numbers and hex colors), with `designTokensCss` converting them to custom properties for the web.

## Base UI is the primitive layer, not Radix

shadcn/ui can generate components on Radix or on Base UI. We use Base UI because the repo's motion skills (`animate`, `improve-animations`, `pick-ui-library`) already assume it, for example its `--transform-origin` variable for popovers that scale out of their trigger. Do not add `@radix-ui/*` packages. When a shadcn/ui component exists only in a Radix variant, port it to Base UI before adding it.

## Tailwind reads the design tokens

`@streetthai/ui` keeps `designTokens` as the single source of values, and `designTokensCss` declares them as `--st-<group>-<name>` custom properties. It also declares the shadcn/ui semantic variables (`--background`, `--primary`, ..., `--radius`) in `:root`, `.light` and `.dark`, each pointing at one `--st-*` property, never at a raw literal. The web build adds `designTokensCss` to `styles.css` (`apps/web/src/tokens-in-stylesheet.ts`), not to the HTML, because the phone stores the stylesheet once and every page would repeat it. `apps/web/src/styles.css` maps them into Tailwind with `@theme inline` (`--color-primary: var(--primary)`), resets Tailwind's default palette so only token colors exist, and maps the type scale (`text-ui-md`, `text-sound-lg`, `text-thai-xl`), fonts (`font-interface`, `font-sound`, `font-thai`), weights (`font-normal`, `font-medium`, `font-semibold`) and the 4px `--spacing` to the same `--st-*` properties. A Paper change is then one edit in `design-tokens.ts`, and every component follows.

Each tone has one variable, `--tone-<tone>`, the color of its Sound Spelling syllable and tone stroke. Tone syllables have no surface or border ([chapter 06 §2](../../internal-docs/product-vision/06-thai-phonetics-and-tone-system.md#2-tone-syllables-colour-diacritic-and-tone-stroke-wcag-2x-verified)), so a syllable is `text-tone-rising font-semibold`, also while it is spoken. The tab bar reads `--tab-glass`, `--tab-pill` and `--tab-inactive` the same way ([ADR-0004](0004-brand-palette.md)).

Old way: inline `style={{ color: tokenVar("color", "accent") }}`.
New way: `className="text-primary"`, where `primary` resolves to `var(--st-color-primary)`.

Use `cva` for components with real variants (size, intent, state) and `clsx` with `tailwind-merge` (the shadcn/ui `cn` helper) for conditional classes.

## Every other UI library comes from the `pick-ui-library` list

For any frontend need beyond components and styling, use the library that [`pick-ui-library`](../../.agents/skills/pick-ui-library/SKILL.md) names for it, such as motion for animation, zustand for state, Virtuoso for long lists and dnd kit for drag and drop. That skill is the source of truth, so do not copy its table here. Libraries leave the list only through a new ADR.

The first conversation moves its words without `motion`. It is among the first pages a stranger loads, on a phone connection, and it needs one spring that keeps its speed when a line changes in the middle. [`glide.ts`](../../apps/web/src/features/landing/glide.ts) gives that to the browser as keyframes.

Where shadcn/ui already wraps a library on the list, add it through shadcn/ui so it inherits the token theme: Vaul (drawer), Sonner (toast), cmdk (command), input-otp (OTP input) and recharts (chart).

## Dark mode uses the shadcn/ui TanStack Start provider, not next-themes

Theme switching follows the [shadcn/ui TanStack Start dark mode guide](https://ui.shadcn.com/docs/dark-mode/tanstack-start): a small `ThemeProvider` we own, which reads `localStorage` and sets the `dark` or `light` class on `<html>` through TanStack Router's `ScriptOnce` before hydration. `<html>` carries `suppressHydrationWarning` because that script changes its `class` and `style` before React hydrates. This replaces next-themes from the `pick-ui-library` list.

The Learner picks light, dark or the setting of the device in Settings, and the device is the default. The choice is saved in `localStorage`, not synced, because it belongs to the device and works signed out. The provider also writes the `theme-color` of the painted theme, so the browser bar matches the page. A page with `data-always-light`, as the landing page, keeps the bar and the ground behind it light on a dark device too.

A spike in `apps/web` (dev server and a production build serving the prerendered `/`) found that both work. With a stored `dark` on a light OS, nothing stored on a dark OS, and a stored `light` on a dark OS, both set the right class before hydration, kept it after, and logged no hydration or console warnings. Both inline scripts land first in `<body>`, so they run before any content paints, including from the prerendered offline shell. The shadcn/ui provider wins on fit rather than behaviour: it adds no dependency, `ScriptOnce` removes its script after running, and it is owned source like every other shadcn/ui component.

## Desktop options and practice keys sound through our own small Web Audio adapter

From 1024px, three rules decide what sounds, and the first that fits wins:

1. Picking an option (`data-option`) gives a low thump, by mouse or key: lines 1 and 2, a price, the polite word, a voice, Slower.
2. A key that plays, stops or moves the practice on (Space on the stage, or a key on a control with `data-practice`) gives a soft key click.
3. Everything else is silent: the rail, links, dialogs, moving through a list, other mouse clicks and touch.

A right and a wrong answer sound the same, and no sound has a melody, because pitch is what the learner listens for. The landing page has the one other sound: ice that somebody taps clinks for 0.2 s. It stays silent while a line is said.

Hearing Thai comes first. A sound starts just before its action runs and is over within 60 ms, inside the silence that opens a clip. A price answer and Slower let a clip that plays go on (`data-option="over-clip"`), so `putThaiFirst` halves their volume then. The "Click sounds" switch in the desktop Settings is saved in `localStorage`, not synced, because it belongs to the device. `presses.test.tsx` tries the keys and controls of the main desktop screens.

The sounds are two recordings from Josh W. Comeau's [`button-sounds`](https://github.com/joshwcomeau/button-sounds) (MIT), kept in `apps/web/src/audio/click-sounds/` as small mono files that the service worker precaches. We do not install the package: it brings howler and loads from a CDN by default, while we need two files, a random take and a volume.

## What this choice gives up

Tailwind puts styling in long class strings, which are harder to scan than a stylesheet, and owned component source means more code in the repo to review. Base UI is younger than Radix, so fewer third-party shadcn/ui blocks target it.

Revisit this decision if any of these happen:

- Base UI lacks a primitive the core screens need, and porting it is more work than writing it.
- Tailwind's runtime or build output breaks the offline PWA shell or its precache budget.
- The Thai and Sound Spelling text rules in [chapter 06](../../internal-docs/product-vision/06-thai-phonetics-and-tone-system.md) (Noto Sans, stacked diacritics never clip) cannot be met through Tailwind utilities.

## Consequences

- **No second styling system:** no CSS Modules, CSS-in-JS or component-level stylesheets in `apps/web` or `@streetthai/ui`. Global CSS holds only the Tailwind entry, the token properties, font faces, the safe-area and scroll-fade utilities, named motion curves and keyframes in `@theme`, the rules that pick what a prerendered page paints before the app runs, and a small `@layer base` of accessibility and mobile defaults (reset, `:focus-visible` ring, `touch-action`, `text-wrap` and reduced motion) taken from the Vercel design guidelines. A new `html:has(...)` rule is measured with the ball riding before it goes in, because the browser may check it again on every frame. One such rule once slowed the ball on every page.
- **One exception, the moving pictures of a Word Set:** each set keeps its drawings and the keyframes that move them side by side in `apps/web/src/features/words/moving/`, and its stylesheet travels as text inside the same lazy file. Dozens of keyframes that one screen needs would otherwise load on every page. The pictures are SVG and CSS and use the easing curves and picture colours of the tokens; no other component may do this. A tap on a word opens its row: the picture takes the whole width, and the word glides under it, larger. One word is open at a time, the tapped row keeps its place, and the others make room. The word sounds once, and the picture does what it means together with the voice. The voice comes 320 ms after the tap at the earliest, so that the eye finds the picture first, and the silence that a recording begins with counts. The next tap shows the second step. Under a verb stand its **Verb Uses**, two or three quiet lines with the verb marked in each. A tap plays one line once, nothing else plays, and the line takes the voice from a word that still waits for it. Such a set does not end on the card of its phrase, because the lines do that work for every word. "Hobbies" has pictures and such lines: under the picture and the larger word stand "I like", "I don't really like" and a question, and all words of the hobby are marked. Its pictures have no stylesheet of their own. Each one is a table of poses, a moment and a place for every part, and one function writes the keyframes from it with softer curves of its own, because a drawing then moves by joints, and the still picture and the start of the second step can't differ from where the movement ends. The first hobby stands open and silent from the start, its picture still, because Learners who saw only closed rows asked for a ready sentence, and its 21 words stand in four groups with a name. Each word of its lines has its **Word Meaning** under it, because all four people who used the page without them asked for it, also those who had done the first days. While a line plays, the word that the voice says keeps its colour and gets a bar, and the others turn grey at full contrast. Whoever comes back from "How to read the sounds" finds the hobby open that was open last. The page "Question words" ends its words with a note on mâi, "not", and mái, which asks, because they differ only by their tone and a wrong one turns a sentence around. The two words stand side by side with their strokes and without a sound, because mái sounds odd alone, and the two lines under them, a seller's question and the answer, say them. On a desktop an open word stands beside a smaller picture, so that a low window shows all lines. "Play all words" gives each word of such a set the whole screen, a dialog with its picture as large as it fits: one voice, one movement, the Learner's turn, then the next word. The second step comes only with a tap on the word. When a screen reader says the English first, "Play all words" stays in the list. All words of a set get one or none does, because a word without looks as if it had not loaded.
- **A second exception, the landing page:** its scenes stand over a drawing, so each size is a part of the window and not a step of the type scale. Its rules are [`street.css`](../../apps/web/src/features/landing/street/street.css), which every page loads because the HTML of `/` needs it before the first paint, and `film.css`, which travels as text inside the lazy file of the film. The film uses no motion library. Its drawing is cut into flat layers, and the browser moves them with the scroll through scroll timelines (`animation-timeline`), so nothing is drawn again while a finger moves. One large drawing that a script changed for every frame looked choppy on an iPhone. A browser without scroll timelines gets the same movement from a script. Each scene is a stop of the browser's own `scroll-snap` with `scroll-snap-stop: always`, which `design-taste-frontend` forbids elsewhere, because a scroll that ended between two scenes showed two halves of a picture. On a touch screen no script steers a swipe. A wheel, a trackpad and the scroll keys need one, because the browser lets a small push fall back to where it began: there one push, small or large, leads exactly one scene on ([`pushes.ts`](../../apps/web/src/features/landing/street/film/pushes.ts)). The list of Topics and the questions below the film scroll freely. Each layer also has its place as a style of its own, because Safari's engine draws a layer that comes into the page once before its scroll timeline applies, and the shapes flashed in a corner. On a touch screen the street is built once, for the lowest window seen and with a fifth more drawing below it, because Chrome on an iPhone resizes the page many times while its bars slide away ([`film-window.ts`](../../apps/web/src/features/landing/street/film/film-window.ts)). A layer is only as large as the part of it that is seen. Except for the words on the road and the picture of the app, it has at most two device pixels for each CSS pixel, because the layers around one scene would otherwise take over 600 MB on a phone with three. The stage is `100lvh` high while the words stand in `100svh`, so no empty strip shows when the bars of a phone browser go away. The page keeps the light theme also on a dark device, because its story runs from noon to night.
- **Marketing routes follow the same stack:** `design-taste-frontend` work under `apps/web/src/routes/_marketing/**` still uses Tailwind and the same tokens.
