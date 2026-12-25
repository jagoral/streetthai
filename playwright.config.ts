import { defineConfig, devices } from "@playwright/test";

const port = 4310;
const baseURL = `http://localhost:${port}`;
const devPort = 4311;
const devBaseURL = `http://localhost:${devPort}`;
const devOnlySpecs = "*.dev.spec.ts";

export default defineConfig({
  testDir: "e2e",
  testMatch: "*.spec.ts",
  retries: 0,
  forbidOnly: true,
  globalTimeout: 60_000,
  use: {
    baseURL,
    timezoneId: "UTC",
    locale: "en-US",
    reducedMotion: "reduce",
    // PLATFORM: Chromium waits for the sound device of the computer, and a clip never ends while that is stuck.
    launchOptions: { args: ["--disable-audio-output"] },
  },
  projects: [
    { name: "chromium", testIgnore: devOnlySpecs, use: { ...devices["Desktop Chrome"] } },
    {
      // PLATFORM: vite@8 compiles the client on the first visit, which can take longer than a check waits.
      name: "dev-server",
      testMatch: "dev-server.setup.ts",
      use: { ...devices["Desktop Chrome"], baseURL: devBaseURL },
    },
    {
      // React reports hydration attribute mismatches only in development builds.
      name: "chromium-dev",
      dependencies: ["dev-server"],
      testMatch: devOnlySpecs,
      use: { ...devices["Desktop Chrome"], baseURL: devBaseURL },
    },
  ],
  webServer: [
    {
      command: `bun x turbo run build --filter=@streetthai/web && bun apps/web/.output/server/index.mjs`,
      env: { PORT: String(port), NODE_ENV: "production" },
      url: baseURL,
      reuseExistingServer: false,
    },
    {
      command: `bun run --cwd apps/web dev --port ${devPort} --strictPort`,
      url: devBaseURL,
      reuseExistingServer: false,
    },
  ],
});
