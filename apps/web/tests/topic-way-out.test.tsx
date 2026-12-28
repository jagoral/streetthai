import { afterEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { placesKey } from "../src/features/topics/places.ts";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { frozenCatalog } from "./frozen-pack.ts";
import { boxOf, expectNoHorizontalOverflow, framesPassed } from "./screen-checks.ts";
import { resetZoom, zoomText } from "./zoom-text.ts";

const free = frozenCatalog.phrases.filter(({ access }) => access === "free").map(({ id }) => id);
const back = page.getByRole("link", { name: "Back to Phrases" });

useAppPage("topic-way-out-test", [390, 844]);

afterEach(resetZoom);

test.each([
  [390, 844, 1],
  [360, 640, 1],
  [320, 568, 1],
  [320, 640, 2],
])("at %i x %i and zoom %i the way back is in sight after Done", async (width, height, zoom) => {
  await page.viewport(width, height);
  const app = await finishTopic();
  if (zoom > 1) await zoomText(zoom);
  const place = window.scrollY;
  expect(place).toBeGreaterThan(200);
  const arrow = back.element();
  const { left, top, width: wide, height: high } = boxOf(arrow);
  expect(top).toBeGreaterThanOrEqual(0);
  const hit = document.elementFromPoint(left + wide / 2, top + high / 2);
  expect(arrow.contains(hit)).toBe(true);
  expectNoHorizontalOverflow(topBar());
  await back.click();
  await expect.poll(() => app.address()).toBe("/phrases");
});

test.each([
  [390, 844],
  [360, 640],
  [320, 568],
])("at %i x %i the finished message leads to Home, clear of the button", async (width, height) => {
  await page.viewport(width, height);
  const app = await finishTopic();
  const home = page.getByRole("link", { name: "Go to Learn" });
  const foot = document.querySelector('[data-slot="screen-footer"] a');
  if (foot === null) throw new Error("the Topic has no button");
  await expect.poll(() => boxOf(foot).top - boxOf(home.element()).bottom).toBeGreaterThanOrEqual(0);
  expect(boxOf(home.element()).height).toBeGreaterThanOrEqual(44);
  await home.click();
  await expect.poll(() => app.address()).toBe("/");
});

test("a row that the keyboard reaches from below stands clear of the bar", async () => {
  await finishTopic();
  const rows = [...document.querySelectorAll<HTMLElement>('[data-slot="phrase-row"] button')];
  const above = rows.findLast((row) => boxOf(row).bottom < 0);
  if (above === undefined) throw new Error("no row above the page");
  above.focus();
  await framesPassed();
  expect(boxOf(above).top).toBeGreaterThanOrEqual(boxOf(topBar()).bottom);
});

test("Escape leads back to Phrases from anywhere in the Topic", async () => {
  const app = await finishTopic();
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => app.address()).toBe("/phrases");
});

function topBar(): Element {
  const bar = document.querySelector('[data-slot="topic"] > header');
  if (bar === null) throw new Error("the Topic has no bar");
  return bar;
}

/** Opens the last free phrase as the only new one, and taps Done, which leads to the end of its Topic. */
async function finishTopic() {
  const opened = free.slice(0, -1);
  const app = await mountApp(`/phrases/${free.at(-1)}`, {
    content: frozenCatalog,
    local: new Map([[placesKey, JSON.stringify({ opened, recent: opened })]]),
  });
  await page.getByRole("link", { name: /^Done/ }).click();
  await expect.element(page.getByText(/^You can repeat them/)).toBeVisible();
  await expect.poll(() => window.scrollY).toBeGreaterThan(200);
  await framesPassed();
  return app;
}
