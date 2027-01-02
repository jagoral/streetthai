import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { where } from "../src/features/three-places/where.ts";
import { useAppPage } from "./app-harness.tsx";
import { oldLinks, phrase } from "./old-links.ts";
import { mountPlaces, withPass } from "./places-device.ts";
import { swipeToNext } from "./screen-checks.ts";

useAppPage("old-links-test", [360, 640]);

test.each(oldLinks)(
  "the old link $link opens its page, and Back leads to $leadsTo",
  async ({ link, title, back, leadsTo, isSaved }) => {
    const app = await mountPlaces(phrase(link), isSaved ? { saved: ["not-spicy"] } : {});
    await expect.element(heading(title)).toBeVisible();
    await wayBack(back).click();
    await expect.poll(app.address).toBe(leadsTo);
  },
);

test("two quick taps on Back to a Word Set lead there, and no farther", async () => {
  const app = await mountPlaces(phrase("how-much?set=numbers"));
  const back = wayBack("Numbers");
  await expect.element(back).toBeVisible();
  const link = back.element();
  if (!(link instanceof HTMLElement)) throw new Error("no way back");
  link.click();
  link.click();
  await expect.element(heading("Numbers")).toBeVisible();
  expect(app.address()).toBe("/phrases/words/numbers");
});

test("Back opens a Word Set where the Learner left it", async () => {
  const app = await mountPlaces("/phrases/words/numbers");
  await expect.element(heading("Numbers")).toBeVisible();
  const hasScrolled = new Promise((resolve) => {
    window.addEventListener("scroll", resolve, { once: true });
  });
  window.scrollTo(0, 300);
  await hasScrolled;
  await app.router.navigate({
    to: where.phrase,
    params: { id: "how-much" },
    search: { set: "numbers" },
  });
  await wayBack("Numbers").click();
  await expect.element(heading("Numbers")).toBeVisible();
  await expect.poll(() => window.scrollY).toBe(300);
});

test("a phrase that a Word Set opened stands alone, so a swipe leads nowhere", async () => {
  const app = await mountPlaces(phrase("how-much?set=numbers"));
  await expect.element(heading("How much is this?")).toBeVisible();
  swipeToNext();
  await expect.element(heading("How much is this?")).toBeVisible();
  expect(app.address()).toBe(phrase("how-much?set=numbers"));
});

test("the replies open in silence, and the phrase is one tap away", async () => {
  const app = await mountPlaces(phrase("not-spicy/replies"));
  await expect.element(heading("This dish isn't spicy.")).toBeVisible();
  expect(app.audio.started).toEqual([]);
  expect(page.getByRole("navigation").query()).toBeNull();
  await page.getByRole("button", { name: "Back to Not spicy, please" }).click();
  await expect.element(heading("Not spicy, please.")).toBeVisible();
  expect(app.audio.started).toHaveLength(1);
});

test("the replies of a phrase without any lead to the phrase, and keep the way back", async () => {
  const app = await mountPlaces(phrase("lets-go/replies?set=numbers"), withPass);
  await expect.poll(app.address).toBe(phrase("lets-go?set=numbers"));
  await expect.element(heading("Let's go!")).toBeVisible();
  await expect.element(wayBack("Numbers")).toBeVisible();
});

test("an older id of a phrase leads on to the one of today, with its replies and its way back", async () => {
  const app = await mountPlaces(phrase("medium-spicy/replies?set=numbers&from=topic"), withPass);
  await expect.poll(app.address).toBe(phrase("less-spicy/replies?set=numbers&from=topic"));
  await expect.element(wayBack("Numbers")).toBeVisible();
});

test("a locked phrase takes its way back along to the page of the Thailand Pass", async () => {
  const app = await mountPlaces(phrase("bill-in-a-restaurant?list=saved&simple=check-bill"));
  await expect
    .poll(app.address)
    .toBe("/plans?phrase=bill-in-a-restaurant&list=saved&simple=check-bill");
});

function heading(name: string) {
  return page.getByRole("heading", { level: 1, name, exact: true });
}

function wayBack(name: string) {
  return page.getByRole("link", { name: `Back to ${name}`, exact: true });
}
