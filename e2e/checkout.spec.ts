import thinSlice from "../src/content/packs/thin-slice.json" with { type: "json" };
import { expect, test } from "./network-guard.ts";

test.use({ serviceWorkers: "block" });

interface FakePaddleOpenPayload {
  readonly items: ReadonlyArray<{ readonly priceId: string; readonly quantity: number }>;
  readonly customer?: { readonly email: string };
  readonly customData?: {
    readonly learnerId: string;
    readonly art16mConsentedAt: string;
    readonly legalTextDate: string;
  };
}

interface FakePaddleEvent {
  readonly name: string;
  readonly data?: { readonly transaction_id?: string };
}

interface FakePaddleInitOptions {
  readonly token: string;
  readonly eventCallback?: (event: FakePaddleEvent) => void;
}

const MS_PER_DAY = 86_400_000;

test("a locked phrase opens the Paywall, and buying the Thailand Pass opens the phrase", async ({
  page,
}) => {
  const locked = thinSlice.phrases.find(({ access }) => access === "pass");
  if (locked === undefined) throw new Error("the committed pack has no locked phrase");
  const title = locked.meaning.replace(/\.$/, "");
  const openedPayloads: FakePaddleOpenPayload[] = [];
  const issuedCode = "482913";
  const sessionToken = "e2e-session-token";
  const learnerId = "e2e-learner-1";
  let signedInEmail: string | null = null;
  let entitlementStatus: "free" | "thailand_pass" = "free";
  let entitlementExpiresAt: string | null = null;

  await page.route("**/api/v1/**", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const { pathname } = url;

    if (pathname === "/api/v1/checkout/config" && req.method() === "GET") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          environment: "sandbox",
          clientToken: "test_client_token",
          prices: {
            pass90d: "pri_pass_90d",
            monthly: "pri_monthly",
            annual: "pri_annual",
          },
        }),
      });
      return;
    }

    if (pathname === "/api/v1/auth/email-otp/send-verification-otp" && req.method() === "POST") {
      const body: unknown = req.postDataJSON();
      const email = typeof body === "object" && body !== null ? Reflect.get(body, "email") : null;
      if (typeof email !== "string" || !email.includes("@")) {
        await route.fulfill({
          status: 400,
          contentType: "application/json",
          body: JSON.stringify({
            error: { code: "bad-request", message: "Invalid email", issues: [] },
          }),
        });
        return;
      }
      signedInEmail = email;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true }),
      });
      return;
    }

    if (pathname === "/api/v1/auth/sign-in/email-otp" && req.method() === "POST") {
      const body: unknown = req.postDataJSON();
      const otp = typeof body === "object" && body !== null ? Reflect.get(body, "otp") : null;
      if (otp !== issuedCode || signedInEmail === null) {
        await route.fulfill({
          status: 400,
          contentType: "application/json",
          body: JSON.stringify({
            error: { code: "bad-request", message: "Invalid OTP", issues: [] },
          }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        headers: { "set-auth-token": sessionToken },
        contentType: "application/json",
        body: JSON.stringify({
          token: sessionToken,
          user: { id: learnerId, email: signedInEmail },
        }),
      });
      return;
    }

    if (pathname === "/api/v1/learner/me" && req.method() === "GET") {
      if (req.headers()["authorization"] !== `Bearer ${sessionToken}` || signedInEmail === null) {
        await route.fulfill({
          status: 401,
          contentType: "application/json",
          body: JSON.stringify({
            error: { code: "unauthorized", message: "Sign in to continue.", issues: [] },
          }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ learnerId, email: signedInEmail }),
      });
      return;
    }

    if (pathname === "/api/v1/learner/entitlement" && req.method() === "GET") {
      if (req.headers()["authorization"] !== `Bearer ${sessionToken}`) {
        await route.fulfill({
          status: 401,
          contentType: "application/json",
          body: JSON.stringify({
            error: { code: "unauthorized", message: "Sign in to continue.", issues: [] },
          }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          status: entitlementStatus,
          expiresAt: entitlementExpiresAt,
          passEndedAt: null,
          checkedAt: new Date().toISOString(),
          subscriptionActive: false,
          offlineAllowanceDays: 7,
        }),
      });
      return;
    }

    await route.fulfill({
      status: 404,
      contentType: "application/json",
      body: JSON.stringify({ error: { code: "not-found", message: "Not found", issues: [] } }),
    });
  });

  await page.exposeFunction(
    "__e2eCompletePaddleCheckout",
    async (payload: FakePaddleOpenPayload) => {
      openedPayloads.push(payload);
      entitlementStatus = "thailand_pass";
      entitlementExpiresAt = new Date(Date.now() + 90 * MS_PER_DAY).toISOString();
    },
  );

  await page.addInitScript(() => {
    let callback: ((event: FakePaddleEvent) => void) | undefined;
    Object.assign(window, {
      Paddle: {
        Environment: { set: () => {} },
        Initialize: ({ eventCallback }: FakePaddleInitOptions) => {
          callback = eventCallback;
        },
        Checkout: {
          close: () => {},
          open: (payload: FakePaddleOpenPayload) => {
            callback?.({ name: "checkout.loaded" });
            const complete: unknown = Reflect.get(window, "__e2eCompletePaddleCheckout");
            if (typeof complete === "function") {
              void Promise.resolve(complete(payload)).then(() => {
                callback?.({
                  name: "checkout.completed",
                  data: { transaction_id: "txn_e2e_pass_1" },
                });
              });
            }
          },
        },
      },
    });
  });

  await page.goto("/phrases");
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await page.getByRole("link", { name: `${title}, locked` }).click();

  await expect(page.getByRole("heading", { level: 2, name: "90-Day Thailand Pass" })).toBeVisible();
  await expect(page.getByRole("link", { name: `${title}, locked, open` })).toBeFocused();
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

  await expect(
    page.getByRole("heading", { level: 2, name: "Your 90-Day Thailand Pass is on" }),
  ).toBeFocused();
  expect(openedPayloads).toHaveLength(1);
  expect(openedPayloads[0]).toMatchObject({
    items: [{ priceId: "pri_pass_90d", quantity: 1 }],
    customer: { email: "buyer@example.com" },
    customData: {
      learnerId,
      art16mConsentedAt: expect.any(String),
      legalTextDate: "23 Dec 2026",
    },
  });
  await page.getByRole("button", { name: "Done" }).click();

  await expect(page.getByRole("heading", { level: 2, name: locked.meaning })).toBeVisible();
  expect(new URL(page.url()).pathname).toBe(`/phrases/${locked.id}`);
  await expect(page.getByRole("link", { name: `${title}, open` })).toBeVisible();
  await expect(page.getByRole("link", { name: /, locked$/ })).toHaveCount(0);
});
