import { expect, test } from "./network-guard.ts";
import { recordScenes, scenesSeen } from "./scenes-seen.ts";

test.use({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });

test("Start and Play on Home lead to a clip, and Home goes on after the last opened phrase, also after a reload, and never shows the first Scene first", async ({
  page,
}) => {
  const path = new URL("../src/content/fixtures/fixture-clip.mp3", import.meta.url).pathname;
  await page.route("https://audio.streetthai.app/**", (route) =>
    route.fulfill({ contentType: "audio/mpeg", path }),
  );
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  const scene = page.getByRole("heading", { level: 2 });
  await expect(scene).toHaveText("Breakfast at Lek's");
  await page.getByRole("link", { name: "Start: Not spicy, please" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Not spicy, please" })).toBeVisible();
  const clip = page.waitForRequest("https://audio.streetthai.app/**");
  await page.getByRole("button", { name: "Play your line" }).click();
  await clip;
  await expect(page.getByRole("alert")).toHaveCount(0);
  await page.goBack();
  await expect(page.getByRole("link", { name: "Start: No chili, please" })).toBeVisible();

  await page.evaluate(() =>
    localStorage.setItem(
      "streetthai.places.v1",
      JSON.stringify({
        opened: { "first-days": "how-much" },
        topicId: "first-days",
        freeTopicId: "first-days",
      }),
    ),
  );
  await recordScenes(page);
  await page.reload();
  await expect(page.getByRole("link", { name: "Start: I'll take it to go, please" })).toBeVisible();
  await expect.poll(() => scenesSeen(page)).toEqual(["Iced tea and a snack"]);
});
