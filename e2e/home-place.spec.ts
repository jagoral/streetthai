import { expect, test } from "./network-guard.ts";

test.use({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });

test("Home goes on after the last opened phrase, also after a reload, and never shows the first Scene first", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  const scene = page.getByRole("heading", { level: 2 });
  await expect(scene).toHaveText("Breakfast at Lek's");
  await page.getByRole("link", { name: "Start: Not spicy, please" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Not spicy, please" })).toBeVisible();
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
  await page.addInitScript(() => {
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
  await page.reload();
  await expect(page.getByRole("link", { name: "Start: I'll take it to go, please" })).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => Reflect.get(window, "scenesSeen")))
    .toEqual(["Iced tea and a snack"]);
});
