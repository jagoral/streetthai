import { createContentCatalog } from "@streetthai/content";
import { designTokensCss } from "@streetthai/ui";
import { afterEach, beforeAll, expect, test } from "vitest";
import { page } from "vitest/browser";
import { AppShell } from "../src/components/app-shell.tsx";
import { loadHomeContent } from "../src/features/home/home-content.ts";
import { HomeScreen } from "../src/features/home/home-screen.tsx";
import globalCss from "../src/styles.css?inline";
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

const { phrases } = await loadHomeContent(createContentCatalog("internal"));

const actions = [
  { name: "Start: How much is this?", path: "/phrases/how-much" },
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
  await resetZoom();
  await page.viewport(414, 896);
});

test("Home counts the free phrases, names the next one and links to three things in order", async () => {
  mountHome();

  await expect.element(page.getByRole("heading", { level: 1, name: "StreetThai" })).toBeVisible();
  await expect.element(page.getByText("15 free phrases to learn")).toBeVisible();
  await expect.element(page.getByText("Next How much is this?")).toBeVisible();
  expect(page.getByRole("main").element().textContent).not.toMatch(/offline/i);
  const links = page.getByRole("main").getByRole("link").elements();
  expect(links.map((link) => link.getAttribute("href"))).toEqual(actions.map(({ path }) => path));
});

test("the path has one grey stroke for each phrase, and the ball waits at the start of the first", async () => {
  mountHome();

  await expect.element(page.getByText("15 free phrases to learn")).toBeVisible();
  const strokes = [...document.querySelectorAll('[data-slot="path-stroke"]')];
  expect(strokes).toHaveLength(phrases.length);
  const [first] = strokes;
  const ball = document.querySelector('[data-slot="path-ball"]');
  if (first === undefined || ball === null) throw new Error("the path has no ball");
  const { left, width, top, height } = boxOf(ball);
  expect(left + width / 2).toBeCloseTo(boxOf(first).left, 0);
  expect(top + height / 2).toBeGreaterThan(boxOf(first).top);
  expect(top + height / 2).toBeLessThan(boxOf(first).bottom);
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
    const path = document.querySelector('[data-slot="phrase-path"]');
    if (path === null) throw new Error("Home has no path");
    expectNoOverlap([...main.element().querySelectorAll("p, a"), path]);
  },
);

test.each(actions)("the $name action opens $path", async ({ name, path }) => {
  const { router } = mountHome();

  await page.getByRole("link", { name, exact: true }).click();

  await expect.element(page.getByRole("heading", { level: 1, name: path })).toBeVisible();
  expect(router.state.location.pathname).toBe(path);
});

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

function mountHome(): MountedRoutes {
  const routes = mountRoutes({
    initialPath: "/",
    routes: [
      { path: "/", component: () => <HomeScreen phrases={phrases} voice="male" /> },
      ...actions.map(({ path }) => ({ path, component: () => <AppShell title={path} /> })),
    ],
  });
  mounted.push(routes);
  return routes;
}
