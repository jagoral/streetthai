import shopping from "../src/content/packs/shopping.json" with { type: "json" };
import { fakeCheckout, issuedCode, passPayload } from "./fake-checkout.ts";
import { expect, test } from "./network-guard.ts";

test.use({ serviceWorkers: "block", viewport: { width: 390, height: 844 } });

test("on a phone a locked Topic leads to the Paywall, and buying the Thailand Pass opens it before the app asks whose the first phrases are", async ({
  page,
}) => {
  const [locked] = shopping.phrases;
  if (locked === undefined) throw new Error("the committed pack has no phrase");
  const openedPayloads = await fakeCheckout(page);

  await page.goto("/phrases/hello");
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await page.getByRole("link", { name: "Back to First words" }).click();
  await page.getByRole("link", { name: "Back to Phrases" }).click();

  await page.getByRole("link", { name: /^Paying and shopping, .*, locked$/ }).click();
  await page.getByRole("link", { name: "See the Thailand Pass" }).click();

  const title = page.getByRole("heading", { level: 1, name: "90-Day Thailand Pass" });
  await expect(title).toBeFocused();
  await expect(title).toHaveAccessibleDescription("Paying and shopping");
  await expect(page.getByText("PADDLE.NET* STREETTHAI")).toBeVisible();

  const buyButton = page.getByRole("button", { name: "Get the Pass - $19.99" });
  await buyButton.click();
  await expect(page.getByText("Tick the box above to continue")).toBeVisible();
  const consent = page.getByRole("checkbox", {
    name: /I hereby consent to the immediate performance of the contract/i,
  });
  await expect(consent).toBeFocused();
  await consent.check();
  await buyButton.click();

  await expect(page.getByText("Sign in to continue")).toBeVisible();
  await page.getByLabel("Email").fill("buyer@example.com");
  await page.getByRole("button", { name: "Send 6-digit code" }).click();
  await page.getByLabel("6-digit code").fill(issuedCode);

  const checkout = page.getByRole("dialog", { name: "90-Day Thailand Pass" });
  await expect(checkout.getByText("Your account is buyer@example.com.")).toBeVisible();
  await checkout.getByRole("button", { name: "Pay $19.99" }).click();

  await expect(page.getByText("Your 90-Day Thailand Pass is on")).toBeVisible();
  expect(openedPayloads).toHaveLength(1);
  expect(openedPayloads[0]).toMatchObject(passPayload("buyer@example.com"));
  expect(openedPayloads[0]?.customData?.art16mConsentedAt).toEqual(expect.any(String));
  const question = page.getByRole("dialog", { name: "Is this phrase yours?" });
  await expect(question).toHaveCount(0);
  await page.getByRole("button", { name: "Open Paying and shopping" }).click();

  await expect(question.getByText("“Hello!”")).toBeVisible();
  const openLocked = { name: `Open: ${locked.meaning}` };
  await expect(page.getByRole("link", { ...openLocked, includeHidden: true })).toBeAttached();
  await question.getByRole("button", { name: "Yes, it is mine" }).click();
  await page.getByRole("button", { name: "Put it into my account" }).click();

  await expect(page.getByRole("heading", { level: 1, name: "Paying and shopping" })).toBeVisible();
  await expect(page.getByRole("link", openLocked)).toBeAttached();
  await page.getByRole("link", { name: "Back to Phrases" }).click();
  await expect(
    page.getByRole("link", { name: /^Paying and shopping, \d+ phrases$/ }),
  ).toBeVisible();
  await expect(page.getByText("With the Thailand Pass")).toHaveCount(0);
});
