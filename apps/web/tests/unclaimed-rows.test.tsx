import { expect, onTestFinished, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import type { UnclaimedQuestion } from "../src/sync/unclaimed.ts";
import { daysAfter } from "./billing-harness.ts";
import {
  expectNoHorizontalOverflow,
  expectOnTop,
  expectReadable,
  expectTargets,
  settle,
  type PageSize,
} from "./screen-checks.ts";
import { resetZoom, zoomText } from "./zoom-text.ts";
import { mountSettings, row, useSettingsPage } from "./settings-harness.tsx";

useSettingsPage("streetthai-unclaimed-rows");

const phone: PageSize = [390, 844];
const meaningOf = (id: string) => ({ hello: "Hello", bye: "Goodbye" })[id];
const ids = ["hello", "bye", ...Array.from({ length: 10 }, (_, index) => `phrase-${index}`)];
const rows = page.getByRole("button", { name: / without an account/ });
const question = page.getByRole("dialog", { name: "Are these phrases yours?" });

async function openSettings([width, height]: PageSize, counts: readonly (readonly number[])[]) {
  await page.viewport(width, height);
  const calls: string[] = [];
  const say = (what: string) => async () => void calls.push(what);
  const all: readonly UnclaimedQuestion[] = counts.map(([opened = 0, saved = 0]) => ({
    found: { opened, saved, phrases: ids.slice(0, Math.max(opened, saved)) },
    account: "ann@example.com",
    yes: say("yes"),
    no: say("no"),
  }));
  const unclaimed = {
    look: async () => all,
    loadAnew: () => void calls.push("load anew"),
    meaningOf,
  };
  await mountSettings({ passUntil: daysAfter(62), unclaimed });
  await expect.element(page.getByRole("heading", { name: "Settings", level: 1 })).toBeVisible();
  return calls;
}

test.each([
  ["a phone", phone, "phone"],
  ["a narrow phone", [320, 640], "phone"],
  ["a laptop", [1280, 800], "device"],
] as const)("on %s the row says what is there and opens the question", async (_, size, device) => {
  await openSettings(size, [[12, 3]]);
  await expect
    .element(row("12 phrases without an account If they are yours, add them to your account."))
    .toBeVisible();
  await expect.element(page.getByRole("region", { name: `Also on this ${device}` })).toBeVisible();
  expectNoHorizontalOverflow(rows.element());
  await rows.click();
  await expect.element(question).toBeVisible();
  await settle(question.element());
  expect(question.element().textContent).not.toContain("Settings");
  expectNoHorizontalOverflow(question.element());
  expectTargets(question.element());
  expectReadable(question.element());
});

test.each([
  ["a phone", phone],
  ["a laptop", [1280, 800]],
] as const)(
  "on %s the row and the question are whole in the dark with text at 200%%",
  async (_, size) => {
    document.documentElement.classList.add("dark");
    onTestFinished(async () => {
      document.documentElement.classList.remove("dark");
      await resetZoom();
    });
    await openSettings(size, [[12, 3]]);
    await zoomText(2);
    await expect.element(rows).toBeVisible();
    expectNoHorizontalOverflow(rows.element());
    expectReadable(rows.element());
    await rows.click();
    await expect.element(question).toBeVisible();
    await settle(question.element());
    expectNoHorizontalOverflow(question.element());
    expectReadable(question.element());
    const no = page.getByRole("button", { name: "No, they are not mine" });
    no.element().scrollIntoView({ block: "nearest" });
    await expectOnTop(no);
  },
);

test("a yes there adds the phrases and loads the app anew", async () => {
  const calls = await openSettings(phone, [[12, 3]]);
  await rows.click();
  await page.getByRole("button", { name: "Yes, they are mine" }).click();
  expect(calls, "nothing before the second tap").toEqual([]);
  await page.getByRole("button", { name: "Put them into my account" }).click();
  expect(calls).toEqual(["yes", "load anew"]);
});

test("closed there, an earlier no stays, and the focus goes back to the row", async () => {
  const calls = await openSettings(phone, [[12, 3]]);
  await rows.click();
  await expect.element(question).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await expect.element(question).not.toBeInTheDocument();
  await expect.element(rows).toHaveFocus();
  expect(calls).toEqual([]);
});

test("each progress has its row, and without any there is none", async () => {
  await openSettings(phone, [
    [2, 0],
    [0, 4],
  ]);
  await expect
    .element(row("2 phrases without an account If they are yours, add them to your account."))
    .toBeVisible();
  await expect
    .element(row("4 phrases without an account If they are yours, add them to your account."))
    .toBeVisible();
});

const nameAlone: UnclaimedQuestion = {
  found: { opened: 0, saved: 0, phrases: [], isOnlyAboutThem: true },
  account: "ann@example.com",
  yes: async () => {},
  no: async () => {},
};

test.each([
  ["such progress", []],
  ["more than a name", [nameAlone]],
] as const)("without %s Settings has no row", async (_, all) => {
  const looks: string[] = [];
  await page.viewport(...phone);
  await mountSettings({
    passUntil: daysAfter(62),
    unclaimed: { look: async () => (looks.push("looked"), all), loadAnew: () => {}, meaningOf },
  });
  await expect.poll(() => looks).toEqual(["looked"]);
  await expect.element(rows).not.toBeInTheDocument();
});
