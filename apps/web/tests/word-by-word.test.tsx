import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { mountApp, useAppPage, type AppSetup } from "./app-harness.tsx";
import { daysAfter, learner } from "./billing-harness.ts";
import { buildUpCatalog, meantCard, meantReplyCatalog } from "./build-up-library.ts";
import { boxOf } from "./screen-checks.ts";

useAppPage("streetthai-word-by-word-test");

const withPass: AppSetup = {
  signedInAs: learner,
  serve: (server) => server.passUntil(daysAfter(30)),
};
const scan = "/phrases/pay-by-scan";

const row = page.getByRole("button", { name: "Word meanings" });
const hears = page.getByRole("button", { name: "Hear each word" });

const more = page.getByRole("button", { name: "More" });
const words = page.getByRole("list", { name: /^(?:Hear each word$|You say: )/ });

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
