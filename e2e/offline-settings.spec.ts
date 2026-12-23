import { politeWords } from "@streetthai/content";
import { expect, test } from "./network-guard.ts";

test("a polite particle chosen offline is still selected after an offline reload", async ({
  page,
  context,
}) => {
  const clip = new URL("../src/content/fixtures/fixture-clip.mp3", import.meta.url).pathname;
  await context.route("https://audio.streetthai.app/**", (route) =>
    route.fulfill({ contentType: "audio/mpeg", path: clip }),
  );
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);

  await context.setOffline(true);
  await page.evaluate(() => window.location.assign("/settings"));
  await expect(page.getByRole("heading", { level: 1, name: "Settings" })).toBeVisible();
  await page.getByRole("button", { name: "Polite word" }).click();
  const ka = page.getByRole("radio", { name: politeWords.female.thai });
  await expect(ka).not.toBeChecked();

  await ka.check();
  await expect(ka).toBeChecked();
  await expect(page.getByRole("radiogroup", { name: "Polite word" })).toHaveAttribute(
    "aria-busy",
    "false",
  );

  await page.reload();

  await page.getByRole("button", { name: "Polite word" }).click();
  await expect(ka).toBeChecked();
  await expect(page.getByRole("radio", { name: politeWords.male.thai })).not.toBeChecked();
  expect(await page.evaluate(() => navigator.onLine)).toBe(false);
});
