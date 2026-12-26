import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { afterEach, expect, test } from "vitest";
import { page } from "vitest/browser";
import { metDaysKey } from "../src/features/old-lines/met-days.ts";
import { placesKey } from "../src/features/topics/places.ts";
import { asTitle } from "../src/lib/as-title.ts";
import { mountApp, useAppPage, type MountedApp } from "./app-harness.tsx";
import { day0 } from "./billing-harness.ts";
import { courseUpTo } from "./home-source.ts";
import { boxOf, expectNoHorizontalOverflow, expectTargets } from "./screen-checks.ts";
import { resetZoom, zoomText } from "./zoom-text.ts";

const content = createContentCatalog("user-testing", committedLibrary);

useAppPage("old-phrases", [320, 640]);

afterEach(resetZoom);

const met = courseUpTo(content, "say-that-again").slice(0, 7);
const next = courseUpTo(content, "say-that-again")[7] ?? "";

test("Home says that phrases from earlier days come first, and nothing else is new on it", async () => {
  await openHome();
  await expect.element(page.getByText("Phrases from earlier days come first")).toBeVisible();
  const line = boxOf(page.getByText("Phrases from earlier days come first").element());
  expect(line.height).toBeLessThan(30);
  await expect
    .element(page.getByRole("link", { name: "Continue: Phrases from earlier days" }))
    .toBeVisible();
  await zoomText(2);
  expectNoHorizontalOverflow(page.getByRole("main").element());
});

test("Continue leads through six of them, and then to the first new phrase", async () => {
  const app = await openHome();
  await wayOn().click();
  await expect.poll(app.address).toBe("/earlier");
  for (const [index, id] of met.slice(0, 6).entries()) {
    await expect.element(title()).toHaveTextContent(meaningOf(id));
    await expect.element(trail(index + 1, 6)).toBeInTheDocument();
    expect(isHidden(firstWord())).toBe(true);
    expect(isHidden(only('[data-slot="tone-syllables"] .sr-only'))).toBe(true);
    const before = boxOf(firstStroke());
    await hear(app);
    expect(isHidden(firstWord())).toBe(false);
    expect(boxOf(firstStroke())).toEqual(before);
    await page.getByRole("button", { name: index < 5 ? "Next phrase" : "New phrases" }).click();
  }
  await expect.poll(app.address).toBe(`/phrases/${next}`);
  await app.router.navigate({ to: "/" });
  await expect.element(page.getByRole("link", { name: /^Continue: / })).toBeVisible();
  await expect
    .element(page.getByText("Phrases from earlier days come first"))
    .not.toBeInTheDocument();
});

test("New phrases leaves them for the rest of the day, and Back goes on where the Learner was", async () => {
  const app = await openHome();
  await wayOn().click();
  await page.getByRole("button", { name: "Next phrase" }).click();
  await expect.element(title()).toHaveTextContent(meaningOf(met[1]));
  await page.getByRole("link", { name: "Back to Home" }).click();
  await wayOn().click();
  await expect.element(title()).toHaveTextContent(meaningOf(met[1]));
  await expect.element(trail(2, 6)).toBeInTheDocument();
  await page.getByRole("button", { name: "New phrases" }).click();
  await expect.poll(app.address).toBe(`/phrases/${next}`);
  await app.router.navigate({ to: "/earlier" });
  await expect.poll(app.address).toBe("/");
});

test("one that the Learner did not remember is kept, also when they say so before the sound ends", async () => {
  const app = await openHome();
  await wayOn().click();
  await page.getByRole("button", { name: "Play your line" }).click();
  await expect.poll(() => app.audio.started).toHaveLength(1);
  app.audio.setClipTime({ position: 0.4, length: 1 });
  await twoFrames();
  await page.getByRole("button", { name: "I didn't remember it" }).click();
  app.audio.finish();
  await expect.poll(() => kept(app).lines).toContainEqual([met[0], { days: 2, last: dayOf(0) }]);
  expect(kept(app).missed).toEqual([met[0]]);
});

test("two old phrases are two strokes, and one is said in the singular", async () => {
  await openHome(met.slice(0, 2));
  await wayOn().click();
  await expect.element(trail(1, 2)).toBeInTheDocument();
  await page.getByRole("button", { name: "Next phrase" }).click();
  await page.getByRole("link", { name: "Back to Home" }).click();
  await expect.element(page.getByText("A phrase from an earlier day comes first")).toBeVisible();
});

test("the page fits a small phone, and with text twice as large nothing stands outside of it", async () => {
  await openHome();
  await wayOn().click();
  await expect.element(title()).toBeVisible();
  await expect.poll(() => document.querySelector('[data-slot="tone-syllables"]')).not.toBeNull();
  expect(document.documentElement.scrollHeight).toBeLessThanOrEqual(640);
  expectTargets(page.getByRole("main").element());
  expectInside();
  await zoomText(2);
  expectInside();
});

test("somebody who learned everything today sees Home as always", async () => {
  await openHome(met, 0);
  await expect.element(page.getByRole("link", { name: /^Continue: / })).toBeVisible();
  await expect.element(page.getByText(/come first/)).not.toBeInTheDocument();
});

interface OnDevice {
  lines: [string, { days: number; last: string }][];
  missed?: string[];
}

const devices = new WeakMap<MountedApp, Map<string, string>>();

async function openHome(ids: readonly string[] = met, daysAgo = 1): Promise<MountedApp> {
  const last = dayOf(daysAgo);
  const local = new Map([
    [placesKey, JSON.stringify({ opened: ids, recent: ids.toReversed() })],
    [metDaysKey, JSON.stringify({ last, lines: ids.map((id) => [id, { days: 1, last }]) })],
  ]);
  const app = await mountApp("/", { content, local });
  devices.set(app, local);
  return app;
}

function kept(app: MountedApp): OnDevice {
  return JSON.parse(devices.get(app)?.get(metDaysKey) ?? "{}");
}

function dayOf(daysAgo: number): string {
  const day = new Date(day0.getFullYear(), day0.getMonth(), day0.getDate() - daysAgo, 12);
  const [month, date] = [day.getMonth() + 1, day.getDate()].map((n) => String(n).padStart(2, "0"));
  return `${day.getFullYear()}-${month}-${date}`;
}

async function hear({ audio }: MountedApp) {
  const before = audio.started.length;
  await page.getByRole("button", { name: "Play your line" }).click();
  await expect.poll(() => audio.started.length).toBe(before + 1);
  audio.setClipTime({ position: 0.4, length: 1 });
  await twoFrames();
  audio.finish();
}

function twoFrames() {
  return new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(resolve));
  });
}

/** The word under Next is wider than its button, as on the page of a phrase, but it stays on the screen. */
function expectInside() {
  expectNoHorizontalOverflow(only("main > header"));
  expectNoHorizontalOverflow(only('[data-slot="card-head"]'));
  for (const caption of document.querySelectorAll('[data-slot="key-caption"]')) {
    expect(boxOf(caption).right).toBeLessThanOrEqual(window.innerWidth);
  }
}

function wayOn() {
  return page.getByRole("link", { name: "Continue: Phrases from earlier days" });
}

function title() {
  return page.getByRole("heading", { level: 1 });
}

function trail(at: number, of: number) {
  return page.getByRole("img", { name: `Phrases from earlier days, ${at} of ${of}` });
}

function meaningOf(id: string | undefined): string {
  return asTitle(content.phrases.find((phrase) => phrase.id === id)?.meaning ?? "");
}

function firstWord(): Element {
  return only('[data-slot="tone-syllable-text"]');
}

function firstStroke(): Element {
  return only('[data-slot="tone-stroke"]');
}

function only(selector: string): Element {
  const element = document.querySelector(selector);
  if (element === null) throw new Error(`no ${selector}`);
  return element;
}

function isHidden(element: Element): boolean {
  return getComputedStyle(element).visibility === "hidden";
}
