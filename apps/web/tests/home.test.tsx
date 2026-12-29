import type { ContentCatalog } from "@streetthai/content";
import { designTokensCss } from "@streetthai/ui";
import { afterEach, beforeAll, beforeEach, expect, test } from "vitest";
import { cdp, page } from "vitest/browser";
import { AppShell } from "../src/components/app-shell.tsx";
import { HomeScreen } from "../src/features/home/home-screen.tsx";
import { createFocusReturn } from "../src/lib/focus-return.ts";
import { createSoundsMark } from "../src/features/sounds/sounds-mark.ts";
import { createStageMemory, type StageMemory } from "../src/stage/stage-memory.ts";
import globalCss from "../src/styles.css?inline";
import { frozenCatalog } from "./frozen-pack.ts";
import { courseUpTo, homeSource } from "./home-source.ts";
import { mountRoutes, type MountedRoutes } from "./router-harness.tsx";
import {
  boxOf,
  expectNoHorizontalOverflow,
  expectNoOverlap,
  expectReadable,
  expectTargets,
  loadFonts,
} from "./screen-checks.ts";
import { holdAnimations } from "./stepped-motion.ts";
import { resetZoom, zoomText } from "./zoom-text.ts";
import { noWays } from "./no-ways.ts";

const wayOn = { name: "Start: Not spicy, please", path: "/phrases/not-spicy" };

const mounted: MountedRoutes[] = [];

beforeAll(async () => {
  const style = document.createElement("style");
  style.textContent = `${designTokensCss}${globalCss}`;
  document.head.append(style);
  await loadFonts();
});

beforeEach(async () => {
  await page.viewport(414, 896);
});

afterEach(async () => {
  for (const routes of mounted.splice(0)) {
    routes.unmount();
  }
  await setReducedMotion("reduce");
  await resetZoom();
});

test("a first visit shows the first Scene in grey, names its first phrase and has one way on", async () => {
  mountHome();

  await expect.element(page.getByRole("heading", { level: 1, name: "StreetThai" })).toBeVisible();
  await expect.element(page.getByRole("heading", { level: 2, name: "Today" })).toBeVisible();
  expect(steps()).toEqual(["now: Learn “Breakfast at Lek's”5 phrasesFirst days"]);
  await expect.element(page.getByText("Next: Not spicy, please. 1 of 5.")).toBeInTheDocument();
  expect(all("path-stroke")).toHaveLength(5);
  expect(all("path-stroke-done")).toHaveLength(0);
  expectBallAt(0);
  expect(page.getByRole("main").element().textContent).not.toMatch(/offline/i);
  const links = page.getByRole("main").getByRole("link").elements();
  expect(links.map((link) => link.getAttribute("href"))).toEqual([wayOn.path]);
});

test("the title of the Scene cannot break inside a name with a hyphen, which Safari does", async () => {
  mountHome({ content: withFirstScene("At the 7-Eleven") });
  await expect.element(page.getByRole("list", { name: "Today" })).toBeVisible();
  expect(steps()).toEqual(["now: Learn “At the 7-\u2060Eleven”5 phrasesFirst days"]);
});

const aboutDrawing = page.getByText(
  "Each line is one phrase. Its shape shows how your voice moves in the first sound.",
);

test("one line says what the drawing is, also on later days", async () => {
  mountHome();
  await expect.element(aboutDrawing).toBeVisible();
  for (const routes of mounted.splice(0)) routes.unmount();
  mountHome({ opened: ["not-spicy"] });
  await expect.element(page.getByRole("link", { name: /^Continue: / })).toBeVisible();
  await expect.element(aboutDrawing).toBeVisible();
});

test.each([
  [360, 568],
  [800, 360],
])("on a low screen of %i x %i that line leaves the room for Start", async (width, height) => {
  await page.viewport(width, height);
  mountHome();
  await expect.element(aboutDrawing).toBeInTheDocument();
  await expect.element(aboutDrawing).not.toBeVisible();
});

test("the phrases done in the Scene have their colour, and the ball waits at the next one", async () => {
  mountHome({ opened: ["not-spicy", "no-chili"] });

  await expect
    .element(page.getByText("Next: One bottle of plain water, please. 3 of 5."))
    .toBeInTheDocument();
  expect(all("path-stroke-done")).toHaveLength(2);
  expectBallAt(2);
  await expect
    .element(page.getByRole("link", { name: "Continue: One bottle of plain water, please" }))
    .toBeVisible();
});

test("a sentence that a Build-up ended in has its colour further on, and the ball stays", async () => {
  mountHome({ opened: ["not-spicy"], built: ["check-bill"] });

  await expect.element(page.getByText(/ 2 of 5\. 2 so far\.$/)).toBeInTheDocument();
  const done = all("path-stroke").map(
    ({ parentElement }) => parentElement?.querySelector('[data-slot="path-stroke-done"]') !== null,
  );
  expect(done).toEqual([true, false, false, false, true]);
  expectBallAt(1);
});

test("after the last phrase of a Scene, Home shows the next Scene in grey", async () => {
  mountHome({ opened: courseUpTo(frozenCatalog, "check-bill") });

  await expect.element(page.getByText("Learn “Iced tea and a snack”")).toBeVisible();
  expect(all("path-stroke-done")).toHaveLength(0);
  expectBallAt(0);
});

test.each([
  { name: "in a row", opened: ["not-spicy", "no-chili"], from: 1, leaves: 0 },
  {
    name: "into the row below",
    opened: courseUpTo(frozenCatalog, "bottle-of-water"),
    from: 2,
    leaves: 1,
  },
])(
  "back on Home the ball rides over the stroke just done, $name",
  async ({ opened, from, leaves }) => {
    await setReducedMotion("no-preference");
    await holdAnimations();
    const memory = createStageMemory();
    memory.home = { scene: "first-days/first-breakfast", index: from };
    mountHome({ opened, memory });

    await expect.poll(() => ridingParts().length).toBeGreaterThan(0);
    expect(all("path-ball-leaving")).toHaveLength(leaves);
    const riding = ridingParts();
    expect(riding).toContain("path-stroke-done");
    expect(ridingParts("transform")).toEqual([leaves === 1 ? "path-ball-leaving" : "path-ball"]);
    for (const animation of document.getAnimations()) animation.finish();
    expectBallAt(from + 1);
    expect(memory.home).toEqual({ scene: "first-days/first-breakfast", index: from + 1 });
  },
);

test("with reduced motion the ball stands at the next phrase at once", async () => {
  const memory = createStageMemory();
  memory.home = { scene: "first-days/first-breakfast", index: 0 };
  mountHome({ opened: ["not-spicy"], memory });

  await expect.element(page.getByText("Next: No chili, please. 2 of 5.")).toBeInTheDocument();
  expect(ridingParts()).toEqual([]);
  expectBallAt(1);
});

test.each([
  { width: 390, height: 844, zoom: 1 },
  { width: 360, height: 640, zoom: 1 },
  { width: 360, height: 740, zoom: 2 },
])(
  "Home fits $width x $height at zoom $zoom, with nothing cut or on top of another",
  async ({ width, height, zoom }) => {
    await page.viewport(width, height);
    mountHome();
    const main = page.getByRole("main");
    await expect.element(main).toBeVisible();
    if (zoom > 1) await zoomText(zoom);

    expectNoHorizontalOverflow(main.element());
    expectTargets(main.element());
    expectReadable(main.element());
    const path = document.querySelector('[data-slot="scene-path"]');
    if (path === null) throw new Error("Home has no path");
    expectNoOverlap([...main.element().querySelectorAll("p, h2, li, a"), path]);
  },
);

test.each([
  [390, 844],
  [360, 640],
  [320, 568],
])("at %i x %i Start stands above the tab bar before any scrolling", async (width, height) => {
  await page.viewport(width, height);
  mountHome();
  const button = page.getByRole("link", { name: wayOn.name });
  await expect.element(button).toBeVisible();
  const bar = 12 + 60;
  expect(boxOf(button.element()).bottom).toBeLessThanOrEqual(height - bar);
});

test("on a tall phone each stroke has the name of its phrase under it", async () => {
  await page.viewport(390, 844);
  mountHome();
  await expect.element(page.getByRole("link", { name: wayOn.name })).toBeVisible();
  const strokes = all("path-stroke").map(boxOf);
  const names = all("path-name").map((name) => ({
    text: name.textContent,
    ...boxOf(name),
  }));
  expect(names).toHaveLength(strokes.length);
  for (const [index, { text, left, top }] of names.entries()) {
    expect(text).not.toBe("");
    expect(top).toBeGreaterThanOrEqual(strokes[index]?.bottom ?? Infinity);
    expect(Math.abs(left - (strokes[index]?.left ?? Infinity))).toBeLessThanOrEqual(1);
    expect(strokes[index]?.height).toBeCloseTo(72, 0);
  }
});

test("without names the strokes take the room up to 112 px, with as much space above them as below", async () => {
  await page.viewport(390, 800);
  mountHome();
  await expect.element(page.getByRole("link", { name: wayOn.name })).toBeVisible();
  const strokes = all("path-stroke").map(boxOf);
  const [first, last] = [strokes[0], strokes.at(-1)];
  const path = document.querySelector('[data-slot="scene-path"]');
  if (first === undefined || last === undefined || path === null) throw new Error("no path");
  expect(first.height).toBeCloseTo(112, 0);
  expect(last.top - first.bottom).toBeCloseTo(36, 0);
  expect(first.top - boxOf(path).top).toBeCloseTo(boxOf(path).bottom - last.bottom, 0);
});

test("on a small phone the rows come closer before the strokes get lower", async () => {
  await page.viewport(320, 500);
  mountHome();
  await expect.element(page.getByRole("link", { name: wayOn.name })).toBeVisible();
  const strokes = all("path-stroke").map(boxOf);
  const [first, last] = [strokes[0], strokes.at(-1)];
  if (first === undefined || last === undefined) throw new Error("no path");
  expect(first.height).toBeLessThan(112);
  expect(last.top - first.bottom).toBeCloseTo(12, 0);
});

test("Start opens the next phrase", async () => {
  const { name, path } = wayOn;
  const { router } = mountHome();

  await page.getByRole("link", { name, exact: true }).click();

  await expect.element(page.getByRole("heading", { level: 1, name: path })).toBeVisible();
  expect(router.state.location.pathname).toBe(path);
});

test.each([
  [844, 390, "not-spicy"],
  [800, 360, "check-bill"],
  [667, 375, "takeaway"],
])(
  "on a phone held sideways at %i x %i Start stands above the tab bar",
  async (width, height, opened) => {
    await page.viewport(width, height);
    mountHome({ opened: courseUpTo(frozenCatalog, opened) });
    const start = page.getByRole("link", { name: /^Continue: / });
    await expect.element(start).toBeVisible();
    const main = page.getByRole("main").element();
    const spaceAboveBar = 16;
    const bar = Number.parseFloat(getComputedStyle(main).paddingBottom) - spaceAboveBar;
    expect(bar).toBeGreaterThan(60);
    expect(boxOf(start.element()).bottom).toBeLessThanOrEqual(height - bar);
    expectBallAt(document.querySelectorAll('[data-slot="path-stroke-done"]').length);
    expectNoHorizontalOverflow(main);
  },
);

test("Home shows no Review, hands-free, days left, time of day or internal names (ch.07 §1B)", async () => {
  await page.viewport(360, 640);
  mountHome();

  const main = page.getByRole("main");
  await expect.element(main.getByRole("link").first()).toBeVisible();
  expect(main.element().textContent).not.toMatch(
    /review|hands-free|days? left|morning|afternoon|evening|night|drill|loop|fsrs|day \d|pack/i,
  );
  expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth);
});

function noStorage(): never {
  throw new Error("Home has no storage here");
}

interface HomeSetup {
  content?: ContentCatalog;
  /** The phrases the Learner has opened, the last one last. */
  opened?: readonly string[];
  /** The phrases that a Build-up ended in. */
  built?: readonly string[];
  memory?: StageMemory;
}

/** The library with another title on the Scene that Home opens first. */
function withFirstScene(title: string): ContentCatalog {
  const [first, ...topics] = frozenCatalog.topics;
  const [opening, ...scenes] = first?.scenes ?? [];
  if (first === undefined || opening === undefined) throw new Error("the library has no Scene");
  return {
    ...frozenCatalog,
    topics: [{ ...first, scenes: [{ ...opening, title }, ...scenes] }, ...topics],
  };
}

function mountHome({
  content = frozenCatalog,
  opened = [],
  built = [],
  memory = createStageMemory(),
}: HomeSetup = {}): MountedRoutes {
  const source = homeSource(content, opened);
  for (const id of built) source.places.build({ id });
  const focusReturn = createFocusReturn();
  const routes = mountRoutes({
    initialPath: "/",
    routes: [
      {
        path: "/",
        component: () => (
          <HomeScreen
            {...source}
            ways={noWays}
            memory={memory}
            focusReturn={focusReturn}
            soundsMark={createSoundsMark(noStorage)}
            voice="male"
          />
        ),
      },
      { path: wayOn.path, component: () => <AppShell title={wayOn.path} /> },
    ],
  });
  mounted.push(routes);
  return routes;
}

/** The program of today, each step with its state. */
function steps(): string[] {
  return [...document.querySelectorAll('[data-slot="day-steps"] li')].map((step) => {
    const [, ...words] = [...step.children].map(({ textContent }) => textContent);
    return `${step.getAttribute("aria-current") === "step" ? "now" : "other"}: ${words.join(" ")}`;
  });
}

function all(slot: string): Element[] {
  return [...document.querySelectorAll(`[data-slot="${slot}"]`)];
}

function expectBallAt(index: number): void {
  const stroke = all("path-stroke")[index];
  const [ball] = all("path-ball");
  if (stroke === undefined || ball === undefined) throw new Error("the path has no ball");
  const { left, width, top, height } = boxOf(ball);
  expect(Math.abs(left + width / 2 - boxOf(stroke).left)).toBeLessThan(1);
  expect(top + height / 2).toBeGreaterThan(boxOf(stroke).top - 1);
  expect(top + height / 2).toBeLessThan(boxOf(stroke).bottom + 1);
}

/** The parts of the path with an animation, by their slot, or only those where it changes `property`. */
function ridingParts(property?: "transform"): string[] {
  return document.getAnimations().flatMap(({ effect }) => {
    if (!(effect instanceof KeyframeEffect)) return [];
    const slot = effect.target?.getAttribute("data-slot") ?? "";
    const changes =
      property === undefined || effect.getKeyframes().some((frame) => property in frame);
    return slot.startsWith("path-") && changes ? [slot] : [];
  });
}

function setReducedMotion(value: "reduce" | "no-preference") {
  return cdp().send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value }],
  });
}
