import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { metDaysKey } from "../src/features/old-lines/met-days.ts";
import { placesKey } from "../src/features/topics/places.ts";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { courseUpTo } from "./home-source.ts";
import { expectNoHorizontalOverflow } from "./screen-checks.ts";

const content = createContentCatalog("user-testing", committedLibrary);

useAppPage("old-phrases-stage", [1280, 720]);

const firstTwo = courseUpTo(content, "whats-your-name").slice(0, 2);

test("on a laptop they stand on Home itself, and after the last one Home stands at the first new phrase", async () => {
  const app = await openHome();
  await expect.element(trail(1)).toBeInTheDocument();
  expect(isHidden()).toBe(true);
  expect(spoken()).not.toMatch(/[\u0E00-\u0E7F]| tone/);
  await expect
    .element(page.getByRole("button", { name: "I didn't remember it" }))
    .not.toBeInTheDocument();
  const main = page.getByRole("main").element();
  expect(main.scrollHeight).toBeLessThanOrEqual(main.clientHeight);
  expectNoHorizontalOverflow(main);

  await userEvent.keyboard(" ");
  await expect.poll(() => app.audio.started).toHaveLength(1);
  await expect.poll(isHidden).toBe(false);
  expect(spoken()).toMatch(/[\u0E00-\u0E7F].*low tone/s);
  await expect.element(page.getByRole("button", { name: "I didn't remember it" })).toBeVisible();

  await userEvent.keyboard("{ArrowRight}");
  await expect.element(trail(2)).toBeInTheDocument();
  expect(isHidden()).toBe(true);
  await page.getByRole("button", { name: "New phrases" }).click();
  await expect.element(page.getByRole("button", { name: "Next phrase" })).toBeVisible();
  await expect.element(trail(2)).not.toBeInTheDocument();
  await expect.element(page.getByText("2 of 5 phrases done")).toBeVisible();
  expect(app.address()).toBe("/");
  expect(document.activeElement?.tagName).toBe("H1");
});

test("New phrases leaves them at once, and their own address leads to Home on a laptop", async () => {
  const app = await openHome();
  await page.getByRole("button", { name: "New phrases" }).click();
  await expect.element(page.getByText("2 of 5 phrases done")).toBeVisible();
  await app.router.navigate({ to: "/earlier" });
  await expect.poll(app.address).toBe("/");
  await expect.element(page.getByText("2 of 5 phrases done")).toBeVisible();
});

test("after the last new phrase the others stand there, and then Home stands at the next Scene", async () => {
  const learned = courseUpTo(content, "say-that-again").slice(0, 9);
  const app = await openHome(learned);
  await page.getByRole("button", { name: "New phrases" }).click();
  const old = page.getByRole("button", { name: "Phrases from earlier days" });
  await expect.element(old).toBeVisible();
  await expect.element(page.getByRole("button", { name: "New phrases" })).toBeVisible();
  expectNoHorizontalOverflow(page.getByRole("main").element());
  await userEvent.keyboard("{ArrowRight}");
  await expect.element(trail(1)).toBeInTheDocument();
  expect(isHidden()).toBe(true);
  await page.getByRole("button", { name: "Next phrase" }).click();
  await expect.element(trail(2)).toBeInTheDocument();
  await page.getByRole("button", { name: "New phrases" }).click();
  await expect
    .element(page.getByRole("heading", { level: 2, name: "How much is this?" }))
    .toBeVisible();
  await expect.element(page.getByRole("button", { name: "Next phrase" })).toBeVisible();
  expect(app.address()).toBe("/");
});

function openHome(met: readonly string[] = firstTwo) {
  const last = "2026-01-24";
  const local = new Map([
    [placesKey, JSON.stringify({ opened: met, recent: met.toReversed() })],
    [metDaysKey, JSON.stringify({ last, lines: met.map((id) => [id, { days: 1, last }]) })],
  ]);
  return mountApp("/", { content, local });
}

/** What a screen reader can read of the large line. */
function spoken(): string {
  return document.querySelector<HTMLElement>('[data-slot="stage-words"]')?.innerText ?? "";
}

function trail(at: number) {
  return page.getByRole("img", { name: `Phrases from earlier days, ${at} of 2` });
}

function isHidden(): boolean {
  const word = document.querySelector('[data-slot="tone-syllable-text"]');
  return word !== null && getComputedStyle(word).visibility === "hidden";
}
