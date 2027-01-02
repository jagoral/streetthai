import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { placesKey } from "../src/features/topics/places.ts";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { note, notedCatalog } from "./good-to-know-library.ts";
import { key, phrase, rowTo, wayBack } from "./one-phrase-page.ts";
import { mountPlaces, wholeLibrary } from "./places-device.ts";
import { expectTargets, expectTextInside, settle } from "./screen-checks.ts";

useAppPage("one-phrase-rows-test", [360, 640]);

test("“You can also say” opens the longer phrase in silence, and Back leads to its row", async () => {
  const app = await mountPlaces(phrase("thank-you"));
  const row = rowTo(/^You can also say Thank you so much\./);
  await row.click();
  await expect.element(heading("Thank you so much.")).toBeVisible();
  expect(app.address()).toBe(phrase("thank-you-so-much"));
  expect(app.audio.started).toEqual([]);
  await wayBack("Thank you.").click();
  await expect.element(heading("Thank you.")).toBeVisible();
  await expect.element(row).toHaveFocus();
});

test("a longer phrase that needs the Thailand Pass has a lock and leads there", async () => {
  const app = await mountPlaces(phrase("check-bill"));
  const row = rowTo(/^You can also say .* Needs the Thailand Pass\.$/);
  await expect.element(row).toBeVisible();
  await row.click();
  await expect.poll(app.address).toBe("/plans?phrase=bill-in-a-restaurant");
});

test("the price leads to the numbers, whose Back leads to the row, and no other phrase has that row", async () => {
  const app = await mountPlaces(phrase("how-much"));
  const row = rowTo(/^To understand the price Numbers/);
  await row.click();
  await expect.element(heading("Numbers")).toBeVisible();
  await wayBack("How much is this?").click();
  await expect.element(row).toHaveFocus();
  await app.router.navigate({ to: phrase("not-spicy") });
  await expect.element(heading("Not spicy, please.")).toBeVisible();
  await expect.element(row).not.toBeInTheDocument();
});

test("a phrase with a Build-up leads through its steps and back, and has a tick once it was done", async () => {
  const end = wholeLibrary.topics
    .filter(({ access }) => access === "free")
    .flatMap(({ scenes }) => scenes.flatMap(({ buildUps }) => buildUps))
    .at(0)?.phrase;
  if (end === undefined) throw new Error("no free phrase has a Build-up");
  const app = await mountPlaces(phrase(end.id));
  const row = rowTo(/^Learn it in \d+ steps$/);
  await row.click();
  await expect.poll(app.address).toMatch(/^\/phrases\/build\//);
  await wayBack(end.meaning).click();
  await expect.element(row).toHaveFocus();
  await app.close();
  const built = JSON.stringify({ opened: [], recent: [], built: [end.id] });
  await mountPlaces(phrase(end.id), { local: new Map([[placesKey, built]]) });
  await expect.element(rowTo(/^Learn it in \d+ steps Done$/)).toBeVisible();
});

test("“Good to know” opens its note in silence, and Close and Escape give the focus back", async () => {
  const app = await mountApp(phrase("how-much"), { content: notedCatalog });
  const row = key(`Good to know: ${note.title}`);
  const sheet = page.getByRole("dialog", { name: note.title });
  await row.click();
  await expect.element(sheet.getByText(/small sign/)).toBeVisible();
  await settle(sheet.element());
  expectTargets(sheet.element());
  expectTextInside(sheet.element());
  await sheet.getByRole("button", { name: "Close" }).click();
  await expect.element(row).toHaveFocus();
  await userEvent.keyboard("{Enter}");
  await expect.element(sheet).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await expect.element(sheet).not.toBeInTheDocument();
  await expect.element(row).toHaveFocus();
  expect(app.audio.started).toEqual([]);
  await app.router.navigate({ to: phrase("takeaway") });
  await expect.element(heading("I'll take it to go, please.")).toBeVisible();
  await expect.element(row).not.toBeInTheDocument();
});

function heading(name: string) {
  return page.getByRole("heading", { level: 1, name, exact: true });
}
