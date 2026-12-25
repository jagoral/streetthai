import { designTokensCss } from "@streetthai/ui";
import { afterEach, beforeAll, expect, test } from "vitest";
import { cdp, page } from "vitest/browser";
import { AppShell } from "../src/components/app-shell.tsx";
import { HomeScreen } from "../src/features/home/home-screen.tsx";
import { createFocusReturn } from "../src/lib/focus-return.ts";
import { createSoundsMark } from "../src/features/sounds/sounds-mark.ts";
import { createStageMemory, type StageMemory } from "../src/stage/stage-memory.ts";
import globalCss from "../src/styles.css?inline";
import { frozenCatalog } from "./frozen-pack.ts";
import { homeSource } from "./home-source.ts";
import { mountRoutes, type MountedRoutes } from "./router-harness.tsx";
import {
  boxOf,
  expectNoHorizontalOverflow,
  expectNoOverlap,
  expectReadable,
  expectTargets,
  loadFonts,
} from "./screen-checks.ts";
import { resetZoom, zoomText } from "./zoom-text.ts";

const actions = [
  { name: "Start: Not spicy, please", path: "/phrases/not-spicy" },
  { name: "Order food", path: "/food" },
  { name: "Prices", path: "/prices" },
] as const;

const mounted: MountedRoutes[] = [];

beforeAll(async () => {
  const style = document.createElement("style");
  style.textContent = `${designTokensCss}${globalCss}`;
  document.head.append(style);
  await loadFonts();
});

afterEach(async () => {
  for (const routes of mounted.splice(0)) {
    routes.unmount();
  }
  await setReducedMotion("reduce");
  await resetZoom();
  await page.viewport(414, 896);
});

test("a first visit shows the first Scene in grey, names its first phrase and links to three things", async () => {
  mountHome();

  await expect.element(page.getByRole("heading", { level: 1, name: "StreetThai" })).toBeVisible();
  await expect.element(scene("Breakfast at Lek's")).toBeVisible();
  await expect.element(page.getByText("First days")).toBeVisible();
  await expect.element(page.getByText("Next: Not spicy, please. 1 of 5.")).toBeInTheDocument();
  expect(all("path-stroke")).toHaveLength(5);
  expect(all("path-stroke-done")).toHaveLength(0);
  expectBallAt(0);
  expect(page.getByRole("main").element().textContent).not.toMatch(/offline/i);
  const links = page.getByRole("main").getByRole("link").elements();
  expect(links.map((link) => link.getAttribute("href"))).toEqual(actions.map(({ path }) => path));
});

test("the phrases done in the Scene have their colour, and the ball waits at the next one", async () => {
  mountHome({ opened: ["not-spicy", "no-chili"] });

  await expect
    .element(page.getByText("Next: One bottle of plain water, please. 3 of 5."))
    .toBeInTheDocument();
  expect(all("path-stroke-done")).toHaveLength(2);
  expectBallAt(2);
  await expect
    .element(page.getByRole("link", { name: "Start: One bottle of plain water, please" }))
    .toBeVisible();
});

test("after the last phrase of a Scene, Home shows the next Scene in grey", async () => {
  mountHome({ opened: ["check-bill"] });

  await expect.element(scene("Iced tea and a snack")).toBeVisible();
  expect(all("path-stroke-done")).toHaveLength(0);
  expectBallAt(0);
});

test.each([
  { name: "in a row", opened: ["not-spicy", "no-chili"], from: 1, leaves: 0 },
  { name: "into the row below", opened: ["bottle-of-water"], from: 2, leaves: 1 },
])(
  "back on Home the ball rides over the stroke just done, $name",
  async ({ opened, from, leaves }) => {
    await setReducedMotion("no-preference");
    const memory = createStageMemory();
    memory.home = { scene: "first-days/first-breakfast", index: from };
    mountHome({ opened, memory });

    await expect.poll(() => ridingParts().length).toBeGreaterThan(0);
    expect(all("path-ball-leaving")).toHaveLength(leaves);
    const riding = ridingParts();
    expect(riding).toContain("path-stroke-done");
    expect(riding).toContain(leaves === 1 ? "path-ball-leaving" : "path-ball");
    await Promise.all(document.getAnimations().map(({ finished }) => finished));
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
    expectNoOverlap([...main.element().querySelectorAll("p, h2, a"), path]);
  },
);

test("on a small phone Home shows its shortcuts above the tab bar without scrolling", async () => {
  await page.viewport(360, 640);
  mountHome();
  await expect.element(page.getByText("Prices")).toBeVisible();
  expect(document.documentElement.scrollHeight).toBeLessThanOrEqual(640);
});

test.each(actions)("the $name action opens $path", async ({ name, path }) => {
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
    mountHome({ opened: [opened] });
    const start = page.getByRole("link", { name: /^Start: / });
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
  /** The phrases the Learner has opened, the last one last. */
  opened?: readonly string[];
  memory?: StageMemory;
}

function mountHome({ opened = [], memory = createStageMemory() }: HomeSetup = {}): MountedRoutes {
  const source = homeSource(frozenCatalog, opened);
  const focusReturn = createFocusReturn();
  const routes = mountRoutes({
    initialPath: "/",
    routes: [
      {
        path: "/",
        component: () => (
          <HomeScreen
            {...source}
            memory={memory}
            focusReturn={focusReturn}
            soundsMark={createSoundsMark(noStorage)}
            voice="male"
          />
        ),
      },
      ...actions.map(({ path }) => ({ path, component: () => <AppShell title={path} /> })),
    ],
  });
  mounted.push(routes);
  return routes;
}

function scene(name: string) {
  return page.getByRole("heading", { level: 2, name });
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

/** The parts of the path that move, by their slot. */
function ridingParts(): string[] {
  return document.getAnimations().flatMap(({ effect }) => {
    const target = effect instanceof KeyframeEffect ? effect.target : null;
    const slot = target?.getAttribute("data-slot") ?? "";
    return slot.startsWith("path-") ? [slot] : [];
  });
}

function setReducedMotion(value: "reduce" | "no-preference") {
  return cdp().send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value }],
  });
}
