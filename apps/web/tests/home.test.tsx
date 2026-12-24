import { designTokensCss } from "@streetthai/ui";
import { afterEach, beforeAll, expect, test } from "vitest";
import { page } from "vitest/browser";
import { AppShell } from "../src/components/app-shell.tsx";
import { HomeScreen } from "../src/features/home/home-screen.tsx";
import globalCss from "../src/styles.css?inline";
import { mountRoutes, type MountedRoutes } from "./router-harness.tsx";
import { loadFonts } from "./screen-checks.ts";

const actions = [
  { name: "Phrases", path: "/phrases" },
  { name: "Order street food", path: "/food" },
  { name: "Practise prices", path: "/prices" },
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
  await page.viewport(414, 896);
});

test("Home shows a static greeting, no offline promise and three actions in order", async () => {
  mountHome();

  await expect.element(page.getByRole("heading", { level: 1, name: "StreetThai" })).toBeVisible();
  await expect.element(page.getByText("Hello", { exact: true })).toBeVisible();
  expect(page.getByRole("main").element().textContent).not.toMatch(/offline/i);
  const links = page.getByRole("main").getByRole("link").elements();
  expect(links.map((link) => [link.textContent, link.getAttribute("href")])).toEqual(
    actions.map(({ name, path }) => [name, path]),
  );
});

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
      { path: "/", component: HomeScreen },
      ...actions.map(({ path }) => ({ path, component: () => <AppShell title={path} /> })),
    ],
  });
  mounted.push(routes);
  return routes;
}
