import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { where } from "../src/features/three-places/where.ts";
import { useAppPage } from "./app-harness.tsx";
import { mountPlaces } from "./places-device.ts";
import { expectTargets, expectTextInside, soundBegins } from "./screen-checks.ts";
import { thaiHeldOut } from "./thai-held-out.ts";

useAppPage("one-page-desktop-test", [1440, 900]);

test("a phrase stands beside the lines of its place, with its keys right under it", async () => {
  await mountPlaces(phrase("not-spicy"), { learned: ["how-much", "not-spicy"] });
  await expect.element(onStage("Not spicy, please.")).toBeVisible();
  const row = page.getByRole("link", { name: /^Not spicy, please\., open/ });
  await expect.element(row).toHaveAttribute("aria-current", "page");
  for (const name of ["Your lines", "If you didn't catch it", "At the table"])
    await expect.element(page.getByRole("heading", { level: 2, name })).toBeVisible();
  const keys = page.getByRole("region", { name: "Player" });
  expect(namesIn(keys.element())).toEqual([
    "Play: Not spicy, please.",
    "Show",
    "Slower",
    "Save phrase",
  ]);
  expectTargets(keys.element());
  expectTextInside(document.body);
});

test("Space plays, W turns the meanings, 1 and 2 play the answers", async () => {
  const app = await mountPlaces(phrase("not-spicy"));
  const play = key("Play: Not spicy, please.");
  await expect.element(play).toBeVisible();
  await userEvent.keyboard(" ");
  await expect.element(play).toHaveAttribute("aria-pressed", "true");
  await soundBegins(app.audio);
  await userEvent.keyboard("1");
  await expect.element(key("Play: This dish isn't spicy.")).toHaveAttribute("aria-pressed", "true");
  await expect.element(play).toHaveAttribute("aria-pressed", "false");
  await userEvent.keyboard("2");
  await expect
    .element(key("Play: No chili at all, right?"))
    .toHaveAttribute("aria-pressed", "true");
  expect(meanings()).toBeGreaterThan(0);
  await userEvent.keyboard("w");
  await expect.poll(meanings).toBe(0);
  await userEvent.keyboard("W");
  await expect.poll(meanings).toBeGreaterThan(0);
});

test("Space on Save saves, and does not play", async () => {
  const app = await mountPlaces(phrase("not-spicy"));
  const save = key("Save phrase");
  await expect.element(save).toHaveAttribute("aria-pressed", "false");
  save.element().focus();
  await userEvent.keyboard(" ");
  await expect.element(save).toHaveAttribute("aria-pressed", "true");
  expect(app.audio.started).toEqual([]);
});

test("rule 24: the arrows open the lines beside it, Escape goes back to where one came from, and / to the search", async () => {
  const app = await mountPlaces(`${where.lines}?show=learned`, {
    learned: ["not-spicy", "how-much"],
  });
  await page.getByRole("link", { name: "Not spicy, please. Open" }).click();
  await expect.element(onStage("Not spicy, please.")).toBeVisible();
  await userEvent.keyboard("{ArrowDown}");
  await expect.element(onStage("How much is this?")).toBeVisible();
  await userEvent.keyboard("{ArrowDown}");
  expect(app.address()).toBe(`${phrase("how-much")}?list=learned`);
  await userEvent.keyboard("{Escape}");
  await expect.poll(app.address).toBe(`${where.lines}?show=learned`);

  await page.getByRole("link", { name: "Not spicy, please. Open" }).click();
  await expect.element(onStage("Not spicy, please.")).toBeVisible();
  await userEvent.keyboard("/");
  await expect.element(page.getByRole("searchbox")).toHaveFocus();
  await expect.element(page.getByRole("searchbox")).toHaveValue("");
});

test("a click on another line opens it and plays it", async () => {
  const app = await mountPlaces(phrase("not-spicy"));
  await page.getByRole("link", { name: /^No chili, please\./ }).click();
  await expect.element(onStage("No chili, please.")).toBeVisible();
  await soundBegins(app.audio);
  await expect.element(key("Play: No chili, please.")).toHaveAttribute("aria-pressed", "true");
});

test("rule 25: in the search field the keys of a line are letters, and no hint is drawn", async () => {
  const app = await mountPlaces(where.topic.replace("$id", "first-days"));
  await expect.element(onStage("First days")).toBeVisible();
  expect(hints()).toEqual(["Esc"]);
  await userEvent.keyboard("/");
  await userEvent.keyboard("w 12/");
  await expect.element(page.getByRole("searchbox")).toHaveValue("w 12/");
  expect(hints()).toEqual([]);
  expect(app.audio.started).toEqual([]);
});

test("rule 24: a Topic stands beside the places, and Escape goes back to the one it belongs to", async () => {
  const app = await mountPlaces(where.topic.replace("$id", "street-food"));
  await expect.element(onStage("Street food and drinks")).toBeVisible();
  await expect
    .element(page.getByRole("link", { name: "Eat and drink", exact: true }))
    .toHaveAttribute("aria-current", "true");
  await userEvent.keyboard("{Escape}");
  await expect.poll(app.address).toBe(where.place.replace("$id", "eat"));
});

test("a dish stands beside all dishes, with its order, the sentence on allergies and the swap", async () => {
  const app = await mountPlaces(where.dish.replace("$slug", "pad-kra-pao"));
  await expect.element(onStage("Pad kra pao")).toBeVisible();
  await expect
    .element(page.getByText("If you have a food allergy", { exact: false }))
    .toBeVisible();
  await key("Swap the minced pork").click();
  await page.getByRole("button", { name: /^Chicken/ }).click();
  await expect.element(page.getByText("Pad kra pao with chicken.")).toBeVisible();
  await key("Show").click();
  await expect.poll(thaiHeldOut).toContain("กะเพราไก่ครับ");
  await userEvent.keyboard("{Escape}");
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
  expectTextInside(document.body);
  document.querySelector<HTMLElement>("main a[data-open]")?.focus();
  await userEvent.keyboard("{ArrowDown}");
  await expect.element(onStage("Khao man gai")).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await expect.poll(app.address).toBe(where.dishes);
});

test("a low and narrow laptop window shows everything by scrolling", async () => {
  await page.viewport(1024, 600);
  await mountPlaces(phrase("bottle-of-water"));
  await expect.element(page.getByRole("region", { name: "Player" })).toBeVisible();
  expectTextInside(document.body);
});

function namesIn(part: Element): readonly (string | null)[] {
  return [...part.querySelectorAll("button")].map((one) => one.ariaLabel ?? one.textContent);
}

function hints(): readonly (string | null)[] {
  return [...document.querySelectorAll("kbd")]
    .filter((hint) => hint.checkVisibility())
    .map((hint) => hint.textContent);
}

function meanings(): number {
  return document.querySelectorAll('[data-slot="word-meaning"]').length;
}

function phrase(id: string): string {
  return where.phrase.replace("$id", id);
}

function key(name: string) {
  return page.getByRole("button", { name, exact: true });
}

function onStage(name: string) {
  return page.getByRole("heading", { level: 2, name, exact: true });
}
