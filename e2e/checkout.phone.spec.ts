import shopping from "../src/content/packs/shopping.json" with { type: "json" };
import { fakeCheckout, issuedCode, passPayload } from "./fake-checkout.ts";
import { expect, test } from "./network-guard.ts";

test.use({ serviceWorkers: "block", viewport: { width: 390, height: 844 } });

test("on a phone a locked phrase opens the Paywall, and buying the Thailand Pass opens the phrase", async ({
  page,
}) => {
  const [locked] = shopping.phrases;
  if (locked === undefined) throw new Error("the committed pack has no phrase");
  const openedPayloads = await fakeCheckout(page);

  await page.goto(`/phrases/${locked.id}`);
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");

  await expect(page.getByRole("heading", { level: 1, name: "90-Day Thailand Pass" })).toBeVisible();
  await expect(page.getByText(locked.meaning, { exact: true })).toBeFocused();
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
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(page.getByText("Your 90-Day Thailand Pass is on")).toBeVisible();
  expect(openedPayloads).toHaveLength(1);
  expect(openedPayloads[0]).toMatchObject(passPayload("buyer@example.com"));
  expect(openedPayloads[0]?.customData?.art16mConsentedAt).toEqual(expect.any(String));
  await page.getByRole("button", { name: "Done" }).click();

  await expect(
    page.getByRole("heading", { level: 1, name: locked.meaning.replace(/\.$/, "") }),
  ).toBeVisible();
  expect(new URL(page.url()).pathname).toBe(`/phrases/${locked.id}`);
  await page.getByRole("link", { name: "Back to Paying and shopping" }).click();
  await expect(page.getByRole("link", { name: `Open: ${locked.meaning}` })).toBeAttached();
  await page.getByRole("link", { name: "Back to Phrases" }).click();
  await expect(
    page.getByRole("link", { name: /^Paying and shopping, \d+ phrases$/ }),
  ).toBeVisible();
  await expect(page.getByText("With the Thailand Pass")).toHaveCount(0);
});
