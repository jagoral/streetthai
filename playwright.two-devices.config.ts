import { defineConfig, devices } from "@playwright/test";

const host = "127.0.0.1";
/** The port that the server printed. Playwright reads this file again in each worker, with the port set. */
const baseURL = `http://${host}:${process.env["TWO_DEVICES_PORT"]}`;

/**
 * Two devices of one account against the production API on a real Postgres: `bun run verify:two-devices`. It needs
 * `DATABASE_URL`, the address of an empty database on this computer that may be thrown away. That command builds the app
 * first.
 */
export default defineConfig({
  testDir: "e2e/two-devices",
  testMatch: "*.devices.ts",
  retries: 0,
  forbidOnly: true,
  fullyParallel: true,
  workers: 2,
  globalTimeout: 150_000,
  // A test opens the app up to twenty times on two devices.
  timeout: 90_000,
  // A sign-out waits three seconds for the account at most, and then the app loads anew.
  expect: { timeout: 10_000 },
  use: {
    baseURL,
    timezoneId: "UTC",
    locale: "en-US",
    reducedMotion: "reduce",
    serviceWorkers: "block",
  },
  projects: [
    {
      name: "api",
      testMatch: "same-moment.devices.ts",
      use: { extraHTTPHeaders: { origin: baseURL } },
    },
    ...[devices["Desktop Chrome"], devices["Desktop Safari"]].map((device) => ({
      name: device.defaultBrowserType,
      testIgnore: "same-moment.devices.ts",
      use: {
        ...device,
        // PLATFORM: Chromium waits for the sound device of the computer, and a clip never ends while that is stuck.
        ...(device.defaultBrowserType === "chromium" && {
          launchOptions: { args: ["--disable-audio-output"] },
        }),
      },
    })),
  ],
  webServer: {
    name: "app",
    command: "bun apps/web/tests/two-devices-server.ts",
    env: { HOST: host },
    timeout: 30_000,
    wait: { stdout: /Two devices on: (?<two_devices_port>\d+)/ },
  },
});
