import { phrasePlaces } from "@streetthai/content/phrase-places";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { where } from "../src/features/three-places/where.ts";
import { useAppPage } from "./app-harness.tsx";
import { mountPlaces } from "./places-device.ts";

useAppPage("places-ways-back-test", [390, 844]);
import { firstQuestion } from "../src/features/today/new-here.ts";

const addresses = [
  [where.today, firstQuestion],
  [where.days, "My days"],
  [where.phrases, "Phrases"],
  [where.practise, "Listen and practise"],
  [where.lines, "Your lines"],
  [`${where.lines}?show=saved`, "Your lines"],
  [`${where.lines}?show=learned`, "Your lines"],
  [`${where.lines}?show=nonsense`, "Your lines"],
  [where.phrase.replace("$id", "not-spicy"), "Not spicy, please."],
  [where.dishes, "Dishes"],
  [where.dish.replace("$slug", "pad-thai"), "Pad Thai"],
  [where.topic.replace("$id", "street-food"), "Street food and drinks"],
  [where.topic.replace("$id", "first-days"), "First days"],
  ...phrasePlaces
    .filter(({ id }) => id !== "words")
    .map((place) => [where.place.replace("$id", place.id), place.title] as const),
] as const;

test.each(addresses)("rule 2: %s has a page called %s", async (address, name) => {
  await mountPlaces(address);
  await expect.element(title(name)).toBeVisible();
  expect(page.getByRole("heading", { level: 1 }).elements()).toHaveLength(1);
});

test("rule 24: Your lines leads back to Phrases or to My days, where it was opened", async () => {
  const app = await mountPlaces(where.phrases, {
    learned: ["not-spicy", "how-much", "check-bill"],
  });
  await page.getByRole("link", { name: /^Learned/ }).click();
  await expect.element(title("Your lines")).toBeVisible();
  await page.getByRole("link", { name: /^Saved/ }).click();
  await expect.poll(app.address).toBe(`${where.lines}?show=saved`);
  await page.getByRole("link", { name: "Back to Phrases" }).click();
  await expect.poll(app.address).toBe(where.phrases);

  await app.router.navigate({
    to: where.lines,
    search: { show: "learned" },
    state: { cameFrom: { name: "My days", href: where.days } },
  });
  await page.getByRole("link", { name: "Back to My days" }).click();
  await expect.element(title("My days")).toBeVisible();
  expect(app.address()).toBe(where.days);
});

test("rule 24: a phrase leads back to the list that opened it, and that list to Phrases", async () => {
  const app = await mountPlaces(where.phrases, {
    learned: ["not-spicy", "how-much", "check-bill"],
  });
  await page.getByRole("link", { name: /^Learned/ }).click();
  await page.getByRole("link", { name: "The bill, please. Open" }).click();
  await expect.poll(app.address).toBe(`${where.phrase.replace("$id", "check-bill")}?list=learned`);
  await page.getByRole("link", { name: "Back to Your lines" }).click();
  await expect.poll(app.address).toBe(`${where.lines}?show=learned`);
  await page.getByRole("link", { name: "Back to Phrases" }).click();
  await expect.poll(app.address).toBe(where.phrases);
});

test("rule 24: the dishes and a dish lead back to Eat and drink, where they were opened", async () => {
  const app = await mountPlaces(where.place.replace("$id", "eat"));
  await page.getByRole("link", { name: "All 30 dishes" }).click();
  await expect.element(title("Dishes")).toBeVisible();
  await page.getByRole("link", { name: "Back to Eat and drink" }).click();
  await expect.element(title("Eat and drink")).toBeVisible();
  await page.getByRole("link", { name: "Som tam" }).click();
  await expect.element(title("Som tam")).toBeVisible();
  await page.getByRole("link", { name: "Back to Eat and drink" }).click();
  await expect.poll(app.address).toBe(where.place.replace("$id", "eat"));
});

test("rule 24: a Topic, a phrase in it, a Word Set and an exercise lead back to their place", async () => {
  const buy = where.place.replace("$id", "buy");
  const app = await mountPlaces(buy);
  await page.getByRole("link", { name: /^Paying and shopping/ }).click();
  await expect.poll(app.address).toBe(where.topic.replace("$id", "shopping"));
  await page.getByRole("link", { name: "Back to Buy and pay" }).click();
  await expect.poll(app.address).toBe(buy);
  await page.getByRole("link", { name: /^Listen to prices/ }).click();
  await expect.poll(app.address).toBe("/prices");
  await page.getByRole("link", { name: "Close" }).click();
  await expect.poll(app.address).toBe(buy);
});

test("rule 24: the gear opens Settings, which leads back to the place by its name", async () => {
  const app = await mountPlaces(where.days);
  await page.getByRole("link", { name: "Settings" }).click();
  await expect.element(title("Settings")).toBeVisible();
  await expect.element(barOfToday()).not.toBeVisible();
  await page.getByRole("link", { name: "Help", exact: false }).first().click();
  await page.getByRole("link", { name: "Back to Settings" }).click();
  await page.getByRole("link", { name: "Back to My days" }).click();
  await expect.poll(app.address).toBe(where.days);
  await expect.element(page.getByRole("link", { name: "Settings" })).toHaveFocus();
});

test("who never saw the three places has no way back to them, and the bar of today", async () => {
  const app = await mountPlaces("/phrases");
  await page.getByRole("link", { name: /^First words/ }).click();
  await expect.element(page.getByRole("link", { name: "Back to Phrases" })).toBeVisible();
  await page.getByRole("link", { name: "Back to Phrases" }).click();
  await expect.poll(app.address).toBe("/phrases");
  await page.getByRole("link", { name: "Settings" }).click();
  await expect.element(title("Settings")).toBeVisible();
  await expect.element(barOfToday()).toBeVisible();
  await expect.element(page.getByRole("link", { name: /^Back to/ })).not.toBeInTheDocument();
});

function barOfToday() {
  return page.getByRole("navigation", { name: "Main", includeHidden: true }).last();
}

function title(name: string) {
  return page.getByRole("heading", { level: 1, name, exact: true });
}
