import { expect, test } from "./network-guard.ts";

test("a phrase saved without signal is in Saved after the app opens again, still without signal", async ({
  page,
  context,
}) => {
  await page.goto("/phrases/how-much");
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);

  await page.getByRole("button", { name: "Save phrase" }).click();
  await expect(page.getByRole("status").getByText("Saved on this device")).toBeVisible();
  await page.reload();
  await page.getByRole("link", { name: "Back to First words" }).click();
  await page.getByRole("link", { name: "Saved, 1 phrase" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Saved" })).toBeVisible();

  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: "Saved" })).toBeVisible();
  await expect(page.getByRole("link", { name: "How much is this?, open" })).toBeVisible();
  await expect(page).toHaveURL("/phrases/how-much?list=saved");
});
