import { designTokens, designTokensCss } from "@streetthai/ui";
import { afterEach, beforeAll, beforeEach, expect, test } from "vitest";
import { cdp, page } from "vitest/browser";
import { AppFrame, AppShell, LearnerShell } from "../src/components/app-shell.tsx";
import globalCss from "../src/styles.css?inline";
import { mountRoutes, type MountedRoutes } from "./router-harness.tsx";
import { loadFonts, rgb } from "./screen-checks.ts";
import { holdAnimations } from "./stepped-motion.ts";

const tabs = [
  { name: "Learn", path: "/" },
  { name: "Phrases", path: "/phrases" },
  { name: "Food", path: "/food" },
  { name: "Settings", path: "/settings" },
] as const;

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
  for (const name of ["Learn", "Phrases", "Settings"]) {
    const link = nav.getByRole("link", { name });
    await expect.element(link).not.toHaveAttribute("aria-current");
    expectUnfilledTab(link.element());
  }
});

test("tapping a tab navigates to its screen and moves the fill to that tab", async () => {
  const { router } = mountShell("/");
  const nav = page.getByRole("navigation", { name: "Main" });
  await expect
    .element(nav.getByRole("link", { name: "Learn" }))
    .toHaveAttribute("aria-current", "page");

  await nav.getByRole("link", { name: "Phrases" }).click();

  await expect.element(page.getByRole("heading", { level: 1, name: "Phrases" })).toBeVisible();
  expect(router.state.location.pathname).toBe("/phrases");
  await expect
    .element(nav.getByRole("link", { name: "Phrases" }))
    .toHaveAttribute("aria-current", "page");
  await expect
    .element(nav.getByRole("link", { name: "Learn" }))
    .not.toHaveAttribute("aria-current");
  await expectLensOver(nav.getByRole("link", { name: "Phrases" }).element());
  expectUnfilledTab(nav.getByRole("link", { name: "Learn" }).element());
});

test("a tap on a tab starts its icon at once, while the lens lifts and travels there", async () => {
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
  nav.element().addEventListener("animationstart", (event) => {
    if (event instanceof AnimationEvent) played.push(event.animationName);
  });

  await nav.getByRole("link", { name: "Settings" }).click();

  await settled;
  expect(phases).toEqual(["lifted", "resting"]);
  expect(new Set(played)).toEqual(new Set(["act-turn"]));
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
  await holdAnimations();
  const lens = lensElement();
  const started = new Promise((resolve) => {
    lens.addEventListener("animationstart", resolve, { once: true });
  });
  await nav.getByRole("link", { name: "Settings" }).click();
  await started;

  await page.viewport(1280, 800);
  await expect.poll(() => lens.getAttribute("data-tab-lens")).toBe("resting");
  await expect.poll(actingIcon, { message: "hiding the bar ends the act" }).toBeNull();
  await page.viewport(414, 896);

  await expect.element(nav).toBeVisible();
  expect(playingIcons(lens)).toEqual([]);
});

test("a tap on the open tab starts its act again, and a tab opened without a tap has none", async () => {
  await allowMotion();
  const { router } = mountShell("/");
  const nav = page.getByRole("navigation", { name: "Main" });
  await expect.element(nav).toBeVisible();
  await holdAnimations();

  await nav.getByRole("link", { name: "Learn" }).click();
  await expect.poll(actingIcon).not.toBeNull();
  const first = actingIcon();
  await nav.getByRole("link", { name: "Learn" }).click();
  await expect.poll(() => actingIcon() !== null && actingIcon() !== first).toBe(true);
  for (const animation of nav.element().getAnimations({ subtree: true })) animation.finish();
  await expect.poll(actingIcon).toBeNull();

  router.history.push("/food");
  await expectLensOver(nav.getByRole("link", { name: "Food" }).element());
  expect(playingIcons(nav.element())).toEqual([]);
});

test("tapping away and back before the first frame keeps the lens on the current tab", async () => {
  await allowMotion();
  const { router } = mountShell("/");
  const nav = page.getByRole("navigation", { name: "Main" });
  await expect.element(nav).toBeVisible();

  for (const name of ["Settings", "Learn"]) {
    const link = nav.getByRole("link", { name }).element();
    if (link instanceof HTMLElement) link.click();
  }

  await expect.poll(() => router.state.location.pathname).toBe("/");
  await expectLensOver(nav.getByRole("link", { name: "Learn" }).element());
  await expect.poll(() => lensElement().getAnimations({ subtree: true }).length).toBe(0);
  await expectLensOver(nav.getByRole("link", { name: "Learn" }).element());
});

test.each([
  { motion: "full", pressed: "0.96" },
  { motion: "reduced", pressed: "1" },
])("with $motion motion a pressed tab has scale $pressed", async ({ motion, pressed }) => {
  if (motion === "full") await allowMotion();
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
    await expect.poll(scales).toEqual(["none", "none", pressed, "none"]);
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
  expect(playingIcons(nav.element())).toEqual([]);
  expect(actingIcon()).toBeNull();
});

test("from 1024px the rail replaces the tab bar, fills the current tab and plays its icon", async () => {
  await page.viewport(1280, 800);
  await allowMotion();
  mountShell("/");
  const nav = page.getByRole("navigation", { name: "Main" });
  await expect.element(nav).toBeVisible();
  expect(nav.elements()).toHaveLength(1);
  const played: string[] = [];
  nav.element().addEventListener("animationstart", (event) => {
    if (event instanceof AnimationEvent) played.push(event.animationName);
  });

  await nav.getByRole("link", { name: "Food" }).click();

  const food = nav.getByRole("link", { name: "Food" });
  await expect.element(food).toHaveAttribute("aria-current", "page");
  const pill = rgb(designTokens.light.color.tabPill);
  await expect.poll(() => pillColor(food.element())).toBe(pill);
  await expect
    .poll(() => pillColor(nav.getByRole("link", { name: "Learn" }).element()))
    .toBe("rgba(0, 0, 0, 0)");
  await expect
    .poll(() => new Set(played))
    .toEqual(new Set(["rail-swell", "tab-bowl", "tab-steam"]));
  expect(nav.element().getBoundingClientRect().width).toBe(96);
  expect(page.getByRole("main").element().getBoundingClientRect().left).toBeGreaterThanOrEqual(96);
});

test("a rail item grows under the pointer with a light that follows it, never scrolls the rail sideways, and a press blooms", async () => {
  await page.viewport(1280, 800);
  mountShell("/");
  const nav = page.getByRole("navigation", { name: "Main" });
  const food = nav.getByRole("link", { name: "Food" });
  await expect.element(food).toBeVisible();
  await allowMotion();
  const part = (name: string) => {
    const element = food.element().querySelector(`[${name}]`);
    if (element === null) throw new Error(`The rail item has no ${name}`);
    return getComputedStyle(element);
  };
  await nav.getByRole("link", { name: "Settings" }).hover();
  await expect.poll(() => part("data-rail-light").opacity).toBe("0");

  await food.hover({ position: { x: 12, y: 20 } });

  await expect.poll(() => part("data-rail-pill").scale).toBe("1.04");
  await expect.poll(() => part("data-rail-light").opacity).toBe("1");
  expect(part("data-rail-light").backgroundImage).toContain("at 12px 20px");
  expect(part("data-rail-bloom").opacity).toBe("0");
  const { scrollWidth, clientWidth } = nav.element();
  expect(scrollWidth).toBe(clientWidth);

  const bloomed: string[] = [];
  food.element().addEventListener("transitionstart", ({ target }) => {
    if (target instanceof HTMLElement && target.matches("[data-rail-bloom]")) bloomed.push("bloom");
  });
  await food.click();
  await expect.poll(() => bloomed.length).toBeGreaterThan(0);
  await expect.poll(() => part("data-rail-bloom").opacity).toBe("0");
});

test("the rail stays on pushed screens and marks the tab that owns them", async () => {
  await page.viewport(1280, 800);
  const { router } = mountShell("/prices");
  const nav = page.getByRole("navigation", { name: "Main" });
  const current = () =>
    nav
      .getByRole("link")
      .elements()
      .filter((link) => link.getAttribute("aria-current") === "page")
      .map((link) => link.textContent);
  await expect.element(nav).toBeVisible();
  for (const [path, owner] of [
    ["/prices", "Phrases"],
    ["/answers", "Phrases"],
    ["/saved", "Phrases"],
    ["/phrases/how-much", "Phrases"],
    ["/plans?phrase=how-much", "Phrases"],
    ["/plans", "Settings"],
    ["/terms", "Settings"],
  ] as const) {
    router.history.push(path);
    await expect.poll(current).toEqual([owner]);
  }
});

test.each([
  { from: "/", to: "Settings", shift: 16 },
  { from: "/settings", to: "Phrases", shift: -16 },
])("from $from the $to screen comes in from its side", async ({ from, to, shift }) => {
  await allowMotion();
  mountShell(from);
  const link = page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: to, exact: true });
  await expect.element(link).toBeVisible();
  const screen = document.querySelector('[data-slot="tab-screen"]');
  if (screen === null) throw new Error("the shell has no tab screen");
  expect(screen.getAnimations()).toEqual([]);
  const { animate } = screen;
  const starts: unknown[] = [];
  screen.animate = (frames, options) => {
    starts.push(Array.isArray(frames) ? frames[0] : frames);
    return animate.call(screen, frames, options);
  };

  await link.click();

  await expect.element(page.getByRole("heading", { level: 1, name: to })).toBeVisible();
  expect(starts).toEqual([{ opacity: 0.4, transform: `translateX(${shift}px)` }]);
});

test("a solid ground fills the status bar, so iOS does not blur the top of a screen", async () => {
  mountShell("/settings");
  await expect.element(page.getByRole("navigation", { name: "Main" })).toBeVisible();
  const ground = document.querySelector('[data-slot="status-bar-ground"]');
  if (ground === null) throw new Error("the status bar has no ground");
  expect(ground.getBoundingClientRect().height).toBe(0);

  await cdp().send("Emulation.setSafeAreaInsetsOverride", { insets: { top: 47 } });

  await expect.poll(() => ground.getBoundingClientRect().height).toBe(47);
  expect(ground.getBoundingClientRect().width).toBe(document.documentElement.clientWidth);
  expect(getComputedStyle(ground)).toMatchObject({
    position: "fixed",
    backgroundColor: rgb(designTokens.light.color.background),
  });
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
    layout: () => (
      <AppFrame>
        <LearnerShell />
      </AppFrame>
    ),
    routes: [
      ...tabs.map(({ name, path }) => ({ path, component: () => <AppShell title={name} /> })),
      ...["/prices", "/saved", "/phrases/$id", "/plans", "/terms"].map((path) => ({
        path,
        component: () => <AppShell title={path} />,
      })),
    ],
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

function pillColor(link: Element): string | undefined {
  const pill = link.querySelector("[data-rail-pill]");
  return pill === null ? undefined : getComputedStyle(pill).backgroundColor;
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

function actingIcon(): Element | null {
  return document.querySelector('[data-tab-lens] svg[class*="animate-act"]');
}

function playingIcons(lens: Element): string[] {
  return lens
    .getAnimations({ subtree: true })
    .filter((animation) => animation instanceof CSSAnimation)
    .map((animation) => animation.animationName);
}
