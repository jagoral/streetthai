import { defineConfig, devices } from "@playwright/test";

const baseURL = process.env["E2E_REMOTE_ORIGIN"];

export default defineConfig({
  testDir: "e2e",
  testMatch: ["offline-*.spec.ts", "shell.spec.ts"],
  retries: 0,
  forbidOnly: true,
  use: { baseURL, timezoneId: "UTC", locale: "en-US", reducedMotion: "reduce" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
