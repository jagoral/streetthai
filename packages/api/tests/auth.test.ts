import { createWideEventLogger } from "@streetthai/logging";
import { getAuthTables } from "better-auth/db";
import { getTableColumns } from "drizzle-orm";
import { describe, expect, test } from "vitest";
import { apiErrorBodySchema, authSchema, createTestApi, type OutgoingEmail } from "../index.ts";

const emailFrom = "StreetThai <sign-in@streetthai.test>";

const fakeEmailSender = () => {
  const sent: OutgoingEmail[] = [];
  return {
    sent,
    emailSender: {
      send: async (email: OutgoingEmail) => {
        sent.push(email);
      },
    },
  };
};

const recordingLogger = () => {
  const lines: string[] = [];
  const logger = createWideEventLogger({
    now: () => new Date("2026-12-12T09:30:00.000Z"),
    write: (line) => lines.push(line),
  });
  return { logger, events: () => lines.map((line) => JSON.parse(line)) };
};

const signInApi = (overrides: Parameters<typeof createTestApi>[0] = {}) => {
  const outbox = fakeEmailSender();
  const app = createTestApi({
    ...overrides,
    auth: { emailFrom, emailSender: outbox.emailSender },
  });
  return { app, sent: outbox.sent };
};

const postJson = (path: string, body: unknown) =>
  new Request(`http://localhost/api/v1${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

const learnerMe = (authorization?: string) =>
  new Request("http://localhost/api/v1/learner/me", {
    headers: authorization === undefined ? {} : { authorization },
  });

const sentCode = (email: OutgoingEmail | undefined) => email?.text.match(/\b(\d{6})\b/)?.[1] ?? "";

const requestCode = (app: ReturnType<typeof signInApi>["app"], email: string) =>
  app.handle(postJson("/auth/email-otp/send-verification-otp", { email, type: "sign-in" }));

describe("email code sign-in", () => {
  test("requesting a code sends one 6-digit code from EMAIL_FROM", async () => {
    const { app, sent } = signInApi();

    const response = await requestCode(app, "ann@example.com");

    expect(response.status).toBe(200);
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ from: emailFrom, to: "ann@example.com" });
    expect(sentCode(sent[0])).toMatch(/^\d{6}$/);
  });

  test("the right code returns a bearer token that reads the learner", async () => {
    const { app, sent } = signInApi();
    await requestCode(app, "ann@example.com");

    const signIn = await app.handle(
      postJson("/auth/sign-in/email-otp", { email: "ann@example.com", otp: sentCode(sent[0]) }),
    );

    expect(signIn.status).toBe(200);
    const token = signIn.headers.get("set-auth-token") ?? "";
    expect(token).not.toBe("");

    const me = await app.handle(learnerMe(`Bearer ${token}`));

    expect(me.status).toBe(200);
    const body = await me.json();
    expect(body).toEqual({ learnerId: expect.any(String), email: "ann@example.com" });
    expect(body.learnerId).not.toBe("");
  });

  test("a wrong code is refused in the error shape", async () => {
    const { app, sent } = signInApi();
    await requestCode(app, "ann@example.com");
    const wrongCode = sentCode(sent[0]) === "000000" ? "111111" : "000000";

    const response = await app.handle(
      postJson("/auth/sign-in/email-otp", { email: "ann@example.com", otp: wrongCode }),
    );

    expect(response.status).toBeGreaterThanOrEqual(400);
    expect(response.status).toBeLessThan(500);
    expect(response.headers.get("set-auth-token")).toBeNull();
    const body = apiErrorBodySchema.parse(await response.json());
    expect(body.error.issues).toEqual([]);
  });

  test("a wrong code emits one wide event with Better Auth's error code and no message or email", async () => {
    const { logger, events } = recordingLogger();
    const { app } = signInApi({ logger });

    const response = await app.handle(
      postJson("/auth/sign-in/email-otp", { email: "ann@example.com", otp: "000000" }),
    );

    expect(events()).toHaveLength(1);
    expect(events()[0]).toEqual({
      op: "api.request",
      startedAt: "2026-12-12T09:30:00.000Z",
      method: "POST",
      path: "/api/v1/auth/sign-in/email-otp",
      route: "/api/v1/auth/*",
      status: response.status,
      error: true,
      errorCode: "bad-request",
      authStatus: response.status,
      authErrorCode: "INVALID_OTP",
      durationMs: 0,
    });
    expect(JSON.stringify(events())).not.toContain("ann@example.com");
  });

  test("a refused email keeps Better Auth's message on the wire and off the wide event", async () => {
    const { logger, events } = recordingLogger();
    const { app } = signInApi({ logger });

    const response = await requestCode(app, "ann@@example.com");

    expect(apiErrorBodySchema.parse(await response.json()).error.message).toBe("Invalid email");
    expect(events()[0]).toMatchObject({ error: true, authErrorCode: "INVALID_EMAIL" });
    expect(events()[0]).not.toHaveProperty("errorMessage");
    expect(JSON.stringify(events())).not.toContain("ann@@example.com");
  });
});

describe("learner/me", () => {
  const unauthorized = {
    error: { code: "unauthorized", message: expect.any(String), issues: [] },
  };

  test("no token is unauthorized", async () => {
    const response = await signInApi().app.handle(learnerMe());

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual(unauthorized);
  });

  test("an invalid token is unauthorized", async () => {
    const response = await signInApi().app.handle(learnerMe("Bearer not-a-session"));

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual(unauthorized);
  });

  test("a signed-in request records the learner on its wide event", async () => {
    const { logger, events } = recordingLogger();
    const { app, sent } = signInApi({ logger });
    await requestCode(app, "ann@example.com");
    const signIn = await app.handle(
      postJson("/auth/sign-in/email-otp", { email: "ann@example.com", otp: sentCode(sent[0]) }),
    );

    const me = await app.handle(learnerMe(`Bearer ${signIn.headers.get("set-auth-token")}`));

    const { learnerId } = await me.json();
    expect(events().at(-1)).toMatchObject({ route: "/api/v1/learner/me", status: 200, learnerId });
  });
});

describe("auth schema", () => {
  test("has a Drizzle table and column for every Better Auth model field", () => {
    const drizzleTables = new Map(Object.entries(authSchema));
    const columnsOf = (modelName: string) => {
      const drizzleTable = drizzleTables.get(modelName);
      return drizzleTable === undefined ? [] : Object.keys(getTableColumns(drizzleTable));
    };
    const authTables = Object.values(getAuthTables({}));

    expect(authTables.map((table) => table.modelName).toSorted()).toEqual([
      "account",
      "session",
      "user",
      "verification",
    ]);
    for (const table of authTables) {
      expect(columnsOf(table.modelName)).toEqual(
        expect.arrayContaining(["id", ...Object.keys(table.fields)]),
      );
    }
  });
});
