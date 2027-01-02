import { expect, onTestFinished, test } from "vitest";
import { page } from "vitest/browser";
import { learnNextKey } from "../src/features/lines/learn-next.ts";
import { where } from "../src/features/three-places/where.ts";
import { useAppPage } from "./app-harness.tsx";
import { mountPlaces, wholeLibrary, withPass } from "./places-device.ts";
import { boxOf, expectTargets, expectTextInside, soundBegins } from "./screen-checks.ts";
import { forceText, resetText } from "./zoom-text.ts";

useAppPage("one-topic-test", [390, 844]);

test("rule 4: after one talk a Topic has the taught line on top, which plays, and 21 more lines and not 22", async () => {
  const before = await mountPlaces(topic("street-food"));
  await expect.element(heading("22 more lines to hear and to show")).toBeVisible();
  await expect.element(heading("Yours already")).not.toBeInTheDocument();
  await before.close();

  const app = await mountPlaces(topic("street-food"), { taught: ["iced-coffee"] });
  await expect.element(heading("21 more lines to hear and to show")).toBeVisible();
  const yours = page.getByRole("region", { name: "Yours already" });
  await yours.getByRole("button", { name: "Play: One iced coffee, please." }).click();
  await soundBegins(app.audio);
  await expect.element(yours.getByRole("button", { name: /^Show in Thai/ })).toBeVisible();
  expect(page.getByText("One iced coffee, please.").elements()).toHaveLength(1);
});

test("a locked Topic can be read whole, with one lock for each group, and says once what the Pass costs", async () => {
  await mountPlaces(topic("street-food"));
  await expect.element(heading("22 more lines to hear and to show")).toBeVisible();
  await expect
    .element(
      page.getByText(
        "With the Thailand Pass: $9.99 a month, the first 7 days are free. Your daily talk is always free.",
      ),
    )
    .toBeVisible();
  const scenes = wholeLibrary.topics.find(({ id }) => id === "street-food")?.scenes ?? [];
  for (const { title, phrases } of scenes) {
    const group = page.getByRole("region", { name: title });
    expect(locksIn(group.element())).toBe(1);
    for (const { meaning } of phrases)
      expect(group.getByText(meaning, { exact: true }).elements()).toHaveLength(1);
  }
  expect(document.querySelectorAll('main [data-slot="sounds-in-row"]')).toHaveLength(0);
  await expect
    .element(page.getByRole("link", { name: "See the Thailand Pass" }))
    .toHaveAttribute("href", "/plans?topic=street-food");
  await expect
    .element(page.getByRole("link", { name: "I can eat spicy food. Locked." }))
    .toHaveAttribute("href", "/plans?phrase=can-eat-spicy");
  expectTargets(document.body);
  expectTextInside(document.body);
});

test("the order of a dish is free on the page of that dish, and leads there and back", async () => {
  const app = await mountPlaces(topic("street-food"));
  const order = page.getByRole("link", { name: "One pad thai, please. Order it free in Dishes" });
  await order.click();
  await expect.poll(app.address).toBe(where.dish.replace("$slug", "pad-thai"));
  await page.getByRole("link", { name: "Back to Street food and drinks" }).click();
  await expect.poll(app.address).toBe(topic("street-food"));
  await expect.element(order).toHaveFocus();
});

test("with the Thailand Pass every line plays, and nothing has a lock or a price", async () => {
  await mountPlaces(topic("street-food"), { ...withPass, taught: ["iced-coffee"] });
  await expect.element(page.getByText("1 of 23 phrases so far")).toBeVisible();
  await expect.poll(() => document.querySelectorAll('[data-slot="line-row"]').length).toBe(23);
  expect(locksIn(page.getByRole("main").element())).toBe(0);
  expect(document.body.innerText).not.toMatch(/\$|Thailand Pass/);
});

test("rule 16: Learn these lines next brings the new lines in their order behind one taken by itself, and Undo takes only them out", async () => {
  const taken = { version: 1, taken: ["how-much"], behind: [] };
  const local = new Map([[learnNextKey, JSON.stringify(taken)]]);
  await mountPlaces(topic("first-days"), { local, learned: ["not-spicy"] });
  const learn = page.getByRole("button", { name: "Learn these lines next" });
  await learn.click();
  await expect.element(page.getByText("Your next talks bring them.")).toBeVisible();
  const undo = page.getByRole("button", { name: "Undo: learn these lines next" });
  await expect.element(undo).toHaveFocus();
  const lines = wholeLibrary.topics
    .find(({ id }) => id === "first-days")
    ?.scenes.flatMap(({ phrases }) => phrases.map(({ id }) => id))
    .filter((id) => id !== "not-spicy");
  const inList = (local.get(learnNextKey) ?? "").match(/[a-z]+(?:-[a-z]+)+/g);
  expect(inList).toEqual(["how-much", ...(lines ?? []).filter((id) => id.includes("-"))]);
  await undo.click();
  await expect.element(learn).toHaveFocus();
  expect(local.get(learnNextKey)).toContain("how-much");
  expect(local.get(learnNextKey)).not.toContain("no-chili");
});

test("the button stays at the thumb over the whole Topic, and with large text it stands in the page", async () => {
  await mountPlaces(topic("first-days"));
  const learn = page.getByRole("button", { name: "Learn these lines next" });
  await expect.element(learn).toBeVisible();
  const place = boxOf(learn.element());
  expect(place.bottom).toBeLessThanOrEqual(window.innerHeight);
  window.scrollTo({ top: 600, behavior: "instant" });
  expect(boxOf(learn.element())).toEqual(place);
  forceText(2);
  onTestFinished(resetText);
  window.dispatchEvent(new Event("resize"));
  await expect.poll(() => document.querySelector("main > [data-slot=screen-footer]")).toBeNull();
  await expect.element(learn).toBeInTheDocument();
});

test("the Topic about health has the lines that call for help on top, free and without a lock", async () => {
  await mountPlaces(topic("health"));
  const help = page.getByRole("region", { name: "Call for help" });
  await expect.element(help.getByText("These phrases are free.")).toBeVisible();
  await expect.poll(() => help.getByRole("button", { name: /^Play/ }).elements().length).toBe(4);
  await expect
    .element(help.getByRole("button", { name: "Play: Please call an ambulance!" }))
    .toBeEnabled();
});

test("rule 24: a Topic leads back to its place, and a line of it to the Topic", async () => {
  const app = await mountPlaces(topic("first-days"));
  await page.getByRole("link", { name: "We'll eat here. Open" }).click();
  await expect.poll(app.address).toBe(`${where.phrase.replace("$id", "eat-here")}?list=topic`);
  await page.getByRole("link", { name: "Back to First days" }).click();
  await expect.poll(app.address).toBe(topic("first-days"));
  await expect.element(page.getByRole("link", { name: "We'll eat here. Open" })).toHaveFocus();
  await page.getByRole("link", { name: "Back to Phrases" }).click();
  await expect.poll(app.address).toBe(where.phrases);
});

/** The only sign here with a box in it. */
function locksIn(part: Element): number {
  return part.querySelectorAll("svg rect").length;
}

function topic(id: string): string {
  return where.topic.replace("$id", id);
}

function heading(name: string) {
  return page.getByRole("heading", { name, exact: true });
}
