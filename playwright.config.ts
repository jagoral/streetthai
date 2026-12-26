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
  workers: 3,
  use: {
    baseURL,
    timezoneId: "UTC",
    locale: "en-US",
    reducedMotion: "reduce",
    // PLATFORM: Chromium waits for the sound device of the computer, and a clip never ends while that is stuck.
    launchOptions: { args: ["--disable-audio-output"] },
  },
  projects: [
    {
      // React reports hydration attribute mismatches only in development builds. It stands first, because its server
      // still compiles while the other flows run.
      name: "chromium-dev",
      testMatch: devOnlySpecs,
      use: { ...devices["Desktop Chrome"], baseURL: devBaseURL },
    },
    { name: "chromium", testIgnore: devOnlySpecs, use: { ...devices["Desktop Chrome"] } },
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
      // The server answers this at once. Its first page waits until Vite has compiled it, and no other flow has to.
      url: `${devBaseURL}/@vite/client`,
      reuseExistingServer: false,
    },
  ],
});
