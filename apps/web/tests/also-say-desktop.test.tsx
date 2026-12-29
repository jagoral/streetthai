import { createContentCatalog, libraryFrom } from "@streetthai/content";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { alsoSayCatalog } from "./also-say-library.ts";
import { mountApp, useAppPage, type AppSetup } from "./app-harness.tsx";
import { daysAfter, learner } from "./billing-harness.ts";
import { frozenPack } from "./frozen-pack.ts";
import { boxOf, expectNoOverlap, expectReadable } from "./screen-checks.ts";
import { topicOf } from "./topic-library.ts";
import { wordSetCatalog } from "./word-set-library.ts";

const content = alsoSayCatalog;
const withPass: AppSetup = {
  content,
  signedInAs: learner,
  serve: (server) => server.passUntil(daysAfter(30)),
};
const open = page.getByRole("link", { name: "You can also say: Do you take cards?", exact: true });
const locked = page.getByRole("link", {
  name: "You can also say: Do you take cards? Needs the Thailand Pass.",
  exact: true,
});
const anyRow = page.getByRole("link", { name: /^You can also say/ });

useAppPage("also-say-desktop-test", [1280, 800]);

test("a click opens the fuller version in its Topic and plays it, and Back returns to the row", async () => {
  const app = await mountApp("/phrases/how-much", withPass);
  await open.click();
  await expect.element(heading("Do you take cards?")).toBeVisible();
  expect(app.address()).toBe("/phrases/pay-by-card?simple=how-much");
  await expect.element(link("Do you take cards?, open")).toHaveFocus();
  await expect.poll(() => app.audio.started).toHaveLength(1);
  await expect.element(anyRow).not.toBeInTheDocument();
  await page.getByRole("link", { name: "Back to How much is this?" }).click();
  await expect.element(heading("How much is this?")).toBeVisible();
  await expect.element(open).toHaveFocus();
  expect(app.audio.started).toHaveLength(1);
});

test("from Saved, Enter opens it, and Escape returns to the row beside Saved", async () => {
  const app = await mountApp("/phrases/how-much?list=saved", {
    ...withPass,
    saved: ["pay-cash", "how-much"],
  });
  await focus(open);
  await userEvent.keyboard("{Enter}");
  await expect.element(heading("Do you take cards?")).toBeVisible();
  expect(app.address()).toBe("/phrases/pay-by-card?list=saved&simple=how-much");
  await userEvent.keyboard("{Escape}");
  await expect.element(heading("Saved")).toBeVisible();
  await expect.element(open).toHaveFocus();
});

test("the Back button of the browser returns to the row, also after the arrows walked on", async () => {
  const app = await mountApp("/phrases/how-much", withPass);
  await open.click();
  await expect.element(link("Do you take cards?, open")).toHaveFocus();
  await userEvent.keyboard("{ArrowUp}");
  await expect.poll(app.address).toBe("/phrases/split-bill");
  app.router.history.back();
  await expect.element(open).toHaveFocus();
  expect(app.address()).toBe("/phrases/how-much");
});

test("a click in the list of the same Topic leaves the focus in the list", async () => {
  await mountApp("/phrases/delicious", { content });
  await anyRow.click();
  await expect.element(heading("I'll take it to go, please")).toBeVisible();
  await userEvent.keyboard("{ArrowDown}");
  await expect.element(heading("It was really delicious")).toBeVisible();
  await expect.element(anyRow).toBeVisible();
  await expect.element(link("It was really delicious, open")).toHaveFocus();
});

test("a locked one has a lock and opens the offer, and Back returns to the row beside Saved", async () => {
  const app = await mountApp("/phrases/how-much?list=saved", { content, saved: ["how-much"] });
  await expect.element(locked).toBeVisible();
  await locked.click();
  await expect.element(heading("Thailand Pass")).toBeVisible();
  expect(app.address()).toBe("/plans?phrase=pay-by-card&list=saved&simple=how-much");
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect.element(heading("Saved")).toBeVisible();
  expect(app.address()).toBe("/phrases/how-much?list=saved");
  await expect.element(locked).toHaveFocus();
  expect(app.audio.started).toEqual([]);
});

test("the browser's Back finds the row again after Forward", async () => {
  const app = await mountApp("/phrases/how-much", withPass);
  await open.click();
  await expect.element(heading("Do you take cards?")).toBeVisible();
  app.router.history.back();
  await expect.element(open).toHaveFocus();
  app.router.history.forward();
  await expect.element(heading("Do you take cards?")).toBeVisible();
  app.router.history.back();
  await expect.element(open).toHaveFocus();
});

test("a fuller version that was loaded anew leads back to the row", async () => {
  const app = await mountApp("/phrases/pay-by-card?simple=how-much", {
    ...withPass,
    before: ["/phrases/how-much"],
  });
  await expect.element(link("Back to How much is this?")).toBeVisible();
  app.router.history.back();
  await expect.element(open).toHaveFocus();
});

test("the offer in a fresh tab leads back to the row", async () => {
  await mountApp("/plans?phrase=pay-by-card&simple=how-much", { content });
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect.element(locked).toHaveFocus();
});

test("after the way back, a reply and the line again leave the focus where the Learner is", async () => {
  await mountApp("/phrases/how-much", withPass);
  await open.click();
  await expect.element(heading("Do you take cards?")).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await expect.element(open).toHaveFocus();
  await userEvent.keyboard("1");
  await expect.element(heading("One hundred baht")).toBeVisible();
  await userEvent.keyboard("1");
  await expect.element(open).toBeVisible();
  await expect.element(page.getByRole("button", { name: /^Play: / })).toHaveFocus();
});

test("after the way back, Down and Up in the list bring the phrase back without the focus on its row", async () => {
  await mountApp("/phrases/how-much", withPass);
  await open.click();
  await expect.element(heading("Do you take cards?")).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await expect.element(open).toHaveFocus();
  await userEvent.keyboard("{ArrowDown}");
  await expect.element(heading("I'll take it to go, please")).toBeVisible();
  await userEvent.keyboard("{ArrowUp}");
  await expect.element(open).toBeVisible();
  await expect.element(link("How much is this?, open")).toHaveFocus();
});

test("in a long list the row of the fuller version is in sight", async () => {
  await page.viewport(1280, 500);
  const [simple = "", ...others] = frozenPack.phrases.slice(0, 24).map(({ id }) => id);
  const fuller = others.at(-1) ?? "";
  const long = topicOf({
    id: "greetings",
    access: "free",
    scenes: { meet: [simple, ...others] },
    fullerVersions: { [fuller]: simple },
  });
  await mountApp(`/phrases/${simple}`, {
    content: createContentCatalog("internal", libraryFrom([long])),
  });
  await expect.element(anyRow).toBeVisible();
  const list = find("main [data-scroll-restoration-id]");
  const scrolled = new Promise((resolve) =>
    list.addEventListener("scroll", resolve, { once: true }),
  );
  list.scrollTo(0, 5);
  await scrolled;
  await anyRow.click();
  await expect.element(anyRow).not.toBeInTheDocument();
  await expect.poll(() => boxOf(find("main [data-open]")).bottom).toBeLessThan(500);
});

test("a locked one opens the offer, also when a free Word Set had opened the simple phrase", async () => {
  const app = await mountApp("/phrases/how-much?set=numbers", {
    content: { ...content, wordSets: wordSetCatalog.wordSets },
  });
  await locked.click();
  await expect.element(heading("Thailand Pass")).toBeVisible();
  expect(app.address()).toBe("/plans?phrase=pay-by-card&set=numbers&simple=how-much");
});

test.each([
  [1024, 640],
  [1024, 680],
  [1024, 768],
  [1280, 720],
])("at %i x %i the title, the row and the words keep apart", async (width, height) => {
  await page.viewport(width, height);
  await mountApp("/phrases/how-much", { content });
  await expect.element(locked).toBeVisible();
  expectNoOverlap([
    heading("How much is this?").element(),
    locked.element(),
    find('[data-trade="large"]'),
  ]);
});

test("in a low window the row beside the title moves nothing", async () => {
  await page.viewport(1280, 720);
  const { router } = await mountApp("/phrases/delicious", { content });
  await expect.element(anyRow).toBeVisible();
  const { top } = wordsBox();
  await router.navigate({ href: "/phrases/pay-cash" });
  await expect.element(heading("I'll pay in cash")).toBeVisible();
  expect(wordsBox().top).toBe(top);
});

test("while the access is unknown the row stands without a sign", async () => {
  await mountApp("/phrases/how-much", { content, signedInAs: learner, neverAnswers: true });
  await expect.element(open).toBeVisible();
  const sign = open.element().querySelector("svg");
  expect(sign === null ? undefined : getComputedStyle(sign).visibility).toBe("hidden");
});

test("Tab reaches the row after the controls and before the cards, and Space still plays", async () => {
  const { audio } = await mountApp("/phrases/how-much", withPass);
  await expect.element(open).toBeVisible();
  const [last] = [...document.querySelectorAll<HTMLElement>("main button")]
    .filter((button) => button.compareDocumentPosition(open.element()) & afterIt)
    .slice(-1);
  last?.focus();
  await userEvent.tab();
  await expect.element(open).toHaveFocus();
  await userEvent.keyboard(" ");
  await expect.poll(() => audio.started).toHaveLength(1);
  await expect.element(heading("How much is this?")).toBeVisible();
  await userEvent.tab();
  expect(document.activeElement?.closest('[data-trade="card"]')).not.toBeNull();
});

test.each([
  [1280, 800],
  [1440, 900],
  [1024, 680],
])("at %i x %i the row goes while a reply is large, and nothing moves", async (width, height) => {
  await page.viewport(width, height);
  await mountApp("/phrases/how-much", withPass);
  await focus(open);
  const { top } = wordsBox();
  await userEvent.keyboard("1");
  await expect.element(heading("One hundred baht")).toBeVisible();
  await expect.element(anyRow).not.toBeInTheDocument();
  expect(wordsBox().top).toBe(top);
  await expect.element(page.getByRole("button", { name: /^Play: / })).toHaveFocus();
  await userEvent.keyboard("1");
  await expect.element(open).toBeVisible();
  expect(wordsBox().top).toBe(top);
});

test("under the title it starts on its edge", async () => {
  await mountApp("/phrases/how-much", withPass);
  await expect.element(open).toBeVisible();
  expect(labelBox().left).toBeCloseTo(titleBox().left, 0);
  expect(boxOf(open.element()).top).toBeGreaterThanOrEqual(titleBox().bottom - 2);
  expect(Math.abs(boxOf(open.element()).height - 40)).toBeLessThanOrEqual(1);
});

test("in a low window it stands beside the title", async () => {
  await page.viewport(1280, 720);
  await mountApp("/phrases/how-much", withPass);
  await expect.element(open).toBeVisible();
  await expect.poll(() => labelBox().left > titleBox().right).toBe(true);
  expect(labelBox().top).toBeLessThan(titleBox().bottom);
});

test.each([true, false])("dark is %s: the row can be read", async (dark) => {
  document.documentElement.classList.toggle("dark", dark);
  await mountApp("/phrases/how-much", { content });
  await expect.element(locked).toBeVisible();
  expectReadable(locked.element());
});

test("a phrase without a fuller version has no row", async () => {
  await mountApp("/phrases/pay-cash", { content });
  await expect.element(heading("I'll pay in cash")).toBeVisible();
  await expect.element(anyRow).not.toBeInTheDocument();
});

/** Says that the second element of a comparison comes after the first. */
const afterIt = Node.DOCUMENT_POSITION_FOLLOWING;

async function focus(target: typeof open): Promise<void> {
  await expect.element(target).toBeVisible();
  const element = target.element();
  if (element instanceof HTMLElement) element.focus();
  await expect.element(target).toHaveFocus();
}

function wordsBox() {
  return boxOf(find('[data-trade="large"]'));
}

function titleBox() {
  return boxOf(heading("How much is this?").element());
}

function labelBox() {
  return boxOf(page.getByText("You can also say", { exact: true }).element());
}

function find(selector: string): Element {
  const element = document.querySelector(selector);
  if (element === null) throw new Error(`the page has no ${selector}`);
  return element;
}

function heading(name: string) {
  return page.getByRole("heading", { name, exact: true });
}

function link(name: string) {
  return page.getByRole("link", { name, exact: true });
}
