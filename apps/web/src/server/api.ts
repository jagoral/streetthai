import {
  authSchema,
  createApi,
  createPaddleSubscriptions,
  createPassKeeper,
  drizzleAuthDatabase,
  drizzleProgressStore,
  toApiError,
  type EmailSender,
} from "@streetthai/api";
import { drizzleEntitlementStore } from "@streetthai/entitlements";
import { parseEnv, type EnvSource } from "@streetthai/env";
import { createWideEventLogger } from "@streetthai/logging";
import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/bun-sql";
import { supportEmail } from "../legal/seller.ts";
import { keepLooking } from "./keep-looking.ts";

/**
 * Side effects the production API reaches outside the process: `fetch` for Resend, `write` for
 * one wide event JSON line.
 */
export interface ServerIo {
  fetch: (input: string, init: RequestInit) => Promise<Response>;
  write: (line: string) => void;
  /** Calls back later, without keeping the process alive. */
  setTimer: (act: () => void, waitMs: number) => () => void;
}

/**
 * The Resend API key and the `fetch` that sends each email.
 */
export interface ResendEmailSenderOptions {
  apiKey: string;
  fetch: ServerIo["fetch"];
}

/**
 * Serves one `/api/v1/*` request through the production API, built from `process.env` on the
 * first request so a build or prerender never needs the runtime secrets. Served by
 * `routes/api/$.ts`.
 */
export const handleApiRequest = createApiRequestHandler(process.env, {
  fetch: (input, init) => fetch(input, init),
  write: (line) => process.stdout.write(`${line}\n`),
  setTimer(act, waitMs) {
    const timer = setTimeout(act, waitMs);
    timer.unref();
    return () => clearTimeout(timer);
  },
});

/**
 * Returns a request handler that builds the production API from `source` on its first request.
 * When the build throws (an `EnvError` for a bad environment), that request answers the masked
 * 500 `internal` error body and writes one `api.request` wide event with `exitReason:
 * "api_build_failed"` and the error as its cause; the failed build is not kept, so the next
 * request builds again.
 */
export function createApiRequestHandler(source: EnvSource, io: ServerIo) {
  let api: ReturnType<typeof createProductionApi> | undefined;
  return (request: Request): Promise<Response> | Response => {
    if (api === undefined) {
      try {
        api = createProductionApi(source, io);
      } catch (error) {
        return answerBuildFailure(request, error, io.write);
      }
    }
    return api.fetch(request);
  };
}

/**
 * The composition root: validates the environment with `@streetthai/env`, then wires Neon
 * Postgres (Bun `SQL` + Drizzle), Better Auth, the Resend EU email sender, the wall clock and
 * random UUIDs into `createApi`. Throws an `EnvError` naming every missing key.
 */
export function createProductionApi(source: EnvSource, io: ServerIo) {
  const env = parseEnv(source);
  const db = drizzle({ connection: { url: env.DATABASE_URL, max: databasePoolSize } });
  const logger = createWideEventLogger({ now, write: io.write });
  const emailSender = createResendEmailSender({ apiKey: env.RESEND_API_KEY, fetch: io.fetch });
  const entitlements = drizzleEntitlementStore(db, {
    learnerExists: async (tx, learnerId) => {
      const rows = await tx
        .select({ id: authSchema.user.id })
        .from(authSchema.user)
        .where(eq(authSchema.user.id, learnerId))
        .limit(1);
      return rows.length > 0;
    },
  });
  const paddle = createPaddleSubscriptions({
    environment: env.PADDLE_ENVIRONMENT,
    apiKey: env.PADDLE_API_KEY,
    productPriceId: env.PADDLE_PRICE_PASS_90D,
    fetch: io.fetch,
  });
  const place = placesThatSell.find((name) => name === env.RAILWAY_ENVIRONMENT_NAME);

  function createKeeper(name: string) {
    const pass = createPassKeeper({
      now,
      logger,
      store: entitlements,
      paddle,
      place: name,
      emailSender,
      emailFrom: env.EMAIL_FROM,
      alarmTo: supportEmail,
      appUrl: env.BETTER_AUTH_URL,
      emailOf: async (learnerId) => {
        const [user] = await db
          .select({ email: authSchema.user.email })
          .from(authSchema.user)
          .where(eq(authSchema.user.id, learnerId))
          .limit(1);
        return user?.email ?? null;
      },
    });
    const wake = keepLooking(
      () =>
        db.transaction(async (tx) => {
          const [lock] = await tx
            .select({ isOurs: sql<boolean>`pg_try_advisory_xact_lock(${lookLockId})` })
            .from(sql`(select 1) as one`);
          return lock?.isOurs === true ? pass.look() : null;
        }),
      { now, setTimer: io.setTimer, logger },
    );
    wake();
    return { place: name, pass, wake };
  }

  return createApi({
    now,
    generateId: () => crypto.randomUUID(),
    logger,
    auth: {
      database: drizzleAuthDatabase(db),
      emailSender,
      emailFrom: env.EMAIL_FROM,
      secret: env.BETTER_AUTH_SECRET,
      baseURL: env.BETTER_AUTH_URL,
    },
    entitlements,
    progress: drizzleProgressStore(db),
    pass: {
      isOffered: isMonthlyPassReady && env.PADDLE_ENVIRONMENT === "sandbox",
      paddle,
      keeper: place === undefined ? null : createKeeper(place),
    },
    paddle: {
      webhookSecret: env.PADDLE_WEBHOOK_SECRET,
      checkoutConfig: {
        environment: env.PADDLE_ENVIRONMENT,
        clientToken: env.PADDLE_CLIENT_TOKEN,
        prices: {
          pass90d: env.PADDLE_PRICE_PASS_90D,
          monthly: env.PADDLE_PRICE_MONTHLY,
          annual: env.PADDLE_PRICE_ANNUAL,
        },
      },
    },
  });
}

/**
 * Sends email through the Resend HTTP API. The sending domain is registered in Resend's EU
 * region, so mail is processed and sent from the EU. A refusal throws an `EmailNotSentError`
 * carrying only the HTTP status, never the recipient or Resend's response body.
 */
export function createResendEmailSender({
  apiKey,
  fetch: send,
}: ResendEmailSenderOptions): EmailSender {
  return {
    async send({ from, to, subject, text }) {
      const response = await send(resendEmailsUrl, {
        method: "POST",
        headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
        body: JSON.stringify({ from, to: [to], subject, text }),
      });
      if (!response.ok) throw new EmailNotSentError(response.status);
    },
  };
}

/**
 * Resend refused an email.
 */
export class EmailNotSentError extends Error {
  readonly status: number;

  constructor(status: number) {
    super(`Resend refused the email with HTTP ${status}`);
    this.name = "EmailNotSentError";
    this.status = status;
  }
}

function answerBuildFailure(request: Request, error: unknown, write: ServerIo["write"]): Response {
  const evt = createWideEventLogger({ now, write }).startEvent("api.request");
  try {
    const apiError = toApiError(error);
    evt.set({
      method: request.method,
      path: new URL(request.url).pathname,
      exitReason: "api_build_failed",
      status: apiError.status,
    });
    evt.setError(apiError);
    return Response.json(apiError.toBody(), { status: apiError.status });
  } finally {
    evt.emit();
  }
}

const now = () => new Date();
/**
 * The pages that sell the monthly Pass turn this on together with taking the old offer away. Live payments
 * stay off as long as the offer also asks for the sandbox, until Paddle and a lawyer have answered (TOM-203).
 */
const isMonthlyPassReady: boolean = false;
/** The Railway environments that sell. A preview shares the database of staging, so it never looks. */
const placesThatSell = ["staging", "production"] as const;
const lookLockId = 203;
const resendEmailsUrl = "https://api.resend.com/emails";
const databasePoolSize = 5;
