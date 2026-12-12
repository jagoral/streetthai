import assert from "node:assert/strict";
import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "vitest";

const webDir = join(dirname(fileURLToPath(import.meta.url)), "..", "apps/web");
const serverEntry = join(webDir, ".output/server/index.mjs");
const serverEnv = {
  PORT: "0",
  HOST: "127.0.0.1",
  DATABASE_URL: "postgresql://app:pw@127.0.0.1:1/streetthai",
  BETTER_AUTH_URL: "http://127.0.0.1",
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

test("the built apps/web server forwards /api/v1/* to the API, in its error shape", async () => {
  assert.ok(
    existsSync(serverEntry),
    "apps/web/.output is missing; run this test through turbo (bun run check), which builds apps/web first",
  );
  const server = spawn(process.execPath, [serverEntry], {
    cwd: webDir,
    env: { PATH: process.env["PATH"] ?? "", ...serverEnv },
  });
  try {
    const origin = await listeningOrigin(server);

    const health = await fetch(new URL("/api/v1/health", origin));
    expect(health.status).toBe(200);
    expect(await health.json()).toMatchObject({ status: "ok" });

    const missing = await fetch(new URL("/api/v1/no-such-route", origin), { method: "POST" });
    expect(missing.status).toBe(404);
    expect(await missing.json()).toMatchObject({ error: { code: "not-found", issues: [] } });
  } finally {
    server.kill();
  }
});

function listeningOrigin(server: ChildProcessWithoutNullStreams): Promise<string> {
  return new Promise((resolve, reject) => {
    let output = "";
    server.stdout.on("data", (chunk: Buffer) => {
      output += chunk.toString();
      const origin = /Listening on: (http:\/\/[^\s/]+)/.exec(output)?.[1];
      if (origin !== undefined) resolve(origin);
    });
    server.on("exit", (code) => reject(new ServerExitedError(code)));
  });
}

class ServerExitedError extends Error {
  constructor(code: number | null) {
    super(`the apps/web server exited with code ${code} before listening`);
    this.name = "ServerExitedError";
  }
}
