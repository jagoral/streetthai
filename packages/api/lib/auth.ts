import type { WideEventFields } from "@streetthai/logging";
import { betterAuth, type BetterAuthOptions } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { memoryAdapter } from "better-auth/adapters/memory";
import { bearer, emailOTP } from "better-auth/plugins";
import { status } from "elysia";
import * as authSchema from "../auth-schema.ts";
import { ApiError, type ApiErrorCode } from "./errors.ts";
import { parseAuthRefusal } from "./parse/auth-refusal.ts";

/**
 * One email the API sends, handed to the injected `EmailSender`.
 */
export interface OutgoingEmail {
  from: string;
  to: string;
  subject: string;
  text: string;
}

/**
 * Delivers outgoing email: Resend in production, an in-memory fake in tests. A rejection fails
 * the request that sent the email.
 */
export interface EmailSender {
  send(email: OutgoingEmail): Promise<void>;
}

/**
 * Where Better Auth keeps users, sessions, accounts and verifications: `drizzleAuthDatabase(db)`
 * in production, `memoryAuthDatabase()` in tests.
 */
export type AuthDatabase = NonNullable<BetterAuthOptions["database"]>;

/**
 * Everything sign-in needs from the composition root. `secret` signs sessions (at least 32
 * characters); `baseURL` is the public origin the API is served from.
 */
export interface AuthAdapters {
  database: AuthDatabase;
  emailSender: EmailSender;
  emailFrom: string;
  secret: string;
  baseURL: string;
}

/**
 * `AuthAdapters` plus the ID generator `createApi` injects for Better Auth rows.
 */
export interface AuthDependencies extends AuthAdapters {
  generateId: () => string;
}

/**
 * The request's wide event, where `handle` records a refused auth call's status and code.
 */
export interface AuthWideEvent {
  set: (fields: WideEventFields) => void;
}

/**
 * The signed-in learner behind a bearer session.
 */
export interface Learner {
  learnerId: string;
  email: string;
}

/**
 * Stores Better Auth's tables through a Drizzle Postgres database built over `authSchema`.
 */
export function drizzleAuthDatabase(db: Parameters<typeof drizzleAdapter>[0]): AuthDatabase {
  return drizzleAdapter(db, { provider: "pg", schema: authSchema });
}

/**
 * Minimal row shape stored inside `memoryAuthDatabase`.
 */
export interface MemoryAuthRow {
  id: string;
}

/**
 * Backing tables for `memoryAuthDatabase`; Better Auth may replace table arrays on update, so
 * callers inspect `store.user` rather than caching the initial array reference.
 */
export interface MemoryAuthStore {
  [table: string]: MemoryAuthRow[];
  user: MemoryAuthRow[];
  session: MemoryAuthRow[];
  account: MemoryAuthRow[];
  verification: MemoryAuthRow[];
}

/**
 * Stores Better Auth's tables in process memory, empty on every call (or backed by `store` so
 * sibling in-memory stores can check whether a signed-in learner exists).
 */
export function memoryAuthDatabase(
  store: MemoryAuthStore = { user: [], session: [], account: [], verification: [] },
): AuthDatabase {
  return memoryAdapter(store);
}

/**
 * Better Auth with bearer sessions and 6-digit email codes, served under `/api/v1/auth`.
 * `handle` answers an auth request, answering every Better Auth refusal in the error shape while
 * its wide event keeps only the status and codes, never Better Auth's message, which can echo input;
 * `learnerFor` reads the learner behind an `Authorization: Bearer` header, or `null`.
 */
export function createAuth(adapters: AuthDependencies) {
  const auth = betterAuth({
    basePath: "/api/v1/auth",
    baseURL: adapters.baseURL,
    secret: adapters.secret,
    database: adapters.database,
    session: { expiresIn: sessionDays * 24 * 60 * 60 },
    databaseHooks: { session: { create: { after: deleteEndedSessions } } },
    advanced: { database: { generateId: () => adapters.generateId() } },
    plugins: [
      bearer(),
      emailOTP({
        otpLength: emailCodeLength,
        expiresIn: emailCodeTtlMinutes * 60,
        storeOTP: "hashed",
        sendVerificationOTP: ({ email, otp }) =>
          adapters.emailSender.send({
            from: adapters.emailFrom,
            to: email,
            subject: "Your StreetThai sign-in code",
            text: `Your StreetThai sign-in code is ${otp}. It expires in ${emailCodeTtlMinutes} minutes.`,
          }),
      }),
    ],
  });

  return {
    async handle(request: Request, wideEvent: AuthWideEvent) {
      const response = await auth.handler(request);
      if (response.status < 400) return response;
      const refusal = parseAuthRefusal(await response.json().catch(() => ({})));
      wideEvent.set({ authStatus: response.status, authErrorCode: refusal.code ?? null });
      if (response.status >= 500) {
        throw new ApiError("internal", "Something went wrong on our side. Try again later.");
      }
      const refused = new ApiError(
        refusalCodes.get(response.status) ?? "bad-request",
        refusal.message ?? "The sign-in request was refused.",
      );
      wideEvent.set({ error: true, errorCode: refused.code });
      return status(refused.status, refused.toBody());
    },

    async learnerFor(headers: Headers): Promise<Learner | null> {
      const session = await auth.api.getSession({ headers });
      if (session === null) return null;
      return { learnerId: session.user.id, email: session.user.email };
    },
  };
}

type SessionHooks = NonNullable<NonNullable<BetterAuthOptions["databaseHooks"]>["session"]>;
type SessionHook = NonNullable<NonNullable<SessionHooks["create"]>["after"]>;

/**
 * Each sign-in deletes the sessions of everybody that have ended by then, with their IP address and browser. Nothing else
 * does it: after a sign-out without a signal the device no longer knows the token. When it fails, the next sign-in does it.
 */
const deleteEndedSessions: SessionHook = async ({ createdAt }, context) => {
  if (!context) return;
  const { adapter, logger } = context.context;
  try {
    await adapter.deleteMany({
      model: "session",
      where: [{ field: "expiresAt", operator: "lt", value: createdAt }],
    });
  } catch (error) {
    logger.error("the ended sessions could not be deleted", error);
  }
};

/** Counted from the last visit, because each day of use renews it. As long as a Thailand Pass. */
const sessionDays = 90;
const emailCodeLength = 6;
const emailCodeTtlMinutes = 10;

const refusalCodes = new Map<number, ApiErrorCode>([
  [400, "bad-request"],
  [401, "unauthorized"],
  [403, "unauthorized"],
  [404, "not-found"],
  [409, "conflict"],
  [422, "validation"],
]);
