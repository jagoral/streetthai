import { signInWithPass } from "./fake-pass.ts";
import { expect, test } from "./network-guard.ts";
import { recordScenes, scenesSeen } from "./scenes-seen.ts";

test.use({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });

test("a Learner with the Pass never sees another Scene first", async ({ page }) => {
  await signInWithPass(page);
  await page.addInitScript(() => {
    const paidUntil = new Date(Date.now() + 86_400_000).toISOString();
    const learnerId = "00000000-0000-4000-8000-000000000001";
    localStorage.setItem(
      "streetthai.last-access.v1",
      JSON.stringify({ learnerId, paidUntil, endedAt: null }),
    );
    localStorage.setItem(
      "streetthai.places.v1",
      JSON.stringify({
        opened: { "first-days": "how-much", "getting-around": "use-meter" },
        topicId: "getting-around",
        freeTopicId: "first-days",
      }),
    );
  });
  await recordScenes(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 2, name: "In the taxi" })).toBeVisible();
  await expect.poll(() => scenesSeen(page)).toEqual(["In the taxi"]);
});
