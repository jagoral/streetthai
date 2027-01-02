import type { Page } from "@playwright/test";
import { politeWords } from "@streetthai/content";
import { landingTitle, soupsTitle, startOnFirstScreen } from "./first-steps.ts";
import { expect, test } from "./network-guard.ts";

test.use({ viewport: { width: 390, height: 844 }, serviceWorkers: "block", isNew: true });

const noTalkYet = "Somebody on your street would like to say hello.";

test("before the app runs, the HTML already shows the right page and never the other one, and remembers a press", async ({
  page,
}) => {
  const heading = page.getByRole("heading", { level: 1 });
  const places = page.getByRole("navigation", { name: "Main" });
  const landingFiles: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/assets/landing-here-")) landingFiles.push(request.url());
  });
  await recordTitles(page);
  const release = await holdTheApp(page);

  await page.goto("/", { waitUntil: "commit" });
  await expect(heading).toHaveText(landingTitle);
  await expect(places).toHaveCount(0);
  await startOnFirstScreen(page).click();
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "false");
  expect(landingFiles).toHaveLength(1);
  await release();
  await expect(heading).toHaveText(soupsTitle);
  await expect(page).toHaveURL("/start");
  await expect.poll(() => titlesSeen(page)).toEqual([landingTitle, soupsTitle]);
  expect(await markOf(page, "streetthai.started.v1")).toBeNull();

  await page.evaluate(() => localStorage.setItem("streetthai.started.v1", "1"));
  landingFiles.length = 0;
  const releaseToday = await holdTheApp(page);
  await openStart(page);
  await expect(heading).toHaveText(noTalkYet);
  await expect(places).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "false");
  await releaseToday();
  await expect.poll(() => titlesSeen(page)).toEqual([noTalkYet]);
  expect(landingFiles).toEqual([]);

  await page.evaluate(() => {
    localStorage.setItem("streetthai.talks-done.v1", '["evening:1"]');
  });
  const releaseDone = await holdTheApp(page);
  await page.reload({ waitUntil: "commit" });
  await expect(places).toBeVisible();
  await releaseDone();
  await expect(page.getByRole("button", { name: "Start the talk" })).toBeVisible();
  await expect.poll(() => titlesSeen(page)).toEqual(["Who told her about it?"]);

  await page.getByRole("link", { name: "Settings" }).click();
  await page.getByRole("button", { name: /^Polite word/ }).click();
  await page.getByRole("radio", { name: politeWords.female.thai }).check();
  await expect.poll(() => markOf(page, "streetthai.polite-word.v1")).toBe("ka");
  await page.evaluate(() => {
    localStorage.removeItem("streetthai.started.v1");
    localStorage.removeItem("streetthai.polite-word.v1");
    localStorage.removeItem("streetthai.talks-done.v1");
    localStorage.setItem("streetthai.click-sounds.v1", "on");
  });
  const releaseOld = await holdTheApp(page);
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(1000);
  await openStart(page);
  await expect(page.locator("html")).toHaveAttribute("data-landing", "wait");
  await page.clock.runFor(1000);
  await expect(page.locator("html")).toHaveAttribute("data-landing", "");
  await page.clock.resume();
  await releaseOld();
  await expect(places).toBeVisible();
  await expect.poll(() => markOf(page, "streetthai.started.v1")).toBe("1");
});

/** Opens `/` as a link from another app does, and not through the router. */
async function openStart(page: Page): Promise<void> {
  await page.evaluate(() => location.assign("/"));
  await page.waitForURL("/", { waitUntil: "commit" });
}

/** Notes on every frame which title is in sight, from the next load of a page on. Under `data-waits` only pale marks stand. */
async function recordTitles(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const seen: string[] = [];
    Object.assign(window, { titlesSeen: seen });
    const look = () => {
      for (const title of document.querySelectorAll("h1")) {
        const words = title.textContent ?? "";
        if (words === "" || seen.at(-1) === words || title.closest("[data-waits]")) continue;
        if (title.checkVisibility({ visibilityProperty: true })) seen.push(words);
      }
      requestAnimationFrame(look);
    };
    look();
  });
}

/** The titles that were in sight, the first one first. Poll it: a frame may still be on its way. */
function titlesSeen(page: Page): Promise<readonly string[]> {
  return page.evaluate(() => Reflect.get(window, "titlesSeen"));
}

/** Holds back the scripts of the app, as on a slow phone, until the returned function is called. */
async function holdTheApp(page: Page): Promise<() => Promise<void>> {
  const scripts = "**/assets/*.js";
  const { promise: released, resolve: letGo } = Promise.withResolvers<void>();
  await page.route(scripts, async (route) => {
    await released;
    await route.fallback();
  });
  return async () => {
    letGo();
    await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
    await page.unroute(scripts);
  };
}

function markOf(page: Page, key: string): Promise<string | null> {
  return page.evaluate((name) => localStorage.getItem(name), key);
}
