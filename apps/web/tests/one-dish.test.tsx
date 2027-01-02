import { expect, onTestFinished, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { learnNextKey } from "../src/features/lines/learn-next.ts";
import { where } from "../src/features/three-places/where.ts";
import { useAppPage, type MountedApp } from "./app-harness.tsx";
import { mountPlaces, wholeLibrary } from "./places-device.ts";
import { thaiHeldOut } from "./thai-held-out.ts";
import { expectTargets, expectTextInside, framesPassed, soundBegins } from "./screen-checks.ts";
import { forceText, resetText } from "./zoom-text.ts";

useAppPage("one-dish-test", [390, 844]);

const dishes = await wholeLibrary.listDishes();

test("rule 2: a dish has a page that begins with what somebody says", async () => {
  await mountPlaces(dish("pad-thai"));
  await expect.element(title("Pad Thai")).toBeVisible();
  const order = page.getByRole("region", { name: "Your order" });
  await expect.element(order.getByText("Pad thai with fresh shrimp.")).toBeVisible();
  await expect.element(page.getByRole("button", { name: /^Play: Pad thai with/ })).toBeEnabled();
  await expect.element(page.getByText("AI voice")).toBeVisible();
  expectTargets(document.body);
  expectTextInside(document.body);
});

test("rule 21: the sentence on allergies stands in full with each of the 30 dishes, and over the first one of Dishes", async () => {
  const app = await mountPlaces(where.dishes);
  await expect.element(title("Dishes")).toBeVisible();
  await expect.element(allergies()).toBeVisible();
  const first = document.querySelector("a[data-dish]");
  expect(comesBefore(allergies().element(), first)).toBe(true);
  for (const { slug } of dishes) {
    await openDish(app, slug);
    expect([slug, allergies().elements().length]).toEqual([slug, 1]);
  }
});

test.each([
  [360, 640, 1],
  [390, 844, 1],
  [390, 844, 1.5],
  [390, 844, 2],
] as const)(
  "rule 22: at %i x %i with text at %f the longest order of each dish stands clear of the keys",
  async (width, height, scale) => {
    await page.viewport(width, height);
    forceText(scale);
    onTestFinished(resetText);
    const app = await mountPlaces(where.dishes);
    const covered: string[] = [];
    for (const { slug } of dishes) {
      await openDish(app, slug);
      await chooseTheLongest(slug);
      covered.push(...wordsNotInSight(slug, scale >= 1.5));
    }
    expect(covered).toEqual([]);
  },
  20_000,
);

test("rule 22: with large text the page goes along with the ball, and no key covers a word anywhere", async () => {
  forceText(2);
  onTestFinished(resetText);
  const app = await mountPlaces(dish("pad-kra-pao"));
  const play = page.getByRole("button", { name: /^Play: Pad kra pao/ });
  await expect.element(play).toBeEnabled();
  await play.click();
  await soundBegins(app.audio);
  const last = wordsOfOrder().at(-1);
  app.audio.setClipTime({ position: 0.97, length: 1 });
  await expect.poll(() => isInWindow(last)).toBe(true);
  const staying = [...document.querySelectorAll("main *")].filter((element) =>
    ["fixed", "sticky"].includes(getComputedStyle(element).position),
  );
  expect(staying).toEqual([]);
});

test("rule 20: a dish has the same words at 100 and at 200 percent", async () => {
  await mountPlaces(dish("pad-thai"));
  await expect.element(title("Pad Thai")).toBeVisible();
  const usual = wordsOnPage();
  expect(usual).toContain("peanuts");
  forceText(2);
  onTestFinished(resetText);
  window.dispatchEvent(new Event("resize"));
  await expect.poll(() => document.querySelector("main > [data-slot=screen-footer]")).toBeNull();
  expect(wordsOnPage().toSorted()).toEqual(usual.toSorted());
});

test("the order can be swapped, and the large words, the sound and the line for a talk go with it", async () => {
  const local = new Map<string, string>();
  const app = await mountPlaces(dish("pad-kra-pao"), { local });
  await page.getByRole("button", { name: "Swap the minced pork" }).click();
  const choices = page.getByRole("list", { name: "Order it with" });
  await expect
    .element(choices.getByRole("button", { name: /^Minced pork/ }))
    .toHaveAttribute("aria-pressed", "true");
  await choices.getByRole("button", { name: /^Chicken/ }).click();
  await expect.element(choices).not.toBeInTheDocument();
  await expect.element(page.getByText("Pad kra pao with chicken.")).toBeVisible();
  await expect.element(page.getByRole("button", { name: "Swap the chicken" })).toHaveFocus();
  await page.getByRole("button", { name: "Play: Pad kra pao with chicken." }).click();
  await soundBegins(app.audio);
  await page.getByRole("button", { name: "Learn it next" }).click();
  await expect.element(page.getByText("Your next talk brings it.")).toBeVisible();
  expect(local.get(learnNextKey)).toContain("order-pad-kra-pao-chicken");
});

test("Show holds out the Thai of the order that is chosen", async () => {
  await mountPlaces(dish("pad-thai"));
  const show = page.getByRole("button", { name: "Show", exact: true });
  await show.click();
  await expect.poll(thaiHeldOut).toContain("ผัดไทยกุ้งสดครับ");
  await userEvent.keyboard("{Escape}");
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
  await expect.element(show).toHaveFocus();
});

test("what somebody says before and after only opens, so that the keys belong to the order alone", async () => {
  const app = await mountPlaces(dish("pad-thai"));
  const around = page.getByRole("region", { name: "Before and after" });
  await expect.element(around.getByRole("link", { name: "Not spicy, please." })).toBeVisible();
  expect(around.getByRole("button").elements()).toEqual([]);
  await around.getByRole("link", { name: "How much is this?" }).click();
  await expect.element(title("How much is this?")).toBeVisible();
  await page.getByRole("link", { name: "Back to Pad Thai" }).click();
  await expect.poll(app.address).toBe(dish("pad-thai"));
  await expect.element(around.getByRole("link", { name: "How much is this?" })).toHaveFocus();
});

test("rule 24: a dish leads back to Dishes, where its picture has the focus, and Dishes to Eat and drink", async () => {
  const app = await mountPlaces(where.dishes);
  await page.getByRole("link", { name: "Khao soi" }).click();
  await expect.element(title("Khao soi")).toBeVisible();
  await page.getByRole("link", { name: "Back to Dishes" }).click();
  await expect.poll(app.address).toBe(where.dishes);
  await expect.element(page.getByRole("link", { name: "Khao soi" })).toHaveFocus();
  await page.getByRole("link", { name: "Back to Eat and drink" }).click();
  await expect.element(title("Eat and drink")).toBeVisible();
});

async function openDish({ router }: MountedApp, slug: string): Promise<void> {
  await router.navigate({ to: where.dish, params: { slug } });
  await expect.poll(() => document.querySelector("main")?.dataset["slot"]).toBe("one-dish");
  await expect.poll(() => wordsOfOrder().length).toBeGreaterThan(0);
  await framesPassed();
}

/** Opens the order with the most letters, as somebody who swaps what is in the dish. */
async function chooseTheLongest(slug: string): Promise<void> {
  const swap = page.getByRole("button", { name: /^(Swap the|Order it another way)/ });
  if (swap.query() === null) return;
  const orders = (await wholeLibrary.getShortOrders(slug))?.orders ?? [];
  await swap.click();
  const list = page.getByRole("list", { name: "Order it with" });
  await expect.element(list).toBeVisible();
  const names = list.getByRole("button").elements();
  const longest = orders
    .filter(({ choice }) => names.some((name) => name.textContent?.startsWith(choice?.name ?? "")))
    .toSorted((one, other) => other.lines.male.syllables.length - one.lines.male.syllables.length)
    .at(0);
  if (longest?.choice === undefined) throw new Error(`no order of ${slug}`);
  await list.getByRole("button", { name: new RegExp(`^${longest.choice.name}`) }).click();
  await expect.element(list).not.toBeInTheDocument();
  await framesPassed();
}

/** The words of the order that the keys cover, or that lie outside the window of a page that does not scroll with them. */
function wordsNotInSight(slug: string, isLarge: boolean): readonly string[] {
  const keys = document.querySelector('[data-slot="screen-footer"]')?.getBoundingClientRect();
  if (keys === undefined) return [`${slug}: no keys`];
  return wordsOfOrder()
    .filter((word) => {
      const { top, bottom } = word.getBoundingClientRect();
      return bottom > keys.top || (!isLarge && top < 0);
    })
    .map((word) => `${slug}: ${word.textContent}`);
}

function wordsOfOrder(): readonly Element[] {
  return [...document.querySelectorAll('[data-slot="one-dish"] [data-slot="talk-word"]')];
}

function isInWindow(element: Element | undefined): boolean {
  const { top = -1, bottom = Infinity } = element?.getBoundingClientRect() ?? {};
  return top >= 0 && bottom <= window.innerHeight;
}

function wordsOnPage(): readonly string[] {
  return (document.querySelector("main")?.innerText ?? "").split(/\s+/).filter(Boolean);
}

function comesBefore(one: Element, other: Element | null): boolean {
  const order = other === null ? 0 : one.compareDocumentPosition(other);
  return (order & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
}

function allergies() {
  return page.getByText(
    "If you have a food allergy, or a food makes you ill, don't use this app to decide what is safe to eat.",
    { exact: false },
  );
}

function dish(slug: string): string {
  return where.dish.replace("$slug", slug);
}

function title(name: string) {
  return page.getByRole("heading", { level: 1, name, exact: true });
}
