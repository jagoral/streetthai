import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { mountApp, useAppPage, type AppSetup } from "./app-harness.tsx";
import { daysAfter, learner } from "./billing-harness.ts";
import {
  buildUpCatalog,
  meantCard,
  meantReplyCatalog,
  silentReplyCatalog,
} from "./build-up-library.ts";
import { boxOf, expectUnderWords, textBoxOf } from "./screen-checks.ts";

useAppPage("streetthai-word-by-word-test");

const withPass: AppSetup = {
  signedInAs: learner,
  serve: (server) => server.passUntil(daysAfter(30)),
};
const scan = "/phrases/pay-by-scan";
const choiceKey = "streetthai.word-by-word.v1";
const row = page.getByRole("button", { name: "Word meanings" });
const hears = page.getByRole("button", { name: "Hear each word" });
const onPhone = page.getByRole("switch", { name: "Word meanings" });
const more = page.getByRole("button", { name: "More" });
const words = page.getByRole("list", { name: /^(?:Hear each word$|You say: )/ });

test("in the smallest laptop window the list does not cover the switch", async () => {
  await page.viewport(1024, 768);
  await mountApp(scan, { content: buildUpCatalog, ...withPass });
  await expect.element(row).toBeVisible();
  await expect.element(page.getByRole("button", { name: /^Save/ })).toBeVisible();
  const stage = row.element().closest("[data-ride-scroller]");
  if (stage === null) throw new Error("the switch stands outside the stage");
  expect(boxOf(row.element()).left).toBeGreaterThanOrEqual(boxOf(stage).left + 8);
});

test("on a phone the meanings stand under the words at once, each one under its own row", async () => {
  await page.viewport(390, 844);
  await mountApp(scan, { content: buildUpCatalog });
  await expect.poll(meanings).toEqual(["scan", "pay", "can", "yes or no?", "polite word"]);
  const drawn = [
    ...document.querySelectorAll('[data-slot="card-strokes"] [data-slot="tone-word"]'),
  ].filter(isOnScreen);
  const rows = Map.groupBy(drawn, (word) => Math.round(boxOf(word).top));
  expect(rows.size).toBeGreaterThan(1);
  const tops = [...rows.keys()];
  for (const [at, inRow] of [...rows.values()].entries()) {
    const under = inRow.flatMap((word) => [...word.querySelectorAll('[data-slot="word-meaning"]')]);
    const strokes = inRow.flatMap((word) => [...word.querySelectorAll("path")]);
    const [first, ...others] = under.map(boxOf);
    expect(new Set(others.map(({ top }) => top - (first?.top ?? 0)))).toEqual(new Set([0]));
    expect(first?.top).toBeGreaterThan(Math.max(...strokes.map((stroke) => boxOf(stroke).bottom)));
    expect(first?.bottom).toBeLessThanOrEqual(tops[at + 1] ?? Number.POSITIVE_INFINITY);
    under.map(textBoxOf).reduce((left, right) => {
      expect(right.left).toBeGreaterThanOrEqual(left.right + 13);
      return right;
    });
  }
});

test("on a phone each meaning stands under the middle of its word, also in More", async () => {
  await page.viewport(390, 844);
  await mountApp(scan, { content: buildUpCatalog, ...withPass });
  await expect.poll(meanings).toHaveLength(5);
  expectUnderWords(meantLine(), meaningsOnScreen());

  await more.click();
  await hears.click();
  const heard = words.getByRole("button");
  await expect.element(heard.first()).toBeVisible();
  const inMore = heard.elements().flatMap(({ lastElementChild }) => lastElementChild ?? []);
  expectUnderWords(words.element(), inMore);
});

test("on a laptop each meaning stands under the middle of its word", async () => {
  await page.viewport(1024, 768);
  await mountApp(scan, { content: buildUpCatalog, ...withPass });
  await expect.element(row).toHaveAttribute("aria-pressed", "true");
  await expect.poll(meanings).toHaveLength(5);
  expectUnderWords(meantLine(), meaningsOnScreen());
});

test("the switch in More takes the meanings away, the phone keeps that, and a reply follows it", async () => {
  await page.viewport(390, 844);
  const local = new Map<string, string>();
  await mountApp(scan, { content: meantReplyCatalog, local });
  await page.getByRole("button", { name: /^They may say: / }).click();
  await expect.poll(meanings).toEqual(["scan", "here", "can", "go ahead", "polite word"]);
  await more.click();
  await expect.element(onPhone).toBeChecked();
  await onPhone.click();
  await expect.element(onPhone).not.toBeChecked();
  await expect.poll(meanings).toEqual([]);
  expect(local.get(choiceKey)).toBe("off");
  await onPhone.click();
  await expect.poll(meanings).toHaveLength(5);
  expect(local.get(choiceKey)).toBe("on");
});

test("on a phone the row opens in place, a tap on a word plays it, and the next phrase keeps it open", async () => {
  await page.viewport(390, 844);
  const { audio, router } = await mountApp(scan, { content: buildUpCatalog });
  await more.click();
  await expect.element(hears).toHaveAttribute("aria-expanded", "false");
  const isClosed = () => words.element().closest("[inert]") !== null;
  expect(isClosed()).toBe(true);

  await hears.click();
  const said = words.getByRole("button");
  await expect.element(said.first()).toBeVisible();
  expect(isClosed()).toBe(false);
  expect(meaningsIn(words.element())).toEqual(["scan", "pay", "can", "yes or no?", "polite word"]);
  await said.first().click();
  const { timing } = meantCard("pay-by-scan").lines.male.clip ?? {};
  expect(audio.parts).toEqual([{ from: 0, to: timing?.ends[1] }]);
  expect(audio.started).toEqual([]);

  await userEvent.keyboard("{Escape}");
  await router.navigate({ to: "/phrases/$id", params: { id: "how-much" } });
  await expect.element(page.getByRole("heading", { name: "How much is this?" })).toBeVisible();
  await more.click();
  await expect.element(hears).toHaveAttribute("aria-expanded", "true");
});

test("More explains the large line, also a reply, says whose it is, and has no row for a line without meanings", async () => {
  await page.viewport(390, 844);
  const { audio } = await mountApp(`${scan}/replies`, { content: meantReplyCatalog });
  await more.click();
  await hears.click();
  const theirs = page.getByRole("list", { name: "They may say: You can scan right here" });
  await expect.element(theirs).toBeVisible();
  expect(meaningsIn(theirs.element())).toEqual(["scan", "here", "can", "go ahead", "polite word"]);
  await theirs.getByRole("button").nth(1).click();
  const [reply] = meantCard("pay-by-scan").replyVariants;
  const { starts, ends } = reply?.lines.male.clip?.timing ?? {};
  expect(audio.parts).toEqual([{ from: starts?.[2], to: ends?.[3] }]);

  await userEvent.keyboard("{Escape}");
  await page.getByRole("button", { name: /^or: / }).click();
  await more.click();
  await expect.element(page.getByRole("button", { name: "Show to a local" })).toBeVisible();
  await expect.element(hears).not.toBeInTheDocument();

  await userEvent.keyboard("{Escape}");
  await page.getByRole("button", { name: /^Back to Can I pay by scanning/ }).click();
  await more.click();
  await expect.element(hears).toHaveAttribute("aria-expanded", "true");
  const yours = page.getByRole("list", { name: "You say: Can I pay by scanning a QR code?" });
  expect(meaningsIn(yours.element())).toEqual(["scan", "pay", "can", "yes or no?", "polite word"]);
});

test("with 200% zoom on a small phone a long word goes on in the next line and is not cut off", async () => {
  await page.viewport(160, 284);
  await mountApp("/phrases/have-sunscreen", { content: buildUpCatalog, ...withPass });
  await more.click();
  await hears.click();
  await expect.element(words.getByRole("button").first()).toBeVisible();
  const syllables = [...words.element().querySelectorAll("[data-tone]")].map(boxOf);
  expect(syllables.length).toBeGreaterThan(3);
  for (const { left, right } of syllables) {
    expect(left).toBeGreaterThanOrEqual(0);
    expect(right).toBeLessThanOrEqual(160);
  }
});

test("a phrase without Word Meanings has no switch in More", async () => {
  await page.viewport(390, 844);
  await mountApp("/phrases/how-much");
  await more.click();
  await expect.element(page.getByRole("button", { name: "Show to a local" })).toBeVisible();
  await expect.element(row).not.toBeInTheDocument();
});

test("on a desktop a phrase without Word Meanings has no row, and W does nothing", async () => {
  await page.viewport(1280, 800);
  await mountApp("/phrases/how-much");
  await expect.element(page.getByRole("button", { name: "Show to a local" })).toBeVisible();
  await expect.element(row).not.toBeInTheDocument();
  await userEvent.keyboard("w");
  expect(document.querySelector('[data-slot="word-meaning"]')).toBeNull();
});

test("on a desktop the meanings show at first, W takes them away and moves nothing, and the device keeps that", async () => {
  await page.viewport(1280, 800);
  const local = new Map<string, string>();
  const { router } = await mountApp(scan, { content: buildUpCatalog, local });
  await expect.element(row).toHaveAttribute("aria-pressed", "true");
  await expect.poll(meanings).toEqual(["scan", "pay", "can", "yes or no?", "polite word"]);
  const card = page.getByRole("button", { name: /^They may say/ }).first();
  const tops = () => [boxOf(firstWord()).top, boxOf(card.element()).top];
  const before = tops();
  await userEvent.keyboard("w");
  await expect.element(row).toHaveAttribute("aria-pressed", "false");
  await expect.poll(meanings).toEqual([]);
  expect(tops()).toEqual(before);
  expect(local.get(choiceKey)).toBe("off");

  await router.navigate({ to: "/phrases/$id", params: { id: "how-much" } });
  await expect
    .element(page.getByRole("heading", { level: 2, name: "How much is this?" }))
    .toBeVisible();
  await expect.element(row).toHaveAttribute("aria-pressed", "false");
  expect(meanings()).toEqual([]);
  await row.click();
  await expect.poll(meanings).toContain("how much");
  expect(local.get(choiceKey)).toBe("on");
});

test("in a narrow and low desktop window both replies stand whole over the player, with the meanings on", async () => {
  await page.viewport(1024, 640);
  await mountApp("/phrases/how-much", { content: meantReplyCatalog });
  const cards = page.getByRole("button", { name: /^They may say/ });
  await expect.element(cards.nth(1)).toBeVisible();
  await expect.element(row).toHaveAttribute("aria-pressed", "true");
  const stage = row.element().closest("[data-ride-scroller]");
  if (stage === null) throw new Error("the switch stands outside the stage");
  await expect.poll(() => stage.scrollHeight - stage.clientHeight).toBe(0);
});

test("a desktop opens without the meanings when the Learner took them away before", async () => {
  await page.viewport(1280, 800);
  const local = new Map([[choiceKey, "off"]]);
  await mountApp(scan, { content: buildUpCatalog, local });
  await expect.element(row).toHaveAttribute("aria-pressed", "false");
  expect(meanings()).toEqual([]);
});

test("on a desktop a large reply shows its meanings, its card never does, and a line without them has no switch", async () => {
  await page.viewport(1280, 800);
  await mountApp(scan, { content: meantReplyCatalog });
  await expect.poll(meanings).toEqual(["scan", "pay", "can", "yes or no?", "polite word"]);
  const spoken = page.getByRole("list", { name: "Word meanings" });
  await expect.element(spoken.getByRole("listitem").first()).toHaveTextContent("sà-gɛɛn: scan");

  await userEvent.keyboard("1");
  await expect.poll(meanings).toEqual(["scan", "here", "can", "go ahead", "polite word"]);
  await expect.element(row).toHaveAttribute("aria-pressed", "true");
  await expect.element(spoken.getByRole("listitem").nth(1)).toHaveTextContent("dtrong-níi: here");

  const before = leftOfShow();
  await userEvent.keyboard("{Tab}");
  await expect.element(row).toHaveFocus();
  await userEvent.keyboard("2");
  await expect.element(row).not.toBeInTheDocument();
  await expect.poll(meanings).toEqual([]);
  expect(leftOfShow()).toBe(before);
  await expect.element(page.getByRole("button", { name: "Play: I only take cash." })).toHaveFocus();
  await userEvent.keyboard("w");
  expect(meanings()).toEqual([]);

  await userEvent.keyboard("1");
  await expect.poll(meanings).toEqual(["scan", "here", "can", "go ahead", "polite word"]);
});

test("the card gets the focus of the switch when the line that becomes large has no clip", async () => {
  await page.viewport(1280, 800);
  await mountApp(scan, { content: silentReplyCatalog });
  await expect.element(row).toBeVisible();
  await userEvent.keyboard("{Tab}");
  await expect.element(row).toHaveFocus();
  await userEvent.keyboard("2");
  await expect.element(row).not.toBeInTheDocument();
  await expect.element(page.getByRole("button", { name: /^You say/ })).toHaveFocus();
});

test("a large reply on the last step of a Build-up shows its meanings without a switch", async () => {
  await page.viewport(1280, 800);
  await mountApp("/phrases/build/can#4", { content: meantReplyCatalog });
  const reply = page.getByRole("button", { name: "They may say: You can scan right here." });
  await expect.element(reply).toBeVisible();
  await userEvent.keyboard("1");
  const spoken = page.getByRole("list", { name: "Word meanings" });
  await expect.element(spoken.getByRole("listitem").nth(1)).toHaveTextContent("dtrong-níi: here");
  await expect.element(row).not.toBeInTheDocument();
});

test.each([1024, 1280, 1920])(
  "in a window %i wide the switch stands first, and nothing touches or moves when a reply is large",
  async (width) => {
    await page.viewport(width, 800);
    await mountApp(scan, { content: meantReplyCatalog });
    const show = page.getByRole("button", { name: "Show to a local" });
    const save = page.getByRole("button", { name: "Save phrase" });
    await expect.element(row).toBeVisible();
    const places = [row, show, save].map((one) => one.element());
    const lefts = () => places.map((place) => boxOf(place).left);
    const before = lefts();
    expect(before).toEqual(before.toSorted((one, other) => one - other));

    await userEvent.keyboard("1");
    const label = page.getByRole("button", { name: "More" });
    await expect.element(label).toBeVisible();
    expect(lefts()).toEqual(before);
    await expect.element(save).not.toBeInTheDocument();
    expect(boxOf(label.element()).left - boxOf(show.element()).right).toBeGreaterThanOrEqual(16);
  },
);

test("on a phone a meaning is nearer to its own stroke than to the row of words below it", async () => {
  await page.viewport(320, 640);
  await mountApp("/phrases/eaten-yet", { content: buildUpCatalog });
  await more.click();
  await hears.click();
  await expect.element(words.getByRole("button").first()).toBeVisible();
  const boxes = words
    .getByRole("listitem")
    .elements()
    .map((one) => boxOf(one));
  const tops = [...new Set(boxes.map(({ top }) => Math.round(top)))];
  expect(tops.length).toBeGreaterThan(1);
  const meaning = words.getByRole("button").first().element().lastElementChild;
  const stroke = words.element().querySelector("svg");
  if (meaning === null || stroke === null) throw new Error("no word stands in the sheet");
  const toStroke = boxOf(meaning).top - boxOf(stroke).bottom;
  const toNextRow = (tops[1] ?? 0) - boxOf(meaning).bottom;
  expect(toNextRow).toBeGreaterThan(toStroke);
});

function meaningsIn(list: Element): readonly (string | null | undefined)[] {
  return [...list.querySelectorAll("button")].map((word) => word.lastElementChild?.textContent);
}

function meanings(): readonly (string | null)[] {
  return meaningsOnScreen().map((one) => one.textContent);
}

function meaningsOnScreen(): readonly Element[] {
  return [...document.querySelectorAll('[data-slot="word-meaning"]')].filter(isOnScreen);
}

/** The line that has the meanings. */
function meantLine(): Element {
  const line = meaningsOnScreen()[0]?.closest('[data-slot="tone-syllables"]');
  if (!line) throw new Error("no line shows its meanings");
  return line;
}

/** The phrases beside the open one stand ready outside of the screen. */
function isOnScreen(element: Element): boolean {
  const { left, right } = boxOf(element);
  return (
    element.checkVisibility({ visibilityProperty: true, opacityProperty: true }) &&
    right > 0 &&
    left < window.innerWidth
  );
}

function leftOfShow(): number {
  return boxOf(page.getByRole("button", { name: "Show to a local" }).element()).left;
}

function firstWord(): Element {
  const word = document.querySelector('[data-slot="stage-syllable"]');
  if (word === null) throw new Error("no word stands on the stage");
  return word;
}
