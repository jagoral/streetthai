import {
  createApi,
  createMemoryLearnerSettingsStore,
  createScriptedLanguageModel,
  createSessionAccessTokenVerifier,
  type AuthHandoff,
} from "@streetthai/api";
import { memoryAdapter } from "better-auth/adapters/memory";
import { expect, test } from "vitest";
import { createAuth } from "../src/server/auth.ts";

test("email code sign-in gives a bearer session that opens protected routes", async () => {
  const { api, inbox } = createAuthTestApi();

  expect(await send(api, "/learner")).toMatchObject({
    status: 401,
    body: { error: { code: "unauthorized", issues: [] } },
  });
  expect(await send(api, "/learner", { token: "forged" })).toMatchObject({
    status: 401,
    body: { error: { code: "unauthorized" } },
  });

  const token = await signInWithEmailCode(api, inbox, "learner@example.com");
  const learner = await send(api, "/learner", { token });
  expect(learner.status).toBe(200);
});

test("a one-time token hands the same session from a Safari tab to the installed app, once", async () => {
  const { api, inbox } = createAuthTestApi();
  const safariToken = await signInWithEmailCode(api, inbox, "learner@example.com");
  const handoffId = "h".repeat(43);

  expect((await send(api, `/auth-handoff/${handoffId}/claim`, { method: "POST" })).status).toBe(
    404,
  );
  const completed = await send(api, `/auth-handoff/${handoffId}/complete`, {
    method: "POST",
    token: safariToken,
  });
  expect(completed.status).toBe(200);

  const claimed = await send(api, `/auth-handoff/${handoffId}/claim`, { method: "POST" });
  expect(claimed.status).toBe(200);
  const verified = await api.handle(
    jsonRequest("/auth/one-time-token/verify", { token: oneTimeTokenOf(claimed.body) }),
  );
  const appToken = verified.headers.get("set-auth-token");
  expect(appToken).not.toBeNull();
  expect(appToken).toBe(safariToken);

  const [safari, app] = await Promise.all([
    send(api, "/learner", { token: safariToken }),
    send(api, "/learner", { token: appToken ?? "" }),
  ]);
  expect(app.body).toEqual(safari.body);
  expect((await send(api, `/auth-handoff/${handoffId}/claim`, { method: "POST" })).status).toBe(
    404,
  );
});

function createAuthTestApi() {
  const inbox: { to: string; text: string }[] = [];
  const auth = createAuth({
    env: { authBaseUrl: "http://localhost", BETTER_AUTH_SECRET: "test-secret-".repeat(4) },
    database: memoryAdapter({ user: [], session: [], account: [], verification: [] }),
    sendEmail: async (message) => {
      inbox.push(message);
    },
  });
  const handoffs = new Map<string, string>();
  const authHandoff: AuthHandoff = {
    async complete({ handoffId, accessToken }) {
      const { token } = await auth.api.generateOneTimeToken({
        headers: new Headers({ authorization: `Bearer ${accessToken}` }),
      });
      handoffs.set(handoffId, token);
    },
    async claim(handoffId) {
      const token = handoffs.get(handoffId);
      handoffs.delete(handoffId);
      return token;
    },
  };
  const api = createApi({
    now,
    generateId: () => "id-1",
    languageModel: createScriptedLanguageModel({ chunks: [], waitBetweenChunks: async () => {} }),
    verifyAccessToken: createSessionAccessTokenVerifier((headers) =>
      auth.api.getSession({ headers }),
    ),
    learnerSettingsStore: createMemoryLearnerSettingsStore({ now }),
    authHandler: auth.handler,
    authHandoff,
  });
  return { api, inbox };
}

type TestApi = ReturnType<typeof createAuthTestApi>["api"];

async function signInWithEmailCode(
  api: TestApi,
  inbox: { to: string; text: string }[],
  email: string,
): Promise<string> {
  const sent = await api.handle(
    jsonRequest("/auth/email-otp/send-verification-otp", { email, type: "sign-in" }),
  );
  expect(sent.status).toBe(200);
  const code = /\b(\d{6})\b/.exec(inbox.at(-1)?.text ?? "")?.[1] ?? "";
  const signedIn = await api.handle(jsonRequest("/auth/sign-in/email-otp", { email, otp: code }));
  expect(signedIn.status).toBe(200);
  return signedIn.headers.get("set-auth-token") ?? "";
}

async function send(
  api: TestApi,
  path: string,
  { method = "GET", token }: { method?: string; token?: string } = {},
) {
  const headers = new Headers();
  if (token !== undefined) headers.set("authorization", `Bearer ${token}`);
  const response = await api.handle(
    new Request(`http://localhost/api/v1${path}`, { method, headers }),
  );
  return { status: response.status, body: await response.json() };
}

function jsonRequest(path: string, body: unknown): Request {
  return new Request(`http://localhost/api/v1${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: "http://localhost" },
    body: JSON.stringify(body),
  });
}

function oneTimeTokenOf(body: unknown): string {
  return typeof body === "object" && body !== null && "oneTimeToken" in body
    ? String(body.oneTimeToken)
    : "";
}

function now(): Date {
  return new Date("2026-12-06T12:00:00.000Z");
}
