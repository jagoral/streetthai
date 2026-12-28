import { EnvError, type EnvSource } from "@streetthai/env";
import { expect, test } from "vitest";
import {
  createApiRequestHandler,
  createProductionApi,
  createResendEmailSender,
  EmailNotSentError,
  type ServerIo,
} from "../src/server/api.ts";

const validEnv: EnvSource = {
  DATABASE_URL: "postgresql://app:pw@127.0.0.1:1/streetthai",
  BETTER_AUTH_URL: "http://localhost:3000",
  BETTER_AUTH_SECRET: "streetthai-test-secret-not-for-production-use",
  RESEND_API_KEY: "re_test_key",
  EMAIL_FROM: "StreetThai <sign-in@mail.streetthai.test>",
  PADDLE_ENVIRONMENT: "sandbox",
  PADDLE_API_KEY: "pdl_sdbx_apikey_123",
  PADDLE_CLIENT_TOKEN: "test_123",
  PADDLE_WEBHOOK_SECRET: "pdl_ntfset_123",
  PADDLE_PRICE_PASS_90D: "pri_1",
  PADDLE_PRICE_MONTHLY: "pri_2",
  PADDLE_PRICE_ANNUAL: "pri_3",
  AUDIO_PUBLIC_BASE_URL: "https://audio.streetthai.test",
};

const envValues = Object.values(validEnv).filter((value) => value !== undefined);

interface RecordedCall {
  input: string;
  init: RequestInit;
}

const setTimer: ServerIo["setTimer"] = () => () => {};

const recordingFetch = (status: number) => {
  const calls: RecordedCall[] = [];
  const fetch: ServerIo["fetch"] = async (input, init) => {
    calls.push({ input, init });
    return new Response(JSON.stringify({ message: "learner@example.com is not allowed" }), {
      status,
    });
  };
  return { fetch, calls };
};

const email = {
  from: "StreetThai <sign-in@mail.streetthai.test>",
  to: "learner@example.com",
  subject: "Your StreetThai sign-in code",
  text: "Your StreetThai sign-in code is 123456.",
};

test("the Resend sender posts one JSON email with the API key as a bearer token", async () => {
  const { fetch, calls } = recordingFetch(200);

  await createResendEmailSender({ apiKey: "re_test_key", fetch }).send(email);

  expect(calls).toHaveLength(1);
  const [call] = calls;
  expect(call?.input).toBe("https://api.resend.com/emails");
  expect(call?.init.method).toBe("POST");
  expect(call?.init.headers).toEqual({
    authorization: "Bearer re_test_key",
    "content-type": "application/json",
  });
  expect(JSON.parse(String(call?.init.body))).toEqual({ ...email, to: [email.to] });
});

test("a Resend refusal throws EmailNotSentError with the status and no recipient or body", async () => {
  const { fetch } = recordingFetch(422);

  const sent = createResendEmailSender({ apiKey: "re_test_key", fetch }).send(email);

  await expect(sent).rejects.toBeInstanceOf(EmailNotSentError);
  await expect(sent).rejects.toMatchObject({ status: 422 });
  const error = await sent.catch((caught: unknown) => caught);
  expect(String(error instanceof Error ? error.message : error)).not.toContain("learner@");
});

test("the production API serves /api/v1/health and writes one api.request wide event", async () => {
  const lines: string[] = [];
  const { fetch, calls } = recordingFetch(200);
  const api = createProductionApi(validEnv, {
    fetch,
    write: (line) => lines.push(line),
    setTimer,
  });

  const response = await api.handle(new Request("http://localhost:3000/api/v1/health"));

  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({ status: "ok" });
  expect(lines.map((line) => JSON.parse(line))).toEqual([
    expect.objectContaining({ op: "api.request", path: "/api/v1/health", status: 200 }),
  ]);
  expect(calls).toEqual([]);
});

test("a bad environment answers the first request with the masked internal error and retries the build", async () => {
  const lines: string[] = [];
  const { RESEND_API_KEY: _resendApiKey, ...withoutResend } = validEnv;
  const source: Record<string, string | undefined> = { ...withoutResend };
  const handle = createApiRequestHandler(source, {
    fetch: recordingFetch(200).fetch,
    write: (line) => lines.push(line),
    setTimer,
  });

  const refused = await handle(new Request("http://localhost:3000/api/v1/health"));

  expect(refused.status).toBe(500);
  const refusedText = await refused.text();
  expect(JSON.parse(refusedText)).toEqual({
    error: { code: "internal", message: expect.any(String), issues: [] },
  });
  for (const leak of ["RESEND_API_KEY", "EnvError", "environment", ".ts:", ...envValues]) {
    expect(refusedText).not.toContain(leak);
  }
  expect(lines.map((line) => JSON.parse(line))).toEqual([
    expect.objectContaining({
      op: "api.request",
      method: "GET",
      path: "/api/v1/health",
      status: 500,
      exitReason: "api_build_failed",
      error: true,
      errorCode: "internal",
      causeName: "EnvError",
      causeMessage: expect.stringContaining("RESEND_API_KEY"),
    }),
  ]);
  for (const value of envValues) expect(lines.join("\n")).not.toContain(value);

  source["RESEND_API_KEY"] = "re_test_key";
  const served = await handle(new Request("http://localhost:3000/api/v1/health"));

  expect(served.status).toBe(200);
  expect(lines).toHaveLength(2);
});

test("the production API refuses to build without a valid environment", () => {
  const { fetch } = recordingFetch(200);
  const { RESEND_API_KEY: _resendApiKey, ...withoutResend } = validEnv;

  expect(() => createProductionApi(withoutResend, { fetch, write: () => {}, setTimer })).toThrow(
    EnvError,
  );
});

test("the production API serves /api/v1/checkout/config from env and guards webhooks and entitlement routes", async () => {
  const { fetch } = recordingFetch(200);
  const api = createProductionApi(validEnv, { fetch, write: () => {}, setTimer });

  const configResponse = await api.handle(
    new Request("http://localhost:3000/api/v1/checkout/config"),
  );
  const configText = await configResponse.text();
  expect(configResponse.status).toBe(200);
  expect(JSON.parse(configText)).toEqual({
    environment: "sandbox",
    clientToken: "test_123",
    prices: { pass90d: "pri_1", monthly: "pri_2", annual: "pri_3" },
    isMonthlyPassOffered: false,
  });
  expect(configText).not.toContain("pdl_sdbx_apikey_123");
  expect(configText).not.toContain("pdl_ntfset_123");

  const unsignedWebhook = await api.handle(
    new Request("http://localhost:3000/api/v1/webhooks/paddle", {
      method: "POST",
      body: "{}",
    }),
  );
  expect(unsignedWebhook.status).toBe(401);

  const unauthEntitlement = await api.handle(
    new Request("http://localhost:3000/api/v1/learner/entitlement"),
  );
  expect(unauthEntitlement.status).toBe(401);
});

test("only staging and production look after subscriptions, never a preview or a computer at home", async () => {
  const placesThatLook: string[] = [];
  for (const place of ["staging", "production", "thai-app-pr-12", "Staging", "", undefined]) {
    const looked = await new Promise<boolean>((resolve) => {
      createProductionApi(
        { ...validEnv, RAILWAY_ENVIRONMENT_NAME: place },
        {
          fetch: recordingFetch(200).fetch,
          write: (line) => {
            if (line.includes("pass.look")) resolve(true);
          },
          setTimer: () => () => {},
        },
      );
      setTimeout(() => resolve(false), 200);
    });
    if (looked) placesThatLook.push(place ?? "none");
  }

  expect(placesThatLook).toEqual(["staging", "production"]);
});
