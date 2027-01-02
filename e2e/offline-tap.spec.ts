import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./network-guard.ts";

/** Without a worker the phone stores nothing, as in the first seconds of a first visit. */
test.use({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });

test("a tap without a signal keeps the open page and its place, and works once the signal is back", async ({
  page,
  context,
}) => {
  await open(page, "/phrases");
  const place = page.locator('a[href^="/phrases/places/"]').last();
  await place.scrollIntoViewIfNeeded();
  const scrolled = await page.evaluate(() => window.scrollY);
  expect(scrolled).toBeGreaterThan(0);

  await context.setOffline(true);
  await tapInVain(page, () => place.click());
  await expect(page).toHaveURL("/phrases");
  await expect(page.getByRole("heading", { level: 1, name: "Phrases" })).toBeVisible();
  expect(await page.evaluate(() => window.scrollY)).toBe(scrolled);

  await context.setOffline(false);
  await openPlace(page, place);
  await expect(page).toHaveURL(/\/phrases\/places\//);
  await page.goBack();
  await expect(page).toHaveURL("/phrases");
});

test("the arrow of a phrase keeps the place open without a signal, and the way back works", async ({
  page,
  context,
}) => {
  await open(page, "/phrases");
  await openPlace(page, page.locator('a[href="/phrases/places/first"]'));
  await expect(page).toHaveURL("/phrases/places/first");
  const phrase = page.locator('a[href^="/phrases/"]:not([href*="/places/"]):visible').first();
  await expect(phrase).toBeVisible();
  await context.setOffline(true);
  await tapInVain(page, () => phrase.click());
  await expect(page).toHaveURL("/phrases/places/first");
  await expect(phrase).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL("/phrases");
  await expect(page.getByRole("heading", { level: 1, name: "Phrases" })).toBeVisible();
  await page.goForward();
  await expect(page).toHaveURL("/phrases/places/first");
  await expect(phrase).toBeVisible();
});

test("a screen whose code a new release replaced loads the page anew, once", async ({ page }) => {
  await open(page, "/phrases");
  await page.route(/\/assets\/_places\.phrases\.places\._id-.*\.js/, (route) =>
    route.fulfill({ status: 404 }),
  );
  let loads = 0;
  page.on("request", (request) => {
    if (request.isNavigationRequest()) loads += 1;
  });
  await page.locator('a[href^="/phrases/places/"]').first().click();
  await expect(page).toHaveURL(/\/phrases\/places\//);
  await expect.poll(() => loads).toBe(1);
  await page.waitForLoadState("networkidle");
  expect(loads).toBe(1);
});

test("the latest tap wins, and the way back leaves a screen that still loads", async ({ page }) => {
  await open(page, "/phrases");
  const held = Promise.withResolvers<void>();
  await page.route(/\/assets\/_places\.phrases\.places\._id-.*\.js/, async (route) => {
    await held.promise;
    await route.fallback();
  });
  const nav = page.getByRole("navigation", { name: "Main" });
  await nav.getByRole("link", { name: "My days" }).click();
  await expect(page).toHaveURL("/days");
  await nav.getByRole("link", { name: "Phrases" }).click();
  await expect(page).toHaveURL("/phrases");

  const asked = page.waitForRequest(/\/assets\/_places\.phrases\.places\._id-/);
  const place = page.locator('a[href^="/phrases/places/"]').first();
  await place.click();
  await asked;
  await page.goBack();
  await expect(page).toHaveURL("/phrases");
  await nav.getByRole("link", { name: "Today" }).click();
  await expect(page).toHaveURL("/");

  const loaded = page.waitForResponse(/\/assets\/_places\.phrases\.places\._id-/);
  held.resolve();
  await (await loaded).finished();
  await nav.getByRole("link", { name: "Phrases" }).click();
  await place.click();
  await expect(page).toHaveURL(/\/phrases\/places\//);
  await page.goBack();
  await expect(page).toHaveURL("/phrases");
  await page.goBack();
  await expect(page).toHaveURL("/");
  await page.goBack();
  await expect(page).toHaveURL("/phrases");
});

test("a tap held without a signal gives way to a later tap and to the way back", async ({
  page,
}) => {
  await open(page, "/phrases");
  const nav = page.getByRole("navigation", { name: "Main" });
  await nav.getByRole("link", { name: "My days" }).click();
  await expect(page).toHaveURL("/days");
  await nav.getByRole("link", { name: "Phrases" }).click();
  await expect(page).toHaveURL("/phrases");
  const place = page.locator('a[href^="/phrases/places/"]').first();
  const words = page.locator('a[href="/phrases/words"]').first();

  const release = await holdWhileOffline(
    page,
    /\/assets\/_places\.phrases\.places\._id-.*\.js/,
    () => place.click(),
  );
  await nav.getByRole("link", { name: "Today" }).click();
  await expect(page).toHaveURL("/");
  await release();
  await expect(page).toHaveURL("/");

  await nav.getByRole("link", { name: "Phrases" }).click();
  await expect(page).toHaveURL("/phrases");
  const releaseWords = await holdWhileOffline(page, /\/assets\/phrases\.words.*\.js/, () =>
    words.click(),
  );
  await page.goBack();
  await expect(page).toHaveURL("/");
  await releaseWords();
  await expect(page).toHaveURL("/");
});

test("a sound that plays goes on when a tap without a signal opens nothing", async ({
  page,
  context,
}) => {
  await page.addInitScript(() => {
    const heard: string[] = [];
    Object.assign(window, { heard });
    const { play } = HTMLMediaElement.prototype;
    HTMLMediaElement.prototype.play = function listen() {
      this.addEventListener("pause", () => heard.push(this.ended ? "ended" : "cut off"));
      return play.call(this);
    };
  });
  await open(page, "/phrases/places/first");
  await page.waitForLoadState("networkidle");
  await context.setOffline(true);
  await page.getByRole("button", { name: /^Play/ }).first().click();
  await tapInVain(page, () =>
    page.locator('a[href^="/phrases/"]:not([href*="/places/"]):visible').first().click(),
  );
  await expect.poll(() => page.evaluate(() => Reflect.get(window, "heard"))).toEqual(["ended"]);
});

async function open(page: Page, path: string): Promise<void> {
  await page.goto(path);
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
}

/**
 * Taps a place in the list and waits for its own title. The address changes a moment before the list goes, and
 * the list has links to lines and words too.
 */
async function openPlace(page: Page, place: Locator): Promise<void> {
  const [title = ""] = (await place.getAttribute("aria-label"))?.split(", ") ?? [];
  expect(title).not.toBe("");
  await place.click();
  await expect(page.getByRole("heading", { level: 1, name: title, exact: true })).toBeVisible();
}

/** Taps, and waits until the app has asked the server in vain. */
async function tapInVain(page: Page, tap: () => Promise<void>): Promise<void> {
  const asked = page.waitForEvent("requestfailed", {
    predicate: (request) => new URL(request.url()).pathname === "/sw.js",
  });
  await tap();
  await asked;
  await settle(page);
}

/** Taps while the browser says it is offline, and says it is online again before the file has come. */
async function holdWhileOffline(page: Page, file: RegExp, tap: () => Promise<void>) {
  const held = Promise.withResolvers<void>();
  await page.route(file, async (route) => {
    await held.promise;
    await route.fallback();
  });
  await page.evaluate(() => window.dispatchEvent(new Event("offline")));
  const asked = page.waitForRequest(file);
  await tap();
  await asked;
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  return async () => {
    const loaded = page.waitForResponse(file);
    held.resolve();
    await (await loaded).finished();
    await page.waitForLoadState("networkidle");
    await settle(page);
  };
}

/** Two frames, in which a move that was let go would have changed the address. */
async function settle(page: Page): Promise<void> {
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
}
