import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { EnvError, envKeys, parseEnv, type EnvSource } from "../index.ts";

const SECRET = "sk-very-secret-value-that-must-never-leak-0123456789";

const valid: EnvSource = {
  DATABASE_URL: "postgresql://app:pw@ep-x.eu-central-1.aws.neon.tech/streetthai?sslmode=require",
  BETTER_AUTH_URL: "https://staging.streetthai.app",
  BETTER_AUTH_SECRET: SECRET,
  RESEND_API_KEY: "re_123",
  EMAIL_FROM: "StreetThai <hello@mail.streetthai.app>",
  PADDLE_ENVIRONMENT: "sandbox",
  PADDLE_API_KEY: "pdl_sdbx_apikey_123",
  PADDLE_CLIENT_TOKEN: "test_123",
  PADDLE_WEBHOOK_SECRET: "pdl_ntfset_123",
  PADDLE_PRICE_PASS_90D: "pri_1",
  PADDLE_PRICE_MONTHLY: "pri_2",
  PADDLE_PRICE_ANNUAL: "pri_3",
  AUDIO_PUBLIC_BASE_URL: "https://audio.streetthai.app",
};

const problemsOf = (source: EnvSource): readonly string[] => {
  try {
    parseEnv(source);
  } catch (error) {
    if (error instanceof EnvError) return error.problems;
    throw error;
  }
  throw new Error("expected parseEnv to throw");
};

const messageOf = (source: EnvSource): string => {
  try {
    parseEnv(source);
  } catch (error) {
    if (error instanceof EnvError) return error.message;
    throw error;
  }
  throw new Error("expected parseEnv to throw");
};

test("a complete environment parses", () => {
  expect(parseEnv(valid).PADDLE_ENVIRONMENT).toBe("sandbox");
});

test("every missing key is named in one error, but for the one that Railway writes itself", () => {
  const problems = problemsOf({});
  const requiredKeys = envKeys().filter((key) => key !== "RAILWAY_ENVIRONMENT_NAME");
  expect(problems).toHaveLength(requiredKeys.length);
  for (const key of requiredKeys) {
    expect(problems.some((p) => p.startsWith(`${key} `))).toBe(true);
  }
});

test("a blank value counts as missing", () => {
  expect(problemsOf({ ...valid, RESEND_API_KEY: "   " })).toEqual(["RESEND_API_KEY is missing"]);
});

test("a short auth secret is rejected without echoing it", () => {
  const problems = problemsOf({ ...valid, BETTER_AUTH_SECRET: "short-secret" });
  expect(problems).toEqual(["BETTER_AUTH_SECRET must be at least 32 characters"]);
});

test("the error message never contains a value", () => {
  const leaky = {
    ...valid,
    DATABASE_URL: `mysql://${SECRET}@host/db`,
    PADDLE_PRICE_ANNUAL: SECRET,
  };
  expect(() => parseEnv(leaky)).toThrow(EnvError);
  expect(problemsOf(leaky).join("\n")).not.toContain(SECRET);
  expect(messageOf(leaky)).not.toContain(SECRET);
});

test("a live Paddle key is refused in sandbox", () => {
  expect(
    problemsOf({
      ...valid,
      PADDLE_API_KEY: "pdl_live_apikey_123",
      PADDLE_CLIENT_TOKEN: "live_123",
    }),
  ).toEqual([
    "PADDLE_API_KEY must start with pdl_sdbx_ when PADDLE_ENVIRONMENT is sandbox",
    "PADDLE_CLIENT_TOKEN must start with test_ when PADDLE_ENVIRONMENT is sandbox",
  ]);
});

test("a sandbox Paddle key is refused in production", () => {
  expect(problemsOf({ ...valid, PADDLE_ENVIRONMENT: "production" })).toEqual([
    "PADDLE_API_KEY must start with pdl_live_ when PADDLE_ENVIRONMENT is production",
    "PADDLE_CLIENT_TOKEN must start with live_ when PADDLE_ENVIRONMENT is production",
  ]);
});

test(".env.example lists every key with an empty value", () => {
  const example = readFileSync(new URL("../../../.env.example", import.meta.url), "utf8");
  const assigned = new Map(
    example
      .split("\n")
      .filter((line) => /^[A-Z0-9_]+=/.test(line))
      .map(
        (line) => [line.slice(0, line.indexOf("=")), line.slice(line.indexOf("=") + 1)] as const,
      ),
  );
  expect(envKeys().filter((key) => assigned.get(key) !== "")).toEqual([]);
});
