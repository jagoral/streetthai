import {
  checkoutConfigSchema,
  entitlementSnapshotSchema,
  type CheckoutConfig,
  type EntitlementSnapshot,
} from "@streetthai/entitlements/client";
import * as z from "zod/mini";
import type { SharedBrowser } from "../lib/area-owners.ts";
import { isSessionUnknown } from "./session-unknown.ts";
import { endSession, type LearnerSession, type SessionStore } from "./session-store.ts";

/**
 * Error raised when a `/api/v1` auth, checkout-config, or entitlement call fails.
 */
export class BillingApiError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, status: number, message: string) {
    super(message);
    this.name = "BillingApiError";
    this.code = code;
    this.status = status;
  }
}

/** Whatever a call threw, as an `Error` that `toBillingErrorCopy` can map. */
export function toError(caught: unknown): Error {
  return caught instanceof Error
    ? caught
    : new BillingApiError("internal", 500, "Threw a value that is not an Error.");
}

/** What the Learner saw and agreed to before a checkout. */
export interface PassAgreement {
  /** How many free days the page named. The server refuses any other number. */
  readonly freeDays: number;
  readonly legalTextDate: string;
  readonly timeZone: string;
}

/**
 * Client-side seam for email-code sign-in, runtime Paddle checkout config, and Entitlement reads.
 */
export interface BillingApiClient {
  readonly session: SessionStore;
  /** Set when each owner has an area in this browser. A sign-out then leaves the area. */
  readonly sharedBrowser?: SharedBrowser | undefined;
  sendEmailOtp(email: string): Promise<void>;
  verifyEmailOtp(email: string, otp: string): Promise<LearnerSession>;
  /** Tells the server too. `signedIn` is needed when another tab has moved the session to another area. */
  signOut(signedIn?: LearnerSession | null): Promise<void>;
  getCheckoutConfig(): Promise<CheckoutConfig>;
  getLearnerEntitlement(): Promise<EntitlementSnapshot>;
  /** Makes the checkout of the Thailand Pass. Answers its transaction id for Paddle.js. */
  startPass(agreement: PassAgreement): Promise<string>;
  /** Cancels the Thailand Pass. It answers only when the cancel counts. */
  cancelPass(): Promise<EntitlementSnapshot>;
  /** Takes the cancel back. */
  turnPassOnAgain(): Promise<EntitlementSnapshot>;
  /** Makes the checkout that saves another card. Answers its transaction id for Paddle.js. */
  changeCard(): Promise<string>;
}

/**
 * Dependencies for the HTTP-backed `BillingApiClient`.
 */
export interface CreateHttpBillingApiClientOptions {
  readonly fetch: (input: string, init?: RequestInit) => Promise<Response>;
  readonly session: SessionStore;
  readonly sharedBrowser?: SharedBrowser | undefined;
  readonly basePath?: string;
}

/**
 * Creates the HTTP client talking to Better Auth `/api/v1/auth/*`, `/api/v1/checkout/config`,
 * `/api/v1/learner/me`, `/api/v1/learner/entitlement`, and `/api/v1/learner/pass/*`.
 */
export function createHttpBillingApiClient({
  fetch: fetchImpl,
  session,
  sharedBrowser,
  basePath = "/api/v1",
}: CreateHttpBillingApiClientOptions): BillingApiClient {
  /** Hides what the account learned once our server says that this session has ended, whichever request hears of it. */
  async function hearEnd(response: Response, token: string): Promise<void> {
    if (!(await isSessionUnknown(response))) return;
    if (sharedBrowser?.endSession === undefined) await endSession(session, token);
    else await sharedBrowser.endSession(token);
  }

  async function post(path: string, body: object, fallbackMessage: string): Promise<unknown> {
    const current = session.read();
    if (current === null) throw new BillingApiError("unauthorized", 401, "Sign in to continue.");
    const response = await requestJson(fetchImpl, `${basePath}${path}`, {
      method: "POST",
      headers: { authorization: `Bearer ${current.token}`, "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    await hearEnd(response, current.token);
    await assertOk(response, fallbackMessage);
    return response.json();
  }

  return {
    session,
    sharedBrowser,

    async sendEmailOtp(email) {
      const response = await requestJson(
        fetchImpl,
        `${basePath}/auth/email-otp/send-verification-otp`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ email: email.trim(), type: "sign-in" }),
        },
      );
      await assertOk(response, "Could not send a sign-in code. Try again.");
    },

    async verifyEmailOtp(email, otp) {
      const owners = sharedBrowser && (await import("../lib/area-owners.ts"));
      const response = await requestJson(fetchImpl, `${basePath}/auth/sign-in/email-otp`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: email.trim(), otp: otp.trim() }),
      });
      await assertOk(response, "That code isn't right. Check the newest email.");
      const token = response.headers.get("set-auth-token");
      if (token === null || token.trim() === "") {
        throw new BillingApiError(
          "missing-token",
          response.status,
          "Sign-in did not return a session.",
        );
      }

      const meResponse = await requestJson(fetchImpl, `${basePath}/learner/me`, {
        method: "GET",
        headers: { authorization: `Bearer ${token}` },
      });
      await assertOk(meResponse, "Could not load your account after sign-in.");
      const me = learnerMeSchema.parse(await meResponse.json());
      const verified: LearnerSession = {
        learnerId: me.learnerId,
        email: me.email,
        token,
      };
      if (sharedBrowser === undefined || owners === undefined) {
        session.write(verified);
      } else if (await owners.enterArea(sharedBrowser, session, verified)) {
        sharedBrowser.loadAnew();
        await new Promise<never>(() => {});
      }
      return verified;
    },

    async signOut(current = session.read()) {
      session.write(null);
      if (current === null) {
        return;
      }
      try {
        await fetchImpl(`${basePath}/auth/sign-out`, {
          method: "POST",
          keepalive: true,
          headers: {
            authorization: `Bearer ${current.token}`,
            "content-type": "application/json",
          },
          body: "{}",
        });
      } catch {
        return;
      }
    },

    async getCheckoutConfig() {
      const response = await requestJson(fetchImpl, `${basePath}/checkout/config`, {
        method: "GET",
      });
      await assertOk(response, "Could not load checkout configuration.");
      return checkoutConfigSchema.parse(await response.json());
    },

    async getLearnerEntitlement() {
      const current = session.read();
      if (current === null) {
        throw new BillingApiError("unauthorized", 401, "Sign in to continue.");
      }
      const response = await requestJson(fetchImpl, `${basePath}/learner/entitlement`, {
        method: "GET",
        headers: { authorization: `Bearer ${current.token}` },
      });
      await hearEnd(response, current.token);
      await assertOk(response, "Could not refresh your access.");
      return entitlementSnapshotSchema.parse(await response.json());
    },

    async startPass(agreement) {
      const body = { hasAgreed: true, ...agreement };
      const answer = await post("/learner/pass/checkout", body, "Could not start checkout.");
      return checkoutSchema.parse(answer).transactionId;
    },

    async cancelPass() {
      return entitlementSnapshotSchema.parse(
        await post("/learner/pass/cancel", {}, "Could not cancel the Thailand Pass."),
      );
    },

    async turnPassOnAgain() {
      return entitlementSnapshotSchema.parse(
        await post("/learner/pass/turn-on-again", {}, "Could not turn the Thailand Pass on."),
      );
    },

    async changeCard() {
      const answer = await post("/learner/pass/card", {}, "Could not start the change of card.");
      return checkoutSchema.parse(answer).transactionId;
    },
  };
}

const apiErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
  }),
});

const checkoutSchema = z.object({ transactionId: z.string().check(z.minLength(1)) });

const learnerMeSchema = z.object({
  learnerId: z.string().check(z.minLength(1)),
  email: z.string().check(z.minLength(1)),
});

async function requestJson(
  fetchImpl: CreateHttpBillingApiClientOptions["fetch"],
  input: string,
  init: RequestInit,
): Promise<Response> {
  try {
    return await fetchImpl(input, init);
  } catch {
    throw new BillingApiError("offline", 0, "You appear to be offline. Connect to continue.");
  }
}

async function assertOk(response: Response, fallbackMessage: string): Promise<void> {
  if (response.ok) {
    return;
  }
  const parsed = apiErrorSchema.safeParse(await response.json().catch(() => null));
  if (parsed.success) {
    throw new BillingApiError(parsed.data.error.code, response.status, parsed.data.error.message);
  }
  throw new BillingApiError("http-error", response.status, fallbackMessage);
}
