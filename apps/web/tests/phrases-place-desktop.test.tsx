import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { where } from "../src/features/three-places/where.ts";
import { useAppPage } from "./app-harness.tsx";
import { mountPlaces } from "./places-device.ts";
import { expectTargets, expectTextInside } from "./screen-checks.ts";

useAppPage("phrases-place-desktop-test", [1440, 900]);

test("the list stands beside the open place, and the arrows open the next one", async () => {
  const app = await mountPlaces(where.phrases, { learned: ["nice-and-quiet-here"] });
  await expect.element(onStage("Eat and drink")).toBeVisible();
  await expect.element(page.getByRole("link", { name: "Hotel and home, 1 yours" })).toBeVisible();
  await expect.element(page.getByRole("link", { name: "Settings" })).toBeVisible();
  await expect.element(page.getByText("Sign in")).toBeVisible();
  expectTargets(document.body);
  expectTextInside(document.body);
  await userEvent.keyboard("{ArrowDown}");
  await expect.element(onStage("Get around")).toBeVisible();
  expect(app.address()).toBe(where.place.replace("$id", "around"));
  await userEvent.keyboard("{ArrowUp}");
  await expect.element(onStage("Eat and drink")).toBeVisible();
  await userEvent.keyboard("{ArrowUp}");
  await expect.element(onStage("Saved")).toBeVisible();
});

test("rule 25: a letter in the field is only a letter, and no hint of a key is drawn", async () => {
  const app = await mountPlaces(where.phrases);
  await expect.element(onStage("Eat and drink")).toBeVisible();
  await userEvent.keyboard("/");
  const field = page.getByRole("searchbox");
  await expect.element(field).toHaveFocus();
  await expect.element(field).toHaveValue("");
  await userEvent.keyboard("w/1s ");
  await expect.element(field).toHaveValue("w/1s ");
  expect(app.address()).toBe(where.phrases);
  expect([...document.querySelectorAll("kbd")]).toEqual([]);
});

test("the first result opens on the stage while somebody types, and Enter goes into it", async () => {
  const app = await mountPlaces(where.phrases);
  await userEvent.keyboard("/");
  await userEvent.keyboard("bill");
  await expect.element(page.getByText("You say")).toBeVisible();
  const show = page.getByRole("button", { name: "Show in Thai: The bill, please." });
  await show.click();
  await expect.element(page.getByRole("dialog")).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
  await expect.element(show).toHaveFocus();
  await page.getByRole("searchbox").click();
  await userEvent.keyboard("{Enter}");
  await expect.poll(app.address).toMatch(/^\/phrases\/check-bill/);
  await page.getByRole("link", { name: "Back to Phrases" }).click();
  await expect.poll(app.address).toBe(where.phrases);
  await expect.element(page.getByRole("searchbox")).toHaveValue("bill");
});

test("rule 24: on a laptop a Topic, the words and Settings lead back to the place too", async () => {
  const buy = where.place.replace("$id", "buy");
  const app = await mountPlaces(buy);
  await page.getByRole("link", { name: /^Paying and shopping/ }).click();
  await expect.poll(app.address).toBe("/topics/shopping");
  await page.getByRole("link", { name: "Back to Buy and pay" }).click();
  await expect.poll(app.address).toBe(buy);
  await page.getByRole("link", { name: /^Everyday words/ }).click();
  await expect.poll(app.address).toBe("/phrases/words");
  await page.getByRole("link", { name: /^Back to/ }).click();
  await expect.poll(app.address).toBe(buy);
  await page.getByRole("link", { name: "Settings" }).click();
  await page.getByRole("link", { name: "Back to Phrases" }).click();
  await expect.poll(app.address).toBe(buy);
});

function onStage(name: string) {
  return page.getByRole("heading", { level: 2, name, exact: true });
}
