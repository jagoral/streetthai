import shopping from "../src/content/packs/shopping.json" with { type: "json" };
import { agreedToFreeDays, fakeCheckout, issuedCode, passPayload } from "./fake-checkout.ts";
import { expect, test } from "./network-guard.ts";

test.use({ serviceWorkers: "block", viewport: { width: 390, height: 844 } });

test("on a phone a locked Topic leads to the Paywall, and starting the free days opens it before the app asks whose the first phrases are", async ({
  page,
}) => {
  const [locked] = shopping.phrases;
  if (locked === undefined) throw new Error("the committed pack has no phrase");
  const { opened, agreements } = await fakeCheckout(page);

  await page.goto("/phrases/hello");
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await page.getByRole("button", { name: "Save phrase" }).click();
  await page.getByRole("link", { name: "Back to First words" }).click();
  await page.getByRole("link", { name: "Back to Phrases" }).click();

  await page.getByRole("link", { name: "Buy and pay" }).click();
  await page.getByRole("link", { name: /^Paying and shopping, \d+ phrases/ }).click();
  await page.getByRole("link", { name: "See the Thailand Pass" }).click();

  const title = page.getByRole("heading", { level: 1, name: "Thailand Pass" });
  await expect(title).toBeFocused();
  await expect(title).toHaveAccessibleDescription("Paying and shopping");
  await expect(page.getByText("PADDLE.NET* STREETTHAI")).toBeVisible();

  await page.getByRole("button", { name: "Try free for 7 days" }).click();

  await expect(page.getByText("Sign in to continue")).toBeVisible();
  await page.getByLabel("Email").fill("buyer@example.com");
  await page.getByRole("button", { name: "Send 6-digit code" }).click();
  await page.getByLabel("6-digit code").fill(issuedCode);

  const checkout = page.getByRole("dialog", { name: "Start your free trial" });
  const goOn = checkout.getByRole("button", { name: "Go on to the card" });
  await goOn.click();
  await expect(checkout.getByText("Tick this box to go on")).toBeVisible();
  const consent = checkout.getByRole("checkbox", { name: /^I hereby consent/ });
  await expect(consent).toBeFocused();
  expect(agreements).toHaveLength(0);
  await consent.check();
  await goOn.click();
  await expect(checkout.getByText("Your account is buyer@example.com.")).toBeVisible();
  await checkout.getByRole("button", { name: "Start free trial" }).click();

  await expect(page.getByText("Your 7 free days have started")).toBeVisible();
  expect(opened).toEqual([expect.objectContaining(passPayload("buyer@example.com"))]);
  expect(agreements).toEqual([expect.objectContaining(agreedToFreeDays)]);
  const question = page.getByRole("dialog", { name: "Is this phrase yours?" });
  await expect(question).toHaveCount(0);
  await page.getByRole("button", { name: "Open Paying and shopping" }).click();

  await expect(question.getByText("“Hello!”")).toBeVisible();
  const openLocked = { name: `${locked.meaning} Open` };
  await expect(page.getByRole("link", { ...openLocked, includeHidden: true })).toBeAttached();
  await question.getByRole("button", { name: "Yes, it is mine" }).click();
  await page.getByRole("button", { name: "Put it into my account" }).click();

  await expect(page.getByRole("heading", { level: 1, name: "Paying and shopping" })).toBeVisible();
  await expect(page.getByRole("link", openLocked)).toBeAttached();
  await page.getByRole("link", { name: "Back to Buy and pay" }).click();
  await expect(
    page.getByRole("link", { name: /^Paying and shopping, \d+ phrases$/ }),
  ).toBeVisible();
  await expect(page.getByText("With the Thailand Pass")).toHaveCount(0);
});
