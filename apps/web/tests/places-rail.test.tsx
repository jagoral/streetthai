import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { where } from "../src/features/three-places/where.ts";
import { useAppPage, type MountedApp } from "./app-harness.tsx";
import { mountPlaces, withPass } from "./places-device.ts";

useAppPage("places-rail-test", [1440, 900]);

const practise = { name: "Listen and practise", href: where.practise };

const pagesThatStay = [
  ["/phrases/words", {}, "Phrases"],
  ["/phrases/words/thai-dishes", {}, "Phrases"],
  ["/phrases/build/speak", {}, "Phrases"],
  ["/prices", {}, "Phrases"],
  ["/answers", {}, "Phrases"],
  ["/stall", {}, "Phrases"],
  ["/plans", { topic: "street-food" }, "Phrases"],
  ["/plans", { set: "common-foods" }, "Phrases"],
  ["/plans", {}, "Settings"],
  ["/settings", {}, "Settings"],
  ["/settings/help", {}, "Settings"],
] as const;

test.each(pagesThatStay)(
  "%s %o has the rail of the three places for somebody who comes from them, and marks %s",
  async (to, search, marked) => {
    const app = await mountPlaces(where.practise);
    await open(app, to, search);
    await expect.poll(rail).toEqual(["Today", "My days", "Phrases", "Sign in", "Settings"]);
    await expect.poll(markedInRail).toEqual([marked]);
    expect(linksOfRail()).toEqual([
      where.today,
      where.today,
      where.days,
      where.phrases,
      "/settings",
    ]);
  },
);

test("Settings opened from Words leads back to Words, and that one to where it was opened", async () => {
  const app = await mountPlaces(where.practise);
  await open(app, "/phrases/words");
  await page.getByRole("link", { name: "Settings" }).dblClick();
  await expect.poll(app.address).toBe("/settings");
  await page.getByRole("link", { name: "Settings" }).click();
  await page.getByRole("link", { name: "Back to Phrases" }).click();
  await expect.poll(app.address).toBe("/phrases/words");
  await page.getByRole("link", { name: "Back to Listen and practise" }).click();
  await expect.poll(app.address).toBe(where.practise);
});

test("Account in the rail of My days knows the way back", async () => {
  const app = await mountPlaces(where.days, withPass);
  await page.getByRole("link", { name: "Account" }).click();
  await expect.poll(app.address).toBe("/settings/account");
  expect(app.router.state.location.state.cameFrom).toEqual({ name: "My days", href: where.days });
});

test("Listen to answers leads on to Today for somebody who comes from the three places", async () => {
  const app = await mountPlaces(where.practise);
  await open(app, "/answers");
  await expect
    .element(page.getByRole("link", { name: /^Go to Today/ }))
    .toHaveAttribute("href", where.today);
});

test("Back leads to the list that opened the phrase this time, and not to an earlier one", async () => {
  const app = await mountPlaces(where.practise);
  await open(app, "/phrases/how-much");
  await expect
    .element(page.getByRole("link", { name: "Back to Listen and practise" }))
    .toBeVisible();
  await app.router.navigate({ to: "/phrases/words/$id", params: { id: "numbers" } });
  await app.router.navigate({
    to: where.phrase,
    params: { id: "how-much" },
    search: { set: "numbers" },
  });
  await expect.element(page.getByRole("link", { name: "Back to Numbers" })).toBeVisible();
});

test("Settings opened from a page that is not here leads back to Today", async () => {
  const app = await mountPlaces(where.today);
  app.router.history.push("/nothing");
  await expect
    .element(page.getByRole("heading", { level: 1, name: "This page isn't here" }))
    .toBeVisible();
  await page.getByRole("link", { name: "Settings" }).click();
  await expect.poll(app.address).toBe("/settings");
  await expect
    .element(page.getByRole("link", { name: "Back to Today" }))
    .toHaveAttribute("href", "/");
});

function open({ router }: MountedApp, to: string, search: object = {}): Promise<void> {
  return router.navigate({ to, search, state: { cameFrom: practise } });
}

function inRail(): readonly HTMLElement[] {
  const nav = [...document.querySelectorAll<HTMLElement>('nav[aria-label="Main"]')].find((one) =>
    one.checkVisibility(),
  );
  return [...(nav?.querySelectorAll<HTMLElement>("a, button") ?? [])];
}

function rail(): readonly string[] {
  return inRail().flatMap(({ innerText }) => innerText.trim() || []);
}

function markedInRail(): readonly string[] {
  return inRail().flatMap((one) => (one.ariaCurrent === "page" ? one.innerText.trim() : []));
}

function linksOfRail(): readonly (string | null)[] {
  return inRail().flatMap((one) => (one.matches("a") ? one.getAttribute("href") : []));
}
