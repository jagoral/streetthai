import {
  createApi,
  createScriptedLanguageModel,
  createSessionAccessTokenVerifier,
  type AuthHandoff,
} from "@streetthai/api";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { and, eq, gt } from "drizzle-orm";
import { createAuth, type Auth } from "./auth.ts";
import { createDatabase, type Database } from "./db.ts";
import * as schema from "./db/schema.ts";
import { authHandoff } from "./db/schema.ts";
import { createPgLearnerSettingsStore } from "./learner-settings-pg-store.ts";
import { parsePlatformEnv } from "./platform-env.ts";

/**
 * Server composition root, built on the first request so a build or prerender never needs
 * runtime secrets. Served by `routes/api/$.ts`.
 */
export function handleApiRequest(request: Request): Promise<Response> | Response {
  api ??= buildApi();
  return api.fetch(request);
}

let api: ReturnType<typeof buildApi> | undefined;

function buildApi() {
  const env = parsePlatformEnv(process.env);
  const db = createDatabase(env.DATABASE_URL);
  const auth = createAuth({
    env,
    database: drizzleAdapter(db, { provider: "pg", schema }),
    sendEmail: (message) => sendWithResend(env, message),
  });
  return createApi({
    now,
    generateId: () => crypto.randomUUID(),
    // SHORTCUT: a scripted 3-chunk fake model, no real decode; replace when the Capture decoder ships.
    languageModel: createScriptedLanguageModel({
      chunks: ["Sa", "wat", "dee"],
      waitBetweenChunks: () => new Promise((resolve) => setTimeout(resolve, 300)),
    }),
    verifyAccessToken: createSessionAccessTokenVerifier((headers) =>
      auth.api.getSession({ headers }),
    ),
    learnerSettingsStore: createPgLearnerSettingsStore({ db, now }),
    authHandler: auth.handler,
    authHandoff: createPgAuthHandoff({ db, auth }),
    paddleWebhook: {
      webhookSecret: process.env["PADDLE_WEBHOOK_SECRET"],
      onEvent: (event) => console.log(JSON.stringify({ event: "paddle.webhook", ...event })),
    },
  });
}

function createPgAuthHandoff({ db, auth }: { db: Database; auth: Auth }): AuthHandoff {
  return {
    async complete({ handoffId, accessToken }) {
      const { token } = await auth.api.generateOneTimeToken({
        headers: new Headers({ authorization: `Bearer ${accessToken}` }),
      });
      const row = {
        handoffHash: await sha256(handoffId),
        oneTimeToken: token,
        expiresAt: new Date(now().getTime() + HANDOFF_TTL_MS),
      };
      await db
        .insert(authHandoff)
        .values(row)
        .onConflictDoUpdate({ target: authHandoff.handoffHash, set: row });
    },
    async claim(handoffId) {
      const [claimed] = await db
        .delete(authHandoff)
        .where(
          and(
            eq(authHandoff.handoffHash, await sha256(handoffId)),
            gt(authHandoff.expiresAt, now()),
          ),
        )
        .returning();
      return claimed?.oneTimeToken ?? undefined;
    },
  };
}

const HANDOFF_TTL_MS = 3 * 60_000;

function now(): Date {
  return new Date();
}

async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Buffer.from(digest).toString("base64url");
}

async function sendWithResend(
  env: { RESEND_API_KEY: string; EMAIL_FROM: string },
  message: { to: string; subject: string; text: string },
): Promise<void> {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({ from: env.EMAIL_FROM, ...message }),
  });
  if (!response.ok) throw new EmailNotSentError(response.status, await response.text());
}

class EmailNotSentError extends Error {
  override readonly name = "EmailNotSentError";

  constructor(status: number, body: string) {
    super(`Resend refused the email with ${status}: ${body}`);
  }
}
