import { designTokens, designTokensCss } from "@streetthai/ui";
import { afterEach, beforeAll, expect, test } from "vitest";
import { cdp, page } from "vitest/browser";
import { AppShell, LearnerShell } from "../src/components/app-shell.tsx";
import globalCss from "../src/styles.css?inline";
import { mountRoutes, type MountedRoutes } from "./router-harness.tsx";

const tabs = [
  { name: "Home", path: "/" },
  { name: "Phrases", path: "/phrases" },
  { name: "Food", path: "/food" },
  { name: "Settings", path: "/settings" },
] as const;

const mounted: MountedRoutes[] = [];

beforeAll(() => {
  const style = document.createElement("style");
  style.textContent = `${designTokensCss}${globalCss}`;
  document.head.append(style);
});

afterEach(async () => {
  for (const routes of mounted.splice(0)) {
    routes.unmount();
  }
  await cdp().send("Emulation.setSafeAreaInsetsOverride", { insets: {} });
});

test("the tab bar links Home, Phrases, Food and Settings and fills the current tab", async () => {
  mountShell("/food");

  const nav = page.getByRole("navigation", { name: "Main" });
  await expect.element(nav).toBeVisible();
  const links = nav.getByRole("link").elements();
  expect(links.map((link) => [link.textContent, link.getAttribute("href")])).toEqual(
    tabs.map(({ name, path }) => [name, path]),
  );

  const food = nav.getByRole("link", { name: "Food" });
  await expect.element(food).toHaveAttribute("aria-current", "page");
  await expectFilledTab(food.element());
  for (const name of ["Home", "Phrases", "Settings"]) {
    const link = nav.getByRole("link", { name });
    await expect.element(link).not.toHaveAttribute("aria-current");
    await expectUnfilledTab(link.element());
  }
});

test("tapping a tab navigates to its screen and moves the fill to that tab", async () => {
  const { router } = mountShell("/");
  const nav = page.getByRole("navigation", { name: "Main" });
  await expect
    .element(nav.getByRole("link", { name: "Home" }))
    .toHaveAttribute("aria-current", "page");

  await nav.getByRole("link", { name: "Phrases" }).click();

  await expect.element(page.getByRole("heading", { level: 1, name: "Phrases" })).toBeVisible();
  expect(router.state.location.pathname).toBe("/phrases");
  await expect
    .element(nav.getByRole("link", { name: "Phrases" }))
    .toHaveAttribute("aria-current", "page");
  await expect.element(nav.getByRole("link", { name: "Home" })).not.toHaveAttribute("aria-current");
  await expectFilledTab(nav.getByRole("link", { name: "Phrases" }).element());
  await expectUnfilledTab(nav.getByRole("link", { name: "Home" }).element());
});

test("at 360px the tab bar floats inside the safe areas without overflow", async () => {
  await page.viewport(360, 740);
  await cdp().send("Emulation.setSafeAreaInsetsOverride", {
    insets: { top: 47, left: 20, right: 24, bottom: 34 },
  });
  mountShell("/settings");

  const nav = page.getByRole("navigation", { name: "Main" });
  await expect.element(nav).toBeVisible();
  const bar = nav.element().getBoundingClientRect();
  const main = page.getByRole("main").element();

  expect(bar.left).toBe(20);
  expect(window.innerWidth - bar.right).toBe(24);
  expect(window.innerHeight - bar.bottom).toBe(34 - 6);
  expect(bar.height).toBe(60);
  expect(Number.parseFloat(getComputedStyle(main).paddingBottom)).toBeGreaterThanOrEqual(
    window.innerHeight - bar.top,
  );
  expect(document.documentElement.scrollWidth).toBe(360);
  for (const link of nav.getByRole("link").elements()) {
    expect(link.scrollWidth, `${link.textContent} fits its tab`).toBeLessThanOrEqual(
      link.clientWidth,
    );
  }
});

function mountShell(initialPath: string): MountedRoutes {
  const routes = mountRoutes({
    initialPath,
    layout: LearnerShell,
    routes: tabs.map(({ name, path }) => ({
      path,
      component: () => <AppShell title={name} />,
    })),
  });
  mounted.push(routes);
  return routes;
}

async function expectFilledTab(link: Element): Promise<void> {
  const style = await settledStyle(link);
  expect(style.backgroundColor).toBe(rgb(designTokens.light.color.tabPill));
  expect(style.color).toBe(rgb(designTokens.light.color.foreground));
  expect(style.fontWeight).toBe(designTokens.light.fontWeight.semibold);
  expect(style.borderTopWidth).toBe("0px");
  expect(style.outlineStyle).toBe("none");
}

async function expectUnfilledTab(link: Element): Promise<void> {
  const style = await settledStyle(link);
  expect(style.backgroundColor).toBe("rgba(0, 0, 0, 0)");
  expect(style.color).toBe(rgb(designTokens.light.color.tabInactive));
  expect(style.fontWeight).toBe(designTokens.light.fontWeight.medium);
}

async function settledStyle(element: Element): Promise<CSSStyleDeclaration> {
  await Promise.all(element.getAnimations().map((animation) => animation.finished));
  return getComputedStyle(element);
}

function rgb(hex: string): string {
  const [red, green, blue] = [1, 3, 5].map((start) =>
    Number.parseInt(hex.slice(start, start + 2), 16),
  );
  return `rgb(${red}, ${green}, ${blue})`;
}
