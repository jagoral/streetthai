import { signInWithPass } from "./fake-pass.ts";
import { expect, test } from "./network-guard.ts";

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
    const seen: string[] = [];
    Object.assign(window, { scenesSeen: seen });
    const look = () => {
      for (const title of document.querySelectorAll("h2")) {
        const text = title.textContent ?? "";
        if (title.checkVisibility({ visibilityProperty: true }) && !seen.includes(text)) {
          seen.push(text);
        }
      }
      requestAnimationFrame(look);
    };
    look();
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 2, name: "In the taxi" })).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => Reflect.get(window, "scenesSeen")))
    .toEqual(["In the taxi"]);
});
