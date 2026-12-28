import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { metDaysKey } from "../src/features/old-lines/met-days.ts";
import { placesKey } from "../src/features/topics/places.ts";
import { asTitle } from "../src/lib/as-title.ts";
import { mountApp, useAppPage } from "./app-harness.tsx";
import {
  course,
  longDayCatalog,
  oldPhrasesCatalog,
  secondPartOfALongDay,
  warningCatalog,
} from "./old-phrases-library.ts";
import { boxOf, expectNoHorizontalOverflow } from "./screen-checks.ts";

useAppPage("old-phrases-stage", [1280, 720]);

const firstTwo = course.slice(0, 2);

test("on a laptop they stand on Home itself, and after the last one Home stands at the first new phrase", async () => {
  const app = await openHome();
  await expect.element(trail(1)).toBeInTheDocument();
  expect(isHidden()).toBe(true);
  expect(spoken()).not.toMatch(/[\u0E00-\u0E7F]| tone/);
  await expect
    .element(page.getByRole("button", { name: "I forgot it. Show it again tomorrow" }))
    .not.toBeInTheDocument();
  const main = page.getByRole("main").element();
  expect(main.scrollHeight).toBeLessThanOrEqual(main.clientHeight);
  expect(main.scrollWidth).toBeLessThanOrEqual(main.clientWidth);
  for (const part of main.children) {
    if (part.querySelector('[data-slot="stage-words"]') === null) expectNoHorizontalOverflow(part);
  }
  for (const meaning of main.querySelectorAll('[data-slot="word-meaning"]')) {
    expect(meaning.getBoundingClientRect().right).toBeLessThanOrEqual(window.innerWidth);
  }

  await userEvent.keyboard(" ");
  await expect.poll(() => app.audio.started).toHaveLength(1);
  await expect.poll(isHidden).toBe(false);
  expect(spoken()).toMatch(/[\u0E00-\u0E7F].*low tone/s);
  await expect
    .element(page.getByRole("button", { name: "I forgot it. Show it again tomorrow" }))
    .toBeVisible();

  const missed = page.getByRole("button", { name: "I forgot it. Show it again tomorrow" });
  expect(missed.element().getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
  expect(buttonsBelow()).toEqual(["Slower", "Next phrase"]);
  await page.getByRole("button", { name: "Save phrase" }).click();
  await expect.poll(app.stored).toEqual([firstTwo[0]]);

  await userEvent.keyboard("{ArrowRight}");
  await expect.element(trail(2)).toBeInTheDocument();
  await expect
    .element(page.getByRole("button", { name: "Save phrase" }))
    .toHaveAttribute("aria-pressed", "false");
  expect(isHidden()).toBe(true);
  await page.getByRole("button", { name: /new phrases$/i }).click();
  await expect.element(page.getByRole("button", { name: "Next phrase" })).toBeVisible();
  await expect.element(trail(2)).not.toBeInTheDocument();
  await expect.element(page.getByText("2 of 5 done")).toBeVisible();
  expect(app.address()).toBe("/");
  expect(document.activeElement?.tagName).toBe("H1");
});

test("New phrases leaves them at once, and their own address leads to Home on a laptop", async () => {
  const app = await openHome();
  await page.getByRole("button", { name: /new phrases$/i }).click();
  await expect.element(page.getByText("2 of 5 done")).toBeVisible();
  await app.router.navigate({ to: "/earlier" });
  await expect.poll(app.address).toBe("/");
  await expect.element(page.getByText("2 of 5 done")).toBeVisible();
});

test("a Topic that is chosen while they wait is announced over them, and nothing scrolls for it", async () => {
  const app = await openHome();
  await app.router.navigate({ to: "/topics/$id", params: { id: "first-days" } });
  await expect.poll(app.address).toBe("/topics/first-days");
  await app.router.navigate({ to: "/" });
  await page.getByRole("button", { name: "Choose a Topic" }).click();
  await page.getByRole("button", { name: /^The Topic getting-around/ }).click();
  await expect
    .element(
      page.getByText(/^You learn “The Topic getting-around” today, after .* waits at phrase 3 /),
    )
    .toBeVisible();
  await expect.element(trail(1)).toBeInTheDocument();
  expect(stepNames()[1]).toContain("Learn “The Scene taxi”");
  await app.router.navigate({ to: "/phrases" });
  await expect
    .element(page.getByRole("heading", { level: 2, name: "The Topic getting-around" }).first())
    .toBeVisible();
  await app.router.navigate({ to: "/" });
  const main = page.getByRole("main").element();
  expect(main.scrollHeight).toBeLessThanOrEqual(main.clientHeight);
});

test("the day is done after the last new phrase, then offers the others, and a press leads to the next Scene", async () => {
  const app = await openHome(course.slice(0, 7));
  await page.getByRole("button", { name: /new phrases$/i }).click();
  await goOnFrom(course[7]);
  await goOnFrom(course[8]);
  const heard = app.audio.started.length;
  await page.getByRole("button", { name: "Finish" }).click();
  const done = page.getByRole("heading", { level: 2, name: "That is all for today" });
  await expect.element(done).toHaveFocus();
  expect(stepNames()).toHaveLength(2);
  expect(
    [...document.querySelectorAll('[data-slot="day-mark"] li')].map(
      ({ textContent }) => textContent,
    ),
  ).toEqual(course.slice(5, 10).map(meaningOf));
  const more = page.getByRole("button", { name: "Repeat 3 more phrases if you like" });
  const goOn = page.getByRole("button", { name: "Go on to “The Scene way”" });
  expect(boxOf(more.element()).right).toBeLessThanOrEqual(boxOf(goOn.element()).left);
  await more.click();
  await expect.element(trail(1, 3)).toBeInTheDocument();
  await expect.element(page.getByRole("button", { name: /new phrases$/i })).not.toBeInTheDocument();
  expect(stepNames()[2]).toBe("Repeat 3 more phrases");
  const main = page.getByRole("main").element();
  expect(main.scrollWidth).toBeLessThanOrEqual(main.clientWidth);
  const row = document.querySelector('[aria-label="Player"]')?.parentElement;
  if (!row) throw new Error("no row of buttons");
  expectNoHorizontalOverflow(row);
  expect(isHidden()).toBe(true);
  await page.getByRole("button", { name: "Next phrase" }).click();
  await expect.element(trail(2, 3)).toBeInTheDocument();
  await app.router.navigate({ to: "/phrases" });
  await app.router.navigate({ to: "/" });
  await expect.element(trail(2, 3)).toBeInTheDocument();
  await page.getByRole("button", { name: "Finish" }).click();
  await expect.element(done).toHaveFocus();
  await expect.element(more).not.toBeInTheDocument();
  await expect.element(page.getByText("Learn “The Scene snack”, done")).toBeVisible();
  const end = page.getByRole("main").element();
  expect(end.scrollHeight).toBeLessThanOrEqual(end.clientHeight);
  expectNoHorizontalOverflow(end);
  expect(app.audio.started).toHaveLength(heard);
  await goOn.click();
  await expect
    .element(page.getByRole("heading", { level: 2, name: "I'm learning Thai" }))
    .toBeVisible();
  await expect.element(page.getByRole("button", { name: "Next phrase" })).toBeVisible();
  await app.router.navigate({ to: "/phrases" });
  await app.router.navigate({ to: "/" });
  await expect
    .element(page.getByRole("heading", { level: 2, name: "I'm learning Thai" }))
    .toBeVisible();
  await expect.element(done).not.toBeInTheDocument();
});

test("with few old phrases Finish stands on the last new one, and the day ends there", async () => {
  const app = await openHome(course.slice(0, 2));
  await page.getByRole("button", { name: /new phrases$/i }).click();
  await goOnFrom(course[2]);
  await goOnFrom(course[3]);
  const finish = page.getByRole("button", { name: "Finish" });
  await expect.element(finish).toBeVisible();
  await expect.poll(() => app.audio.started).toHaveLength(2);
  app.audio.setClipTime({ position: 0.4, length: 1 });
  app.audio.finish();
  await expect.element(finish).toBeVisible();
  expect(stepNames()).toHaveLength(2);
  await userEvent.keyboard("{ArrowRight}");
  await expect
    .element(page.getByRole("heading", { level: 2, name: "That is all for today" }))
    .toHaveFocus();
  await expect.element(page.getByText("Learn “The Scene breakfast”, done")).toBeVisible();
  expect(app.address()).toBe("/");
});

test.each([
  [1280, 720],
  [1024, 640],
])(
  "at %i x %i the warning of a phrase stands under its title before Play and after it",
  async (width, height) => {
    await page.viewport(width, height);
    const { id = "" } = warningCatalog.phrases[0] ?? {};
    const app = await openHome([id], warningCatalog);
    const warning = page.getByText("Only for real danger", { exact: true });
    await expect.element(warning).toBeVisible();
    const before = boxOf(warning.element());
    const title = boxOf(page.getByRole("heading", { level: 2 }).first().element());
    expect(before.top).toBeGreaterThanOrEqual(title.bottom);
    await userEvent.keyboard(" ");
    await expect.poll(() => app.audio.started).toHaveLength(1);
    await expect.poll(isHidden).toBe(false);
    expect(boxOf(warning.element())).toEqual(before);
    const main = page.getByRole("main").element();
    expect(main.scrollHeight).toBeLessThanOrEqual(main.clientHeight);
  },
);

test("at 1024 px the 14 strokes of a long second part stand in one row with their title and Finish", async () => {
  await page.viewport(1024, 640);
  const local = secondPartOfALongDay("2026-01-25", "2026-01-26");
  await mountApp("/", { content: longDayCatalog, local });
  await page.getByRole("button", { name: /^Repeat 14 more phrases/ }).click();
  const strokes = page.getByRole("img", { name: "Phrases from earlier days, 1 of 14" });
  await expect.element(strokes).toBeVisible();
  const row = boxOf(strokes.element());
  const finish = boxOf(page.getByRole("button", { name: "Finish" }).element());
  expect(row.right).toBeLessThanOrEqual(finish.left);
  expect(finish.top).toBeLessThan(row.bottom);
  expect(finish.bottom).toBeGreaterThan(row.top);
  const main = page.getByRole("main").element();
  expect(main.scrollWidth).toBeLessThanOrEqual(main.clientWidth);
  expect(main.scrollHeight).toBeLessThanOrEqual(main.clientHeight);
});

function openHome(met: readonly string[] = firstTwo, content = oldPhrasesCatalog) {
  const last = "2026-01-24";
  const local = new Map([
    [placesKey, JSON.stringify({ opened: met, recent: met.toReversed() })],
    [metDaysKey, JSON.stringify({ last, lines: met.map((id) => [id, { days: 1, last }]) })],
  ]);
  return mountApp("/", { content, local });
}

async function goOnFrom(id: string | undefined) {
  const name = oldPhrasesCatalog.phrases.find((phrase) => phrase.id === id)?.meaning ?? "";
  const heading = page.getByRole("heading", { level: 2, name: asTitle(name), exact: true });
  await expect.element(heading).toBeVisible();
  await page.getByRole("button", { name: "Next phrase" }).click();
  await expect.element(heading).not.toBeInTheDocument();
}

function meaningOf(id: string): string {
  return asTitle(oldPhrasesCatalog.phrases.find((phrase) => phrase.id === id)?.meaning ?? "");
}

/** The steps of today, as the line at the top shows them. */
function stepNames(): (string | null)[] {
  return [...document.querySelectorAll('[data-slot="day-steps"] li')].map(
    (step) => step.textContent,
  );
}

/** What a screen reader can read of the large line. */
function spoken(): string {
  return document.querySelector<HTMLElement>('[data-slot="stage-words"]')?.innerText ?? "";
}

function trail(at: number, of = 2) {
  return page.getByRole("img", { name: `Phrases from earlier days, ${at} of ${of}` });
}

/** The names of the buttons in the row of Play. */
function buttonsBelow(): string[] {
  const row = document.querySelector('[aria-label="Player"]')?.parentElement;
  return [...(row?.querySelectorAll("button") ?? [])]
    .map(({ innerText }) => innerText)
    .filter(Boolean);
}

function isHidden(): boolean {
  const word = document.querySelector('[data-slot="tone-syllable-text"]');
  return word !== null && getComputedStyle(word).visibility === "hidden";
}
