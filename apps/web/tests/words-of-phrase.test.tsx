import { libraryFrom, createContentCatalog } from "@streetthai/content";
import { beforeEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { expectNoHorizontalOverflow, expectTargets } from "./screen-checks.ts";
import { topicOf } from "./topic-library.ts";
import { wordSetPacks } from "./word-set-library.ts";
import { resetZoom, zoomText } from "./zoom-text.ts";

const market = topicOf({
  id: "market",
  access: "free",
  scenes: { buy: ["how-much", "takeaway"] },
});
const content = createContentCatalog("internal", libraryFrom([...wordSetPacks, market]));
/** The same, but the last row of Numbers opens the phrase that leads to Numbers. */
const circle = createContentCatalog(
  "internal",
  libraryFrom([
    ...wordSetPacks.map((pack) =>
      pack.id === "numbers" && pack.wordSet !== undefined
        ? { ...pack, wordSet: { ...pack.wordSet, endsOn: "how-much" } }
        : pack,
    ),
    market,
  ]),
);
const lastRow = page.getByRole("link", { name: /phrase.*“/ });
const row = page.getByRole("link", { name: "To understand the price Numbers" });
const back = page.getByRole("link", { name: "Back to How much is this?" });
const numbers = page.getByRole("heading", { name: "Numbers", exact: true });

useAppPage("words-of-phrase-test", [360, 640]);

beforeEach(async () => {
  await resetZoom();
  await page.viewport(360, 640);
});

test("a phone leads from the price to the numbers, and each way back returns to the row", async () => {
  const app = await mountApp("/phrases/how-much", { content });
  await expect.element(row).toBeVisible();
  const [open] = document.querySelectorAll('[data-slot="phrase-swipe"] > :not(.left-full)');
  if (open === undefined) throw new Error("No phrase is open.");
  expectNoHorizontalOverflow(open);
  expectTargets(open);
  for (const goBack of [() => back.click(), () => app.router.history.back()]) {
    await row.click();
    await expect.element(numbers).toBeVisible();
    expect(app.address()).toBe("/phrases/words/numbers?from=phrase");
    await goBack();
    await expect.element(row).toHaveFocus();
    expect(app.address()).toBe("/phrases/how-much");
  }
});

test("only the phrase itself has the row, and not beside another list", async () => {
  const app = await mountApp("/phrases/how-much?list=saved", { content, saved: ["how-much"] });
  await expect.element(page.getByRole("link", { name: "Back to Saved" })).toBeVisible();
  await expect.element(row).not.toBeInTheDocument();
  await app.router.navigate({ to: "/phrases/$id", params: { id: "takeaway" } });
  await expect.element(page.getByRole("heading", { name: /take it to go/ })).toBeVisible();
  await expect.element(row).not.toBeInTheDocument();
});

test("on a laptop Escape leads from the numbers back to the row", async () => {
  await page.viewport(1280, 800);
  const app = await mountApp("/phrases/how-much", { content });
  await row.click();
  await expect.element(back).toBeVisible();
  expect(app.address()).toBe("/phrases/words/numbers?from=phrase");
  await userEvent.keyboard("{Escape}");
  await expect.element(row).toHaveFocus();
  expect(app.address()).toBe("/phrases/how-much");
});

test.each([
  [360, 640],
  [1280, 800],
])(
  "at %i px the last row does not lead back to the phrase the Learner came from",
  async (width, height) => {
    await page.viewport(width, height);
    const app = await mountApp("/phrases/how-much", { content: circle });
    await row.click();
    await expect.element(page.getByRole("button", { name: "Play all words" })).toBeVisible();
    await expect.element(lastRow).not.toBeInTheDocument();
    for (const from of [{}, { from: "topic" }] as const) {
      await app.router.navigate({
        to: "/phrases/words/$id",
        params: { id: "numbers" },
        search: from,
      });
      await expect.element(lastRow).toBeInTheDocument();
    }
  },
);

test("a set that ends on another phrase keeps its last row", async () => {
  await mountApp("/phrases/words/numbers?from=phrase", { content });
  await expect.element(lastRow).toBeInTheDocument();
});

test("with large text and no last row, the last word has the focus after Play all", async () => {
  await zoomText(2);
  const { audio } = await mountApp("/phrases/words/numbers?from=phrase", { content: circle });
  await page.getByRole("button", { name: "Play all words" }).click();
  const words = [...document.querySelectorAll('[data-slot="word-row"] button')];
  const last = words.at(-1);
  if (!(last instanceof HTMLElement)) throw new Error("Numbers has no words.");
  last.click();
  const stop = page.getByRole("button", { name: "Stop" });
  await expect.element(stop).toBeInTheDocument();
  stop.element().focus();
  audio.finish();
  await expect.poll(() => document.activeElement).toBe(last);
});
