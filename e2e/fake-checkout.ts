import type { BrowserContext, Page } from "@playwright/test";

/** The code that the fake server emails. */
export const issuedCode = "482913";

/**
 * Gives a page, or all tabs of a browser, a fake API, which signs anyone in with `issuedCode`, and a fake
 * Paddle, whose form is one button that pays. What it returns fills with what was agreed and paid. The server knows of a
 * payment at once, or only when `message.isLate` is no longer set.
 */
export async function fakeCheckout(
  page: Page | BrowserContext,
  message: PaddleMessage = { isLate: false },
): Promise<FakeCheckout> {
  const openedPayloads: FakePaddleOpenPayload[] = [];
  const sessionToken = "e2e-session-token";
  let signedInEmail: string | null = null;
  const agreements: unknown[] = [];
  let freeDaysEndAt: string | null = null;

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
      const endsAt = message.isLate ? null : freeDaysEndAt;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          status: endsAt === null ? "free" : "subscription",
          expiresAt: endsAt,
          passEndedAt: null,
          checkedAt: new Date().toISOString(),
          subscriptionActive: endsAt !== null,
          offlineAllowanceDays: endsAt === null ? 7 : 0,
          pass: endsAt === null ? null : { phase: "free_days", endsAt, isCancelled: false },
          freeDays: endsAt === null ? 7 : 0,
        }),
      });
      return;
    }

    if (pathname === "/api/v1/learner/pass/checkout" && req.method() === "POST") {
      agreements.push(req.postDataJSON());
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ transactionId }),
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
      freeDaysEndAt = new Date(Date.now() + 7 * MS_PER_DAY).toISOString();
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
            pay.textContent = "Start free trial";
            pay.addEventListener("click", () => {
              const complete: unknown = Reflect.get(window, "__e2eCompletePaddleCheckout");
              if (typeof complete !== "function") return;
              void Promise.resolve(complete(payload)).then(() => {
                callback?.({
                  name: "checkout.completed",
                  data: { transaction_id: payload.transactionId },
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

  return { opened: openedPayloads, agreements };
}

/** What Paddle has to be asked for when `email` starts one Thailand Pass. */
export function passPayload(email: string) {
  return {
    transactionId,
    customer: { email },
  };
}

/** What the Learner has agreed to before the server makes a checkout. */
export const agreedToFreeDays = { hasAgreed: true, freeDays: 7, legalTextDate: "28 Dec 2026" };

export interface FakeCheckout {
  /** What Paddle was asked to open and was then paid. */
  readonly opened: readonly FakePaddleOpenPayload[];
  /** What our server was asked for, once for each checkout. */
  readonly agreements: readonly unknown[];
}

/** Paddle's message to the server about a payment. */
export interface PaddleMessage {
  isLate: boolean;
}

export interface FakePaddleOpenPayload {
  readonly transactionId: string;
  readonly customer?: { readonly email: string };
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
const transactionId = "txn_e2e_pass_1";
const MS_PER_DAY = 86_400_000;
