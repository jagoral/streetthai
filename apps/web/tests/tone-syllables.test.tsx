import { createContentCatalog, type Dish, type Syllable } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import {
  designTokens,
  designTokensCss,
  phraseSizeAt,
  phraseSizes,
  tones,
  toneStrokePath,
  toneStrokePoint,
  type Tone,
} from "@streetthai/ui";
import { afterEach, beforeAll, beforeEach, describe, expect, onTestFinished, test } from "vitest";
import { page } from "vitest/browser";
import { ToneSyllables } from "../src/components/tone-syllables.tsx";
import { TalkWords } from "../src/features/daily-talk/talk-words.tsx";
import globalCss from "../src/styles.css?inline";
import { allPhrases } from "./all-phrases.ts";
import { frozenCatalog } from "./frozen-pack.ts";
import { lineExtremes } from "./line-extremes.ts";
import { worstCaseCard } from "./phrase-content.ts";
import { pageReady } from "./page-changed.ts";
import { mountRoutes, type MountedRoutes } from "./router-harness.tsx";
import { rgb } from "./screen-checks.ts";
import { resetZoom, zoomText } from "./zoom-text.ts";

const dishes = await frozenCatalog.listDishes();
const phrases = await allPhrases(frozenCatalog);
const prices = await frozenCatalog.listPrices();
const extremes = await newExtremes();
const steps = Array.from({ length: 21 }, (_, index) => index / 20);
const mounted: MountedRoutes[] = [];
/** A line as most pages draw it, or as the talk and the page of a phrase do. */
const anyPhrase = '[data-slot="tone-syllables"], [data-slot="talk-words"]';

beforeAll(async () => {
  const style = document.createElement("style");
  style.textContent = `${designTokensCss}${globalCss}`;
  document.head.append(style);
  const spellings = [
    ...dishes.flatMap(({ sentences }) => Object.values(sentences)),
    ...[...phrases, worstCaseCard()].flatMap(({ lines }) => Object.values(lines)),
    ...prices.flatMap(({ lines }) => Object.values(lines)),
    ...extremes,
  ].flatMap(({ syllables }) => syllables.map(({ soundSpelling }) => soundSpelling));
  await document.fonts.load('600 48px "Noto Sans"', `${spellings.join(" ")} -`);
});

beforeEach(async () => {
  await page.viewport(360, 740);
});

afterEach(async () => {
  unmountAll();
  await resetZoom();
  document.documentElement.classList.remove("dark");
});

test.each(["light", "dark"] as const)(
  "in %s each of the five tones draws its own stroke in its colour under its word",
  async (theme) => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    const syllables = tones.map(syllableOf);
    await mountPhrase(syllables);

    const drawn = toneElements();
    expect(drawn.map((element) => element.dataset["tone"])).toEqual([...tones]);
    drawn.forEach((element, index) => {
      const tone = tones[index];
      if (tone === undefined) throw new Error("more syllables than tones");
      const stroke = strokeOf(element);
      const colour = rgb(designTokens[theme].tone[tone]);
      expect(getComputedStyle(textOf(element)).color).toBe(colour);
      expect(getComputedStyle(stroke).stroke).toBe(colour);
      expect(stroke.querySelector("path")?.getAttribute("d")).toBe(toneStrokePath(tone));
    });
    expect(designTokens[theme].tone.mid).toBe(designTokens[theme].color.foreground);
  },
);

test("all words of a row stand on one baseline, whatever their tones", async () => {
  await mountPhrase(tones.map(syllableOf));
  const heights = toneElements().map((element) =>
    Math.round(textOf(element).getBoundingClientRect().top - element.getBoundingClientRect().top),
  );
  expect(heights).toHaveLength(tones.length);
  expect(new Set(heights).size).toBe(1);
});

test("a screen reader hears each syllable and its tone name, and not the stroke or the hyphen", async () => {
  await mountPhrase(tones.map(syllableOf));

  for (const element of toneElements()) {
    const spoken = element.cloneNode(true);
    if (!(spoken instanceof HTMLElement)) throw new Error("a syllable is not an element");
    for (const hidden of spoken.querySelectorAll("[aria-hidden=true]")) hidden.remove();
    expect(spoken.textContent).toMatch(new RegExp(`^\\S+ ${element.dataset["tone"]} tone$`));
    expect(spoken.querySelector("svg")).toBeNull();
  }
});

test("a short phrase stands at Phrase size and a long one at Long phrase size", async () => {
  await mountPhrase(tones.slice(0, 2).map(syllableOf));
  expect(sizeOf(phraseElement())).toBe("phrase");

  unmountAll();
  await mountPhrase(worstCaseCard().lines.male.syllables);
  expect(sizeOf(phraseElement())).toBe("long");
});

test("the mango sticky rice word steps down a size on a narrow phone instead of breaking", async () => {
  const dish = dishes.find(({ slug }) => slug === "mango-sticky-rice");
  if (dish === undefined) throw new Error("the pack has no mango sticky rice");

  await page.viewport(414, 896);
  await mountScreen(<DishLine dish={dish} />);
  expect(sizeOf(phraseElement())).toBe("long");
  expect(brokenWords()).toEqual([]);

  unmountAll();
  await page.viewport(320, 740);
  await mountScreen(<DishLine dish={dish} />);
  await expect.poll(() => sizeOf(phraseElement())).toBe("list");
  expect(brokenWords()).toEqual([]);
  expectNothingCut();
});

describe("every line of the frozen pack, and the extremes of newer content, at 360px", () => {
  const screens = [
    ...dishes.map((dish) => ({
      name: dish.slug,
      screen: <DishLine dish={dish} />,
    })),
    ...phrases.map((card) => ({
      name: card.id,
      screen: (
        <main className="px-6">
          <TalkWords line={card.lines.male} largest={46} hasMeanings />
        </main>
      ),
    })),
    ...prices.flatMap(({ id, lines }) =>
      Object.entries(lines).map(([voice, line]) => ({
        name: `${id} ${voice}`,
        screen: (
          <main className="p-8">
            <ToneSyllables syllables={line.syllables} size="long" />
          </main>
        ),
      })),
    ),
    ...extremes.map(({ name, syllables }) => ({
      name,
      screen: (
        <main className="px-6">
          <ToneSyllables syllables={syllables} />
        </main>
      ),
    })),
  ];

  test("at 100% text no row breaks inside a word, and no strokes touch", async () => {
    for (const { name, screen } of screens) {
      await mountScreen(screen);
      expect(brokenWords(), `${name}: broken words`).toEqual([]);
      expectNothingCut(name);
      expectStrokesApart(name);
      unmountAll();
    }
  });

  test.each([1.5, 2])("at zoom %s only a word wider than a row breaks", async (zoom) => {
    await zoomText(zoom);
    for (const { name, screen } of screens) {
      await mountScreen(screen);
      const rowWidth = roomOf(phraseElement());
      for (const word of brokenWords()) {
        const widths = [...word.children].map(cssWidth);
        expect(
          widths.reduce((total, width) => total + width, 0),
          `${name} ${word.textContent}`,
        ).toBeGreaterThan(rowWidth);
      }
      expectNothingCut(name);
      expectStrokesApart(name);
      unmountAll();
    }
  });
});

test.each([1, 1.5, 2])(
  "at zoom %s the lines of the talks keep their space where a browser rounds each letter up by half a px",
  async (zoom) => {
    await zoomText(zoom);
    const wider = document.createElement("style");
    wider.textContent = '[data-slot="tone-syllable-text"] { letter-spacing: 0.5px; }';
    document.head.append(wider);
    onTestFinished(() => wider.remove());
    for (const { id, lines } of phrases) {
      await mountScreen(
        <main className="px-6">
          <TalkWords line={lines.male} largest={46} hasMeanings />
        </main>,
      );
      for (const element of toneElements()) {
        expect(getComputedStyle(textOf(element)).letterSpacing).toBe("0.5px");
      }
      expectNothingCut(id);
      expectStrokesApart(id);
      unmountAll();
    }
  },
);

interface DishLineProps {
  readonly dish: Dish;
}

/** The order of a dish as it wraps on a phone with very large text. */
function DishLine({ dish }: DishLineProps) {
  return (
    <main className="px-6">
      <ToneSyllables syllables={dish.sentences.male.syllables} />
    </main>
  );
}

/** The extreme lines of the committed packs that the frozen pack does not already hold. */
async function newExtremes() {
  const committed = createContentCatalog("internal", committedLibrary);
  const frozen = new Set(
    [
      ...phrases.flatMap(({ lines }) => Object.values(lines)),
      ...dishes.flatMap(({ sentences }) => Object.values(sentences)),
      ...prices.flatMap(({ lines }) => Object.values(lines)),
    ].map(({ syllables }) => spelled(syllables)),
  );
  const lines = [
    ...(await allPhrases(committed)).flatMap(({ id, lines: { male, female } }) => [
      { name: `${id} male`, syllables: male.syllables },
      { name: `${id} female`, syllables: female.syllables },
    ]),
    ...(await committed.listDishes()).map(({ slug, sentences }) => ({
      name: slug,
      syllables: sentences.male.syllables,
    })),
  ];
  return lineExtremes(lines).filter(({ syllables }) => !frozen.has(spelled(syllables)));
}

function spelled(syllables: readonly Syllable[]): string {
  return syllables
    .map(({ soundSpelling, joinsNext }) => `${soundSpelling}${joinsNext ? "-" : " "}`)
    .join("");
}

test("a word wider than the page takes the rows it needs, with its meaning under them, above the next word", async () => {
  const long = ["prʉ́t", "sà", "paa", "kom"].map((soundSpelling, index, all) => ({
    soundSpelling,
    tone: "mid" as const,
    joinsNext: index < all.length - 1,
  }));
  const size = phraseSizeAt(30);
  const row = { meaningTop: size.rowHeight - 6, height: size.rowHeight - 6 + 24 };
  await mountScreen(
    <main style={{ width: 120 }}>
      <ToneSyllables
        syllables={[...long, syllableOf("high")]}
        fitted={{ size, width: undefined }}
        meanings={{
          texts: ["May", "polite word"],
          places: [],
          rows: [
            { from: 0, to: 1, ...row },
            { from: 1, to: 2, ...row },
          ],
          className: "text-ui-sm",
        }}
      />
    </main>,
  );
  const elements = toneElements();
  const [last, next] = elements.slice(-2);
  const [meaning, meaningOfNext] = phraseElement().querySelectorAll('[data-slot="word-meaning"]');
  if (!last || !next || !meaning || !meaningOfNext) throw new Error("the line is not there");
  expect(topOf(last), "the word has more than one row").toBeGreaterThan(topOf(elements[0] ?? last));
  const strokeEnd = strokeOf(last).getBoundingClientRect().bottom;
  expect(topOf(meaning)).toBeGreaterThanOrEqual(strokeEnd - 6);
  expect(topOf(textOf(next))).toBeGreaterThanOrEqual(meaning.getBoundingClientRect().bottom - 1);
  expect(topOf(meaningOfNext) - topOf(next), "a word in one row stays as it was").toBeCloseTo(
    row.meaningTop,
    0,
  );
});

async function mountPhrase(syllables: readonly Syllable[]): Promise<void> {
  await mountScreen(
    <main className="px-6">
      <ToneSyllables syllables={syllables} />
    </main>,
  );
}

async function mountScreen(screen: React.ReactNode): Promise<void> {
  mounted.push(mountRoutes({ initialPath: "/", routes: [{ path: "/", component: () => screen }] }));
  await pageReady(() => document.querySelector(anyPhrase) !== null);
  phraseElement();
}

function unmountAll(): void {
  for (const routes of mounted.splice(0)) routes.unmount();
}

function syllableOf(tone: Tone): Syllable {
  const syllable = phrases
    .flatMap(({ lines }) => lines.male.syllables)
    .find((candidate) => candidate.tone === tone && !candidate.joinsNext);
  if (syllable === undefined) throw new Error(`the pack has no ${tone} word`);
  return syllable;
}

function phraseElement(): HTMLElement {
  const element = document.querySelector<HTMLElement>(anyPhrase);
  if (element === null) throw new Error("no phrase is mounted");
  return element;
}

function sizeOf(phrase: HTMLElement): string | undefined {
  return phrase.dataset["size"];
}

function toneElements(): HTMLElement[] {
  return [...phraseElement().querySelectorAll<HTMLElement>("[data-tone]")];
}

function topOf(element: Element): number {
  return element.getBoundingClientRect().top;
}

function textOf(element: HTMLElement): Element {
  const text = element.firstElementChild;
  if (text === null) throw new Error("a syllable has no text");
  return text;
}

function strokeOf(element: HTMLElement): SVGSVGElement {
  const stroke = element.querySelector("svg");
  if (stroke === null) throw new Error("a syllable has no stroke");
  return stroke;
}

function brokenWords(): Element[] {
  return [...phraseElement().querySelectorAll('[data-slot="tone-word"]')].filter(
    (word) =>
      new Set([...word.children].map((child) => child.getBoundingClientRect().top)).size > 1,
  );
}

function cssWidth(element: Element): number {
  return Number.parseFloat(getComputedStyle(element).width);
}

/** The width that a row may take, also when the phrase is set narrower to make its rows even. */
function roomOf(phrase: Element): number {
  const column = phrase.parentElement;
  if (column === null) return cssWidth(phrase);
  const { paddingLeft, paddingRight } = getComputedStyle(column);
  return cssWidth(column) - Number.parseFloat(paddingLeft) - Number.parseFloat(paddingRight);
}

function expectNothingCut(name = ""): void {
  expect(document.documentElement.scrollWidth, `${name}: page width`).toBeLessThanOrEqual(
    window.innerWidth,
  );
  const phrase = phraseElement();
  const row = phrase.getBoundingClientRect();
  for (const element of toneElements()) {
    const { left, right } = textOf(element).getBoundingClientRect();
    expect(left, `${name}: left edge`).toBeGreaterThanOrEqual(row.left - 0.5);
    expect(right, `${name}: right edge`).toBeLessThanOrEqual(row.right + 0.5);
    expect(textOf(element).getClientRects(), `${name}: split syllable`).toHaveLength(1);
  }
  expect(getComputedStyle(phrase).overflow).toBe("visible");
}

function expectStrokesApart(name: string): void {
  const size = sizeOf(phraseElement());
  const named = Object.entries(phraseSizes).find(([key]) => key === size)?.[1];
  const fitted = Number(size ?? Number.parseFloat(getComputedStyle(phraseElement()).fontSize));
  const { stroke: strokeWidth } = named ?? phraseSizeAt(fitted);
  expect(strokeWidth, `${name}: known size`).toBeGreaterThan(0);
  const zoom = Number(document.documentElement.style.getPropertyValue("zoom") || "1");
  const lines = toneElements().map((element) => {
    const tone = tones.find((candidate) => candidate === element.dataset["tone"]);
    if (tone === undefined) throw new Error("a syllable has no tone");
    const box = strokeOf(element).getBoundingClientRect();
    return steps.map((step) => {
      const { x, y } = toneStrokePoint(tone, step);
      return { x: box.left + x * box.width, y: box.top + y * box.height };
    });
  });
  lines.forEach((line, index) => {
    for (const other of lines.slice(index + 1)) {
      const gap = Math.min(
        ...line.flatMap((from) => other.map((to) => Math.hypot(from.x - to.x, from.y - to.y))),
      );
      expect(gap, `${name}: gap between strokes`).toBeGreaterThan((strokeWidth + 1) * zoom);
    }
  });
}
