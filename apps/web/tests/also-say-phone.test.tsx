import { describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { wordSetCatalog } from "./word-set-library.ts";
import { alsoSayCatalog as content } from "./also-say-library.ts";
import { mountApp, useAppPage, type AppSetup } from "./app-harness.tsx";
import { daysAfter, learner } from "./billing-harness.ts";
import {
  boxOf,
  expectNoHorizontalOverflow,
  expectNoOverlap,
  expectReadable,
  expectTargets,
  framesPassed,
  loadFonts,
  settle,
  swipeToNext,
} from "./screen-checks.ts";
import { zoomText } from "./zoom-text.ts";

const withPass: AppSetup = {
  content,
  signedInAs: learner,
  serve: (server) => server.passUntil(daysAfter(30)),
};
const open = link("You can also say: Do you take cards?");
const locked = link("You can also say: Do you take cards? Needs the Thailand Pass.");
const anyRow = page.getByRole("link", { name: /^You can also say/ });

useAppPage("also-say-phone-test", [390, 844]);

test.each(["Back to How much is this?", "Done"])(
  "a tap opens the Fuller Version in silence, a swipe stays with it, and %s returns to the row",
  async (way) => {
    const app = await mountApp("/phrases/how-much", withPass);
    await open.click();
    await expect.element(heading("Do you take cards?")).toBeVisible();
    expect(app.address()).toBe("/phrases/pay-by-card?simple=how-much");
    await expect.element(anyRow).not.toBeInTheDocument();
    swipeToNext();
    await framesPassed();
    await expect.element(heading("Do you take cards?")).toBeVisible();
    await link(way).click();
    await expect.element(heading("How much is this?")).toBeVisible();
    expect(app.address()).toBe("/phrases/how-much");
    await expect.element(open).toHaveFocus();
    expect(app.audio.started).toEqual([]);
  },
);

test.each([{ size: [512, 384] as const }, { size: [640, 360] as const }])(
  "on a laptop at 200%, $size, the Thai is in sight and the row stands under it",
  async ({ size }) => {
    await page.viewport(size[0], size[1]);
    await mountApp("/phrases/how-much", withPass);
    await expect.element(open).toBeVisible();
    const card = heading("How much is this?").element().closest("[data-heading]");
    const thai = [...(card?.querySelectorAll('[data-slot="tone-syllable-text"]') ?? [])].map(boxOf);
    const title = boxOf(heading("How much is this?").element());
    expect(thai.length).toBeGreaterThan(3);
    expect(thai[0]?.top).toBeLessThan(title.bottom + 40);
    const lowest = Math.max(...thai.map(({ bottom }) => bottom));
    expect(lowest).toBeLessThan(boxOf(find('[data-slot="screen-footer"]')).top);
    expect(boxOf(open.element()).top).toBeGreaterThan(lowest);
  },
);

test("from Saved, the way back leads to the simple phrase that is still inside Saved", async () => {
  const app = await mountApp("/phrases/how-much?list=saved", {
    ...withPass,
    saved: ["pay-cash", "how-much"],
  });
  await open.click();
  await link("Done").click();
  await expect.element(open).toHaveFocus();
  expect(app.address()).toBe("/phrases/how-much?list=saved");
  await expect.element(link("Back to Saved")).toBeVisible();
});

test.each([[["how-much", "delicious"]], [["delicious", "how-much"]]])(
  "beside another simple phrase in Saved %j, each way back still finds the own row",
  async (saved) => {
    const app = await mountApp("/phrases/how-much?list=saved", { ...withPass, saved });
    for (const goBack of [
      () => link("Back to How much is this?").click(),
      () => link("Done").click(),
      () => app.router.history.back(),
    ]) {
      await open.click();
      await expect.element(heading("Do you take cards?")).toBeVisible();
      await goBack();
      await expect.element(open).toHaveFocus();
    }
  },
);

test("from a Word Set, the way back keeps the set, and Done leads on to it", async () => {
  const app = await mountApp("/phrases/how-much?set=numbers&from=topic", {
    ...withPass,
    content: { ...content, wordSets: wordSetCatalog.wordSets },
  });
  await open.click();
  await expect
    .poll(app.address)
    .toBe("/phrases/pay-by-card?set=numbers&from=topic&simple=how-much");
  await link("Back to How much is this?").click();
  await expect.element(open).toHaveFocus();
  expect(app.address()).toBe("/phrases/how-much?set=numbers&from=topic");
  await link("Done").click();
  await expect.poll(app.address).toBe("/phrases/words/numbers?from=topic");
});

test("in the same Topic, the Fuller Version has no next phrase, and Done returns to the row", async () => {
  const app = await mountApp("/phrases/delicious", { content });
  await link("You can also say: I'll take it to go, please.").click();
  await expect.element(heading("I'll take it to go, please")).toBeVisible();
  await expect.element(link("Next phrase")).not.toBeInTheDocument();
  await link("Done").click();
  await expect.poll(app.address).toBe("/phrases/delicious");
  await expect.element(anyRow).toHaveFocus();
});

test("the browser's Back returns to the row too", async () => {
  const app = await mountApp("/phrases/how-much", withPass);
  await open.click();
  await expect.element(heading("Do you take cards?")).toBeVisible();
  app.router.history.back();
  await expect.element(open).toHaveFocus();
});

test("a locked one opens the offer, and Close returns to the row", async () => {
  const app = await mountApp("/phrases/how-much", { content });
  await locked.click();
  await expect.poll(app.address).toBe("/plans?phrase=pay-by-card&simple=how-much");
  await page.getByRole("button", { name: "Close" }).click();
  await expect.element(locked).toHaveFocus();
  expect(app.address()).toBe("/phrases/how-much");
});

test("after the Pass was bought, Done still leads to the simple phrase inside Saved", async () => {
  const app = await mountApp("/phrases/pay-by-card?list=saved&simple=how-much", {
    content,
    saved: ["how-much"],
    signedInAs: learner,
    serve: (server) => server.free(),
  });
  await expect.poll(app.address).toBe("/plans?phrase=pay-by-card&list=saved&simple=how-much");
  await page.getByRole("checkbox").click();
  await page.getByRole("button", { name: /^Get the Pass/ }).click();
  await expect.poll(() => app.paddle.opened).toHaveLength(1);
  app.server.passUntil(daysAfter(90));
  app.paddle.emit("checkout.completed", "checkout.closed");
  await page.getByRole("button", { name: "Done" }).click();
  await expect.element(heading("Do you take cards?")).toBeVisible();
  await link("Done").click();
  await expect.element(open).toHaveFocus();
  expect(app.address()).toBe("/phrases/how-much?list=saved");
});

test("the row goes while a reply is large, and comes back with the learner's line", async () => {
  await mountApp("/phrases/how-much", withPass);
  await expect.element(open).toBeVisible();
  await page.getByRole("button", { name: /^They may say: / }).click();
  await expect.element(anyRow).not.toBeInTheDocument();
  await page.getByRole("button", { name: /^Back to / }).click();
  await expect.element(open).toBeVisible();
  await expect.element(open).not.toHaveFocus();
});

test("a swipe to a simple phrase brings its row without the focus", async () => {
  await mountApp("/phrases/takeaway", { content });
  await expect.element(heading("I'll take it to go, please")).toBeVisible();
  await expect.poll(() => document.querySelectorAll('[data-slot="also-say"]')).toHaveLength(2);
  swipeToNext();
  await expect.element(heading("It was really delicious")).toBeVisible();
  await expect.element(link("You can also say: I'll take it to go, please.")).toBeVisible();
  await expect.element(anyRow).not.toHaveFocus();
});

describe.each([
  [360, 640],
  [390, 664],
  [390, 844],
])("at %i x %i", (width, height) => {
  test("the card with the row fits on one screen, and the row covers nothing", async () => {
    await page.viewport(width, height);
    await expectRowApart();
    expect(document.documentElement.scrollHeight).toBeLessThanOrEqual(height);
  });
});

test.each([
  [360, 740],
  [320, 640],
])("at %i x %i with text at 200% nothing is cut or covered", async (width, height) => {
  await page.viewport(width, height);
  await zoomText(2);
  await expectRowApart();
  const player = page.getByRole("region", { name: "Player" }).element();
  expectNoHorizontalOverflow(player);
  const names = [...player.querySelectorAll('[data-slot="key-caption"]')];
  expect(names.map(({ textContent }) => textContent)).toEqual(["Slower", "Next phrase"]);
  expectNoOverlap([...names, page.getByRole("button", { name: /^Play/ }).element()]);
  for (const name of names) expect(boxOf(name).left).toBeGreaterThanOrEqual(0);
  expect(boxOf(locked.element()).height).toBeGreaterThan(2 * 44);
});

test("with text at 200%, the Tab key brings the whole row clear of the player", async () => {
  await page.viewport(360, 640);
  await zoomText(2);
  await mountApp("/phrases/how-much", { content });
  await expect.element(locked).toBeVisible();
  expect(boxOf(locked.element()).bottom).toBeGreaterThan(playerTop());
  await heading("How much is this?").click();
  await userEvent.keyboard("{Tab}");
  await expect.element(locked).toHaveFocus();
  await expect.poll(() => boxOf(locked.element()).bottom - playerTop()).toBeLessThanOrEqual(0);
});

function playerTop(): number {
  return boxOf(page.getByRole("region", { name: "Player" }).element()).top;
}

async function expectRowApart(): Promise<void> {
  await mountApp("/phrases/how-much", { content });
  await expect.element(locked).toBeVisible();
  await loadFonts();
  const main = page.getByRole("main").element();
  await settle(main);
  expectNoHorizontalOverflow(find('[data-slot="phrase-swipe"] > :not(.left-full)'));
  expectTargets(main);
  expectNoOverlap(
    [
      "h1",
      '[data-slot="also-say"]',
      '[data-slot="card-strokes"]',
      '[data-slot="card-replies"]',
    ].map(find),
  );
  expectReadable(main);
  document.documentElement.classList.add("dark");
  expectReadable(main);
}

function find(selector: string): Element {
  const element = document.querySelector(`main ${selector}`);
  if (element === null) throw new Error(`the card has no ${selector}`);
  return element;
}

function heading(name: string) {
  return page.getByRole("heading", { level: 1, name, exact: true });
}

function link(name: string) {
  return page.getByRole("link", { name, exact: true });
}
