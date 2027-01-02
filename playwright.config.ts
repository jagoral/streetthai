import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:net";
import { defineConfig, devices } from "@playwright/test";

/** One exact address: at `localhost` Bun moves a second server aside to another address with the same port. */
const host = "127.0.0.1";
/** The port that the app server printed. Playwright reads this file again in each worker, with the port set. */
const baseURL = `http://${host}:${process.env["E2E_APP_PORT"]}`;
// PLATFORM: nitro@3.0.261103-rc turns port 0 of a dev server, any free one, into 3000. Repaired in 3.0.26122300.
const devPort = (process.env["E2E_DEV_PORT"] ??= await freePort());
const devBaseURL = `http://${host}:${devPort}`;
const devOnlySpecs = "*.dev.spec.ts";
const chosen = process.env["E2E_PROJECT"];

const parts = [
  {
    // React reports hydration attribute mismatches only in development builds. It stands first, because its server
    // still compiles while the other flows run.
    project: {
      name: "chromium-dev",
      testMatch: devOnlySpecs,
      use: { ...devices["Desktop Chrome"], baseURL: devBaseURL },
    },
    server: {
      name: "dev",
      command: `bun run --cwd apps/web dev --host ${host} --port ${devPort} --strictPort`,
      env: { NO_COLOR: "1" },
      // Vite prints this at once. Its first page waits until Vite has compiled it, and no other flow has to.
      wait: { stdout: new RegExp(`Local: +${devBaseURL}`) },
    },
  },
  {
    project: {
      name: "chromium",
      testIgnore: devOnlySpecs,
      use: { ...devices["Desktop Chrome"] },
    },
    server: {
      name: "app",
      command: `bun x turbo run build --filter=@streetthai/web && bun apps/web/.output/server/index.mjs`,
      env: { HOST: host, PORT: "0", NODE_ENV: "production" },
      wait: { stdout: /Listening on: http:\/\/127\.0\.0\.1:(?<e2e_app_port>\d+)/ },
    },
  },
].filter(({ project }) => chosen === undefined || project.name === chosen);
assert(parts.length > 0, `No project has the name ${chosen}.`);

export default defineConfig({
  testDir: "e2e",
  testMatch: "*.spec.ts",
  retries: 0,
  forbidOnly: true,
  // Each flow has a browser context of its own. One file of 28 flows ran them one by one, alone at the end.
  fullyParallel: true,
  globalTimeout: 60_000,
  workers: 3,
  use: {
    baseURL,
    timezoneId: "UTC",
    locale: "en-US",
    reducedMotion: "reduce",
    // PLATFORM: Chromium waits for the sound device of the computer, and a clip never ends while that is stuck.
    launchOptions: { args: ["--disable-audio-output"] },
  },
  projects: parts.map(({ project }) => project),
  // Each run waits for the line of its own server. An address could be answered by the server of another run.
  webServer: parts.map(({ server }) => server),
});

async function freePort(): Promise<string> {
  const server = createServer().listen(0, host);
  await once(server, "listening");
  const address = server.address();
  server.close();
  assert(typeof address === "object" && address !== null, "The computer gave no free port.");
  return String(address.port);
}
