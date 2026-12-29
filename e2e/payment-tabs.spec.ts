import type { Page } from "@playwright/test";
import { fakeCheckout, issuedCode } from "./fake-checkout.ts";
import { landingTitle } from "./first-phrase.ts";
import { expect, test } from "./network-guard.ts";

test.use({ serviceWorkers: "block", viewport: { width: 390, height: 844 } });

test("a payment in one tab holds back a sign-out in another, and a lost tab leads to no second payment", async ({
  context,
  page: paying,
}) => {
  const message = { isLate: true };
  const { opened: paid } = await fakeCheckout(context, message);
  await paying.goto("/plans");
  await order(paying);
  await signIn(paying);
  await paying.getByRole("checkbox", { name: /^I hereby consent/ }).check();
  await paying.getByRole("button", { name: "Go on to the card" }).click();
  const pay = paying.getByRole("button", { name: "Start free trial" });
  await expect(pay).toBeVisible();

  const nextTab = context.waitForEvent("page");
  await paying.evaluate(() => void window.open("/settings/account"));
  const other = await nextTab;
  const signOut = other.getByRole("button", { name: "Sign out" });
  await signOut.click();
  await expect(other.getByRole("alert")).toHaveText(
    "A payment is open in another tab. Finish it or close it first, and then sign out here.",
  );
  await expect(pay).toBeVisible();

  await pay.click();
  await expect(paying.getByRole("button", { name: "Starting your free days..." })).toBeVisible();
  await paying.close();
  await signOut.click();
  await other.getByRole("button", { name: "Go on" }).click();
  await expect(other.getByRole("heading", { name: landingTitle })).toBeVisible();
  await other.evaluate(() => location.assign("/settings"));
  await other.getByRole("button", { name: /^Sign in/ }).click();
  await signIn(other);
  await other.getByRole("link", { name: /Thailand Pass/ }).click();
  await order(other);
  await expect(other.getByRole("button", { name: "Starting your free days..." })).toBeVisible();
  message.isLate = false;
  await expect(other.getByRole("dialog", { name: "Your 7 free days have started" })).toBeVisible();
  expect(paid).toHaveLength(1);
});

async function order(page: Page): Promise<void> {
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await page.getByRole("button", { name: "Try free for 7 days" }).click();
}

async function signIn(page: Page): Promise<void> {
  await page.getByLabel("Email").fill("buyer@example.com");
  await page.getByRole("button", { name: "Send 6-digit code" }).click();
  await page.getByLabel("6-digit code").fill(issuedCode);
}
