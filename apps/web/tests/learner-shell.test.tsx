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
  localStorage.removeItem("rail");
  delete document.documentElement.dataset["rail"];
  await page.viewport(414, 896);
  await cdp().send("Emulation.setSafeAreaInsetsOverride", { insets: {} });
  await cdp().send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value: "reduce" }],
  });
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
  await expectLensOver(food.element());
  for (const name of ["Home", "Phrases", "Settings"]) {
    const link = nav.getByRole("link", { name });
    await expect.element(link).not.toHaveAttribute("aria-current");
    expectUnfilledTab(link.element());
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
  await expectLensOver(nav.getByRole("link", { name: "Phrases" }).element());
  expectUnfilledTab(nav.getByRole("link", { name: "Home" }).element());
});

test("the lens lifts while it travels, then settles and plays the icon it lands on", async () => {
  await allowMotion();
  mountShell("/");
  const nav = page.getByRole("navigation", { name: "Main" });
  await expect.element(nav).toBeVisible();
  const lens = lensElement();
  expect(lens.getAttribute("data-tab-lens")).toBe("resting");
  expect(playingIcons(lens)).toEqual([]);
  const phases: (string | null)[] = [];
  const played: string[] = [];
  const settled = new Promise<void>((resolve) => {
    new MutationObserver(() => {
      phases.push(lens.getAttribute("data-tab-lens"));
      if (phases.at(-1) === "resting") resolve();
    }).observe(lens, { attributeFilter: ["data-tab-lens"] });
  });
  lens.addEventListener("animationstart", (event) => {
    if (event instanceof AnimationEvent) played.push(event.animationName);
  });

  await nav.getByRole("link", { name: "Settings" }).click();

  await settled;
  expect(phases).toEqual(["lifted", "landed", "resting"]);
  expect(played).toEqual(["tab-gear"]);
  await expectLensOver(nav.getByRole("link", { name: "Settings" }).element());

  await page.viewport(1280, 800);
  await expect.element(nav).toBeVisible();
  expect(playingIcons(nav.element())).toEqual([]);
});

test("hiding a nav mid-animation never replays its icon when it shows again", async () => {
  await allowMotion();
  mountShell("/");
  const nav = page.getByRole("navigation", { name: "Main" });
  await expect.element(nav).toBeVisible();
  const lens = lensElement();
  const started = new Promise((resolve) => {
    lens.addEventListener("animationstart", resolve, { once: true });
  });
  await nav.getByRole("link", { name: "Settings" }).click();
  await started;

  await page.viewport(1280, 800);
  await expect.poll(() => lens.getAttribute("data-tab-lens")).toBe("resting");
  await page.viewport(414, 896);

  await expect.element(nav).toBeVisible();
  expect(playingIcons(lens)).toEqual([]);
});

test("tapping away and back before the first frame keeps the lens on the current tab", async () => {
  await allowMotion();
  const { router } = mountShell("/");
  const nav = page.getByRole("navigation", { name: "Main" });
  await expect.element(nav).toBeVisible();

  for (const name of ["Settings", "Home"]) {
    const link = nav.getByRole("link", { name }).element();
    if (link instanceof HTMLElement) link.click();
  }

  await expect.poll(() => router.state.location.pathname).toBe("/");
  await expectLensOver(nav.getByRole("link", { name: "Home" }).element());
  await expect.poll(() => lensElement().getAnimations({ subtree: true }).length).toBe(0);
  await expectLensOver(nav.getByRole("link", { name: "Home" }).element());
});

test("pressing a tab shrinks that tab only", async () => {
  mountShell("/");
  const nav = page.getByRole("navigation", { name: "Main" });
  const food = nav.getByRole("link", { name: "Food" });
  await expect.element(food).toBeVisible();
  const scales = () =>
    nav
      .getByRole("link")
      .elements()
      .map((link) => getComputedStyle(link.firstElementChild ?? link).scale);

  const frame = window.frameElement?.getBoundingClientRect();
  const zoom = (frame?.width ?? innerWidth) / innerWidth;
  const box = food.element().getBoundingClientRect();
  const point = {
    x: (frame?.left ?? 0) + (box.left + box.width / 2) * zoom,
    y: (frame?.top ?? 0) + (box.top + box.height / 2) * zoom,
  };
  await cdp().send("Input.dispatchMouseEvent", {
    type: "mousePressed",
    button: "left",
    clickCount: 1,
    ...point,
  });
  try {
    await expect.poll(scales).toEqual(["none", "none", "0.96", "none"]);
  } finally {
    await cdp().send("Input.dispatchMouseEvent", {
      type: "mouseReleased",
      button: "left",
      clickCount: 1,
      x: 0,
      y: 0,
    });
  }
});

test("rapid taps back and forth land the lens on the last tab", async () => {
  await allowMotion();
  mountShell("/");
  const nav = page.getByRole("navigation", { name: "Main" });

  for (const name of ["Settings", "Phrases", "Settings", "Phrases"]) {
    await nav.getByRole("link", { name }).click();
  }

  await expect
    .element(nav.getByRole("link", { name: "Phrases" }))
    .toHaveAttribute("aria-current", "page");
  await expectLensOver(nav.getByRole("link", { name: "Phrases" }).element());
});

test("reduced motion moves the lens without playing any icon", async () => {
  mountShell("/");
  const nav = page.getByRole("navigation", { name: "Main" });

  await nav.getByRole("link", { name: "Food" }).click();

  await expectLensOver(nav.getByRole("link", { name: "Food" }).element());
  expect(lensElement().getAttribute("data-tab-lens")).toBe("resting");
  expect(playingIcons(lensElement())).toEqual([]);
});

test("from 64rem the rail replaces the tab bar and fills the current tab", async () => {
  await page.viewport(1280, 800);
  await allowMotion();
  mountShell("/");
  const nav = page.getByRole("navigation", { name: "Main" });
  await expect.element(nav).toBeVisible();
  expect(nav.elements()).toHaveLength(1);

  await nav.getByRole("link", { name: "Food" }).click();

  const food = nav.getByRole("link", { name: "Food" });
  await expect.element(food).toHaveAttribute("aria-current", "page");
  await expect.poll(() => pillOpacity(food.element())).toBe("1");
  await expect.poll(() => pillOpacity(nav.getByRole("link", { name: "Home" }).element())).toBe("0");
  expect(nav.element().getBoundingClientRect().width).toBe(240);
  const main = page.getByRole("main").element().getBoundingClientRect();
  expect(main.width).toBe(640);
  expect(main.left + main.width / 2).toBe(240 + (1280 - 240) / 2);
});

test("the rail collapses to icons, names them in tooltips and is remembered", async () => {
  await page.viewport(1280, 800);
  const first = mountShell("/");
  const nav = page.getByRole("navigation", { name: "Main" });
  await nav.getByRole("button", { name: "Sidebar" }).click();

  const expand = nav.getByRole("button", { name: "Sidebar" });
  await expect.element(expand).toHaveAttribute("aria-expanded", "false");
  await expect.element(nav.getByRole("link", { name: "StreetThai" })).not.toBeInTheDocument();
  const phrases = nav.getByRole("link", { name: "Phrases" });
  expect(phrases.element().getBoundingClientRect().width).toBe(44);
  await expect
    .poll(() => {
      const main = page.getByRole("main").element().getBoundingClientRect();
      return main.left + main.width / 2;
    })
    .toBe(72 + (1280 - 72) / 2);
  await phrases.hover();
  await expect.element(page.getByText("Phrases").last()).toBeVisible();
  await expect
    .poll(() => document.querySelector("[data-slot=tooltip-content]")?.textContent)
    .toBe("Phrases");

  first.unmount();
  mounted.splice(0);
  mountShell("/");
  await expect
    .element(nav.getByRole("button", { name: "Sidebar" }))
    .toHaveAttribute("aria-expanded", "false");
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

async function expectLensOver(link: Element): Promise<void> {
  const lens = lensElement();
  await expect.poll(() => lens.getAttribute("data-tab-lens")).not.toBe("lifted");
  const { left, width } = link.getBoundingClientRect();
  await expect.poll(() => Math.abs(lens.getBoundingClientRect().left - left)).toBeLessThan(0.5);
  expect(lens.getBoundingClientRect().width).toBeCloseTo(width, 0);

  const pill = lens.querySelector("[data-tab-pill]");
  const label = [...lens.querySelectorAll("span")].find(
    (span) => span.childElementCount === 0 && span.textContent === link.textContent,
  );
  if (!pill || !label) {
    throw new Error(`The lens shows no pill or label for ${link.textContent}`);
  }
  expect(getComputedStyle(pill).backgroundColor).toBe(rgb(designTokens.light.color.tabPill));
  await expect.poll(() => getComputedStyle(pill).opacity).toBe("1");
  expect(getComputedStyle(label).color).toBe(rgb(designTokens.light.color.foreground));
  expect(getComputedStyle(label).fontWeight).toBe(designTokens.light.fontWeight.semibold);
  const labelBox = label.getBoundingClientRect();
  expect(labelBox.left).toBeGreaterThanOrEqual(left);
  expect(labelBox.right).toBeLessThanOrEqual(left + width);
}

function expectUnfilledTab(link: Element): void {
  const style = getComputedStyle(link);
  expect(style.backgroundColor).toBe("rgba(0, 0, 0, 0)");
  expect(style.color).toBe(rgb(designTokens.light.color.tabInactive));
  expect(style.fontWeight).toBe(designTokens.light.fontWeight.medium);
}

function pillOpacity(link: Element): string | undefined {
  const pill = link.querySelector("[data-rail-pill]");
  return pill === null ? undefined : getComputedStyle(pill).opacity;
}

async function allowMotion(): Promise<void> {
  await cdp().send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value: "no-preference" }],
  });
}

function lensElement(): Element {
  const lens = document.querySelector("[data-tab-lens]");
  if (!lens) {
    throw new Error("The tab bar shows no lens");
  }
  return lens;
}

function playingIcons(lens: Element): string[] {
  return lens
    .getAnimations({ subtree: true })
    .filter((animation) => animation instanceof CSSAnimation)
    .map((animation) => animation.animationName);
}

function rgb(hex: string): string {
  const [red, green, blue] = [1, 3, 5].map((start) =>
    Number.parseInt(hex.slice(start, start + 2), 16),
  );
  return `rgb(${red}, ${green}, ${blue})`;
}
