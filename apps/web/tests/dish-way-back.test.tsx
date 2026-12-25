import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { frozenCatalog } from "./frozen-pack.ts";
import { manySetsCatalog } from "./word-set-library.ts";

const content = {
  ...manySetsCatalog,
  getDish: frozenCatalog.getDish,
  listDishes: frozenCatalog.listDishes,
};

useAppPage("dish-way-back-test", [390, 844]);

test.each([
  ["?list=words", "Back to Words", "/phrases/words"],
  ["", "Back to Food", "/food"],
  ["?list=saved", "Back to Food", "/food"],
])("on a phone, Back on /food/khao-soi%s is %s", async (search, name, address) => {
  const app = await mountApp(`/food/khao-soi${search}`, { content });
  await page.getByRole("link", { name, exact: true }).click();
  await expect.poll(app.address).toBe(address);
});

test("on a desktop, the arrow and Escape lead back to the search, also from the next dish", async () => {
  await page.viewport(1280, 800);
  const app = await mountApp("/food/khao-soi?list=words", { content });
  const back = page.getByRole("link", { name: "Back to Words", exact: true });
  await expect.element(back).toBeVisible();
  await userEvent.keyboard("{ArrowDown}");
  await expect.poll(app.address).toMatch(/^\/food\/(?!khao-soi).*\?list=words$/);
  await expect.element(back).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await expect.poll(app.address).toMatch(/^\/phrases\/words/);
});

test("on a desktop, Escape on a dish from the menu leads to Food", async () => {
  await page.viewport(1280, 800);
  const app = await mountApp("/food/khao-soi", { content });
  await expect.element(page.getByRole("link", { name: "Back to Food", exact: true })).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await expect.poll(app.address).toBe("/food");
});
