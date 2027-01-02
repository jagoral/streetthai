import { landingTitle, soupsTitle, startOnFirstScreen, startWith } from "./first-steps.ts";
import { expect, test } from "./network-guard.ts";

test.use({ viewport: { width: 390, height: 844 }, isNew: true });

test("a stranger starts at the two soups, chooses their polite word, and finds their place again, also offline", async ({
  page,
  context,
}) => {
  await page.goto("/");
  const title = page.getByRole("heading", { level: 1 });
  const places = page.getByRole("navigation", { name: "Main" });
  await expect(title).toHaveText(landingTitle);
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await expect(places).toHaveCount(0);

  await page.getByRole("link", { name: "Privacy" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Privacy" })).toBeVisible();
  await expect(places).toHaveCount(0);
  await page.goBack();
  await startOnFirstScreen(page).press("Enter");
  await expect(title).toHaveText(soupsTitle);
  await expect(title).toBeFocused();
  await expect(page).toHaveURL("/start");
  await expect(places).toHaveCount(0);
  await page.goBack();
  await expect(title).toHaveText(landingTitle);

  await startWith(page, "kâ");
  const polite = page.getByRole("button", { name: /^kâ, polite word/ });
  await expect(title).toHaveText("Hello!");
  await expect(polite).toBeVisible();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await context.setOffline(true);
  await page.reload();
  await expect(title).toHaveText("Hello!");
  await expect(polite).toBeVisible();
  await page.getByRole("button", { name: "Leave the talk" }).click();
  await expect(page).toHaveURL("/");
  await expect(title).toHaveText("Ploy is still at lunch.");
  await expect(places).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Go on" }).click();
  await expect(page).toHaveURL("/start");
  await expect(polite).toBeVisible();
});
