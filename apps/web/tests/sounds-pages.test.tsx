import { expect, onTestFinished, test } from "vitest";
import { cdp, page, userEvent } from "vitest/browser";
import { politeWordKey } from "../src/db/learner-voice-store.ts";
import { soundsMarkKey } from "../src/features/sounds/sounds-mark.ts";
import { mountApp, useAppPage, type MountedApp } from "./app-harness.tsx";
import { buildUpCatalog } from "./build-up-library.ts";

const content = buildUpCatalog;
const title = "How to read the sounds";
const way = page.getByRole("link", { name: /How to read the sounds/ });
const hide = page.getByRole("button", { name: `Hide “${title}”` });
const start = page.getByRole("link", { name: /^Start: / });

useAppPage("sounds-pages-test", [390, 844]);

test("the row on Home opens the intro, the cross on it closes it, and the row takes the focus back", async () => {
  const local = new Map<string, string>();
  const app = await mountApp("/", { content, local });
  expect((await seen(way)).textContent).toContain("1 min");
  click(way.element());
  await opened("Tone changes meaning");
  expect(app.address()).toBe("/sounds");
  click(await seen(page.getByRole("button", { name: "Close" })));
  await expect.element(way).toHaveFocus();
  expect(local.has(soundsMarkKey), "it was not finished").toBe(false);
});

test("Close pressed twice goes back once", async () => {
  const app = await mountApp("/", { content });
  await app.router.navigate({ to: "/settings/help" });
  await app.router.navigate({ to: "/sounds" });
  const close = await seen(page.getByRole("button", { name: "Close" }));
  click(close);
  click(close);
  await seen(page.getByRole("heading", { name: "Help and legal" }));
  expect(app.address()).toBe("/settings/help");
});

test("on a phone held sideways the row stands beside Start, and both over the tab bar", async () => {
  await page.viewport(800, 360);
  await mountApp("/", { content });
  const row = await seen(way);
  const act = (await seen(start)).getBoundingClientRect();
  const bar = page.getByRole("navigation", { name: "Main" }).element().getBoundingClientRect();
  expect(row.getBoundingClientRect().right).toBeLessThan(act.left);
  expect(act.bottom).toBeLessThan(bar.top);
});

test("the cross of the row takes it away for good, and the focus goes to Start", async () => {
  const local = new Map<string, string>();
  await mountApp("/", { content, local });
  click(await seen(hide));
  await expect.element(start).toHaveFocus();
  expect(way.elements()).toEqual([]);
  await expect.element(page.getByText("You can find it in Help.")).toBeInTheDocument();
  expect(local.has(soundsMarkKey)).toBe(true);
});

test.each([
  ["no-preference", 200],
  ["reduce", undefined],
] as const)(
  "when the row goes, with motion %s the path glides to its new middle for %s ms",
  async (value, duration) => {
    onTestFinished(() => setMotion("reduce"));
    await setMotion(value);
    await mountApp("/", { content });
    click(await seen(hide));
    await expect.element(start).toHaveFocus();
    const path = document.querySelector('[data-slot="scene-path"]')?.parentElement;
    const [glide] = path?.getAnimations() ?? [];
    expect(glide?.effect?.getTiming().duration).toBe(duration);
  },
);

test("on a small phone the strokes grow into the room of the row without a jump", async () => {
  onTestFinished(() => setMotion("reduce"));
  await setMotion("no-preference");
  await page.viewport(360, 568);
  await mountApp("/", { content });
  const cross = await seen(hide);
  const before = strokeBox();
  click(cross);
  await expect.element(start).toHaveFocus();
  const path = document.querySelector('[data-slot="scene-path"]')?.parentElement;
  const [glide] = path?.getAnimations() ?? [];
  if (glide === undefined || before === undefined) throw new Error("no glide");
  glide.pause();
  glide.currentTime = 0;
  expect(strokeBox()?.height).toBeCloseTo(before.height, 0);
  expect(strokeBox()?.top).toBeCloseTo(before.top, 0);
  glide.finish();
  expect(strokeBox()?.height).toBeGreaterThan(before.height + 10);
});

test("on the smallest phone the row leaves Start in sight above the tab bar", async () => {
  await page.viewport(320, 568);
  await mountApp("/", { content });
  await seen(way);
  const bar = 12 + 60;
  expect((await seen(start)).getBoundingClientRect().bottom).toBeLessThanOrEqual(568 - bar - 16);
});

test("Done takes the row away, and Home gives the focus to Start", async () => {
  const local = new Map<string, string>();
  const app = await mountApp("/", { content, local });
  click(await seen(way));
  await opened("Tone changes meaning");
  await app.router.navigate({ to: "/sounds", hash: "4", replace: true });
  await opened("Four new vowel letters");
  await seen(page.getByRole("button", { name: "Done" }));
  await expect.poll(() => document.querySelector('[data-may-end="true"]')).not.toBeNull();
  press("Done");
  await expect.poll(app.address).toBe("/");
  await expect.element(start).toHaveFocus();
  expect([way.elements(), local.has(soundsMarkKey)]).toEqual([[], true]);
});

test("a device that has the mark shows no row", async () => {
  await mountApp("/", { content, local: new Map([[soundsMarkKey, "done"]]) });
  await seen(start);
  expect(way.elements()).toEqual([]);
});

test("today's library shows no way in, and the address leads to Home", async () => {
  const app = await mountApp("/sounds");
  await seen(start);
  expect(app.address()).toBe("/");
  expect(way.elements()).toEqual([]);
  await app.router.navigate({ to: "/settings/help" });
  await seen(page.getByRole("heading", { name: "Help and legal" }));
  expect(way.elements()).toEqual([]);
});

test("Help has it as the first row", async () => {
  await opensFrom("/settings/help", "Help and legal");
  expect(way.element().closest("main")?.querySelector("a[href]:not([aria-label])")).toBe(
    way.element(),
  );
});

test("the sheet More has it after Word meanings, and its button takes the focus back", async () => {
  await mountApp("/phrases/how-much", { content });
  const more = page.getByRole("button", { name: "More", exact: true });
  click(await seen(more));
  const row = await seen(way);
  const words = page.getByRole("button", { name: "Hear each word" }).element();
  expect(words.compareDocumentPosition(row) & Node.DOCUMENT_POSITION_FOLLOWING).not.toBe(0);
  click(row);
  await opened("Tone changes meaning");
  click(await seen(page.getByRole("button", { name: "Close" })));
  await expect.element(more).toHaveFocus();
});

test.for(["/", "/phrases/how-much", "/settings/help"])(
  "on a desktop %s leads to it, and Esc leads back",
  async (address) => {
    await page.viewport(1440, 900);
    const app = await mountApp(address, { content });
    click(await seen(way));
    await opened("Tone changes meaning");
    expect(document.querySelector('nav[aria-label="Main"]')).toBeNull();
    await userEvent.keyboard("{Escape}");
    await expect.poll(app.address).toBe(address);
    await expect.element(way).toHaveFocus();
  },
);

test("on a narrow desktop the Tip opens with the link in it", async () => {
  await page.viewport(1100, 800);
  await mountApp("/phrases/how-much", { content });
  const tip = page.getByRole("button", { name: "Tip" });
  click(await seen(tip));
  click(await seen(way));
  await opened("Tone changes meaning");
  await userEvent.keyboard("{Escape}");
  await expect.element(tip).toHaveFocus();
});

test.for([
  [390, 844],
  [1280, 800],
] as const)(
  "at %i by %i px the landing page leads to it once a polite word is chosen, and back",
  async ([width, height]) => {
    await page.viewport(width, height);
    const local = new Map([[politeWordKey, "krap*"]]);
    const app = await mountApp("/", { content, local, isNew: true });
    await seen(page.getByRole("button", { name: "Start" }));
    click(await seen(way));
    await opened("Tone changes meaning");
    click(await seen(page.getByRole("button", { name: "Close" })));
    await expect.poll(app.address).toBe("/");
    await expect.element(page.getByRole("button", { name: "Start" })).toBeVisible();
    await expect.element(way).toHaveFocus();
  },
);

test("the address keeps the screen, and a wrong one leads to the nearest", async () => {
  const app = await mountApp("/sounds#3", { content });
  await opened("Similar consonants");
  press("Next, without playing");
  await expect.poll(app.address).toBe("/sounds#4");
  await app.router.navigate({ to: "/sounds", hash: "9" });
  await opened("Four new vowel letters");
});

async function opensFrom(address: string, heading: string): Promise<MountedApp> {
  const app = await mountApp(address, { content });
  await seen(page.getByRole("heading", { name: heading }));
  click(await seen(way));
  await opened("Tone changes meaning");
  click(await seen(page.getByRole("button", { name: "Close" })));
  await expect.element(way).toHaveFocus();
  return app;
}

async function opened(name: string): Promise<void> {
  await expect.element(page.getByRole("heading", { level: 1, name })).toBeVisible();
  await expect.poll(() => document.querySelector("[data-settled=false]")).toBeNull();
}

interface Found {
  element(): Element;
  query(): Element | null;
}

async function seen(locator: Found): Promise<Element> {
  await expect.poll(() => locator.query()).not.toBeNull();
  return locator.element();
}

function press(name: string): void {
  const button = [...document.querySelectorAll("button")].find((one) => one.ariaLabel === name);
  button?.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  button?.click();
}

function click(element: Element): void {
  if (element instanceof HTMLElement) element.click();
}

async function setMotion(value: "reduce" | "no-preference"): Promise<void> {
  await cdp().send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value }],
  });
}

function strokeBox(): DOMRect | undefined {
  return document.querySelector('[data-slot="path-stroke"]')?.getBoundingClientRect();
}
