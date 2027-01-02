import type { Page } from "@playwright/test";
import { firstPhraseTitle, landingTitle, startOnFirstScreen } from "./first-phrase.ts";
import { expect, test } from "./network-guard.ts";

test.use({ viewport: { width: 390, height: 844 }, serviceWorkers: "block", isNew: true });

test("before the app runs, the HTML already shows the right page, and remembers a press", async ({
  page,
  context,
}) => {
  await context.route("https://audio.streetthai.app/**", (route) =>
    route.fulfill({ contentType: "audio/mpeg", body: "" }),
  );
  const heading = page.getByRole("heading", { level: 1 });
  const rail = page.getByRole("navigation", { name: "Main" });
  const landingFiles: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/assets/landing-here-")) landingFiles.push(request.url());
  });
  const release = await holdTheApp(page);

  await page.goto("/", { waitUntil: "commit" });
  await expect(heading).toHaveText(landingTitle);
  await expect(rail).toHaveCount(0);
  await startOnFirstScreen(page).click();
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "false");
  expect(landingFiles).toHaveLength(1);
  await release();
  await expect(heading).toHaveText(`Choose your polite “${firstPhraseTitle()}”`);
  await page.getByRole("radio", { name: /^Women usually say/ }).click();
  await expect.poll(() => markOf(page, "streetthai.polite-word.v1")).toBe("ka");
  expect(await markOf(page, "streetthai.started.v1")).toBeNull();

  const releaseChosen = await holdTheApp(page);
  await page.reload({ waitUntil: "commit" });
  await expect(heading).toHaveText(`Choose your polite “${firstPhraseTitle()}”`);
  await releaseChosen();
  await expect(page.getByRole("radio", { checked: true })).toHaveAccessibleName(/^Women/);
  await page.getByRole("button", { name: "Go on" }).click();
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(rail).toBeVisible();

  landingFiles.length = 0;
  const releaseHome = await holdTheApp(page);
  await page.reload({ waitUntil: "commit" });
  await expect(heading).toHaveText("StreetThai");
  await expect(rail).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "false");
  await releaseHome();
  expect(landingFiles).toEqual([]);

  await page.evaluate(() => {
    localStorage.removeItem("streetthai.started.v1");
    localStorage.removeItem("streetthai.polite-word.v1");
    localStorage.setItem("streetthai.click-sounds.v1", "on");
  });
  const releaseOld = await holdTheApp(page);
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(1000);
  await page.reload({ waitUntil: "commit" });
  await expect(page.locator("html")).toHaveAttribute("data-landing", "wait");
  await page.clock.runFor(1000);
  await expect(page.locator("html")).toHaveAttribute("data-landing", "");
  await page.clock.resume();
  await releaseOld();
  await expect(rail).toBeVisible();
  await expect.poll(() => markOf(page, "streetthai.started.v1")).toBe("1");
});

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
