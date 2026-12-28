import type { BrowserContext, Page } from "@playwright/test";

/** The code that the fake server emails. */
export const issuedCode = "482913";

/**
 * Gives a page, or all tabs of a browser, a fake API, which signs anyone in with `issuedCode`, and a fake
 * Paddle, whose form is one button that pays. The list it returns fills with what was paid. The server knows of a
 * payment at once, or only when `message.isLate` is no longer set.
 */
export async function fakeCheckout(
  page: Page | BrowserContext,
  message: PaddleMessage = { isLate: false },
): Promise<readonly FakePaddleOpenPayload[]> {
  const openedPayloads: FakePaddleOpenPayload[] = [];
  const sessionToken = "e2e-session-token";
  let signedInEmail: string | null = null;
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
            error: { code: "session-ended", message: "Sign in to continue.", issues: [] },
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
            error: { code: "session-ended", message: "Sign in to continue.", issues: [] },
          }),
        });
        return;
      }
      const expiresAt = message.isLate ? null : entitlementExpiresAt;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          status: expiresAt === null ? "free" : "thailand_pass",
          expiresAt,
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
            const [frame] = document.getElementsByClassName(payload.settings.frameTarget);
            const pay = document.createElement("button");
            pay.textContent = "Pay $19.99";
            pay.addEventListener("click", () => {
              const complete: unknown = Reflect.get(window, "__e2eCompletePaddleCheckout");
              if (typeof complete !== "function") return;
              void Promise.resolve(complete(payload)).then(() => {
                callback?.({
                  name: "checkout.completed",
                  data: { transaction_id: "txn_e2e_pass_1" },
                });
              });
            });
            frame?.append(pay);
            callback?.({ name: "checkout.loaded" });
          },
        },
      },
    });
  });

  return openedPayloads;
}

/** What Paddle has to be asked for when `email` buys one Thailand Pass. */
export function passPayload(email: string) {
  return {
    items: [{ priceId: "pri_pass_90d", quantity: 1 }],
    customer: { email },
    customData: { learnerId, legalTextDate: "27 Dec 2026" },
  };
}

/** Paddle's message to the server about a payment. */
export interface PaddleMessage {
  isLate: boolean;
}

export interface FakePaddleOpenPayload {
  readonly items: ReadonlyArray<{ readonly priceId: string; readonly quantity: number }>;
  readonly customer?: { readonly email: string };
  readonly customData?: {
    readonly learnerId: string;
    readonly art16mConsentedAt: string;
    readonly legalTextDate: string;
  };
  readonly settings: { readonly frameTarget: string };
}

interface FakePaddleEvent {
  readonly name: string;
  readonly data?: { readonly transaction_id?: string };
}

interface FakePaddleInitOptions {
  readonly token: string;
  readonly eventCallback?: (event: FakePaddleEvent) => void;
}

const learnerId = "e2e-learner-1";
const MS_PER_DAY = 86_400_000;
