import tailwindcss from "@tailwindcss/vite";
import { playwright } from "@vitest/browser-playwright";
import { configDefaults, defineConfig } from "vitest/config";
import { EvenSequencer } from "./tools/vitest/even-sequencer.ts";
import { importGraph } from "./tools/vitest/import-graph.ts";
import { browserTests, chosen, packReaders } from "./tools/vitest/pack-readers.ts";
import { StuckSuiteReporter } from "./tools/vitest/stuck-suite-reporter.ts";
import { SuiteBudgetReporter } from "./tools/vitest/suite-budget-reporter.ts";

const exclude = [
  ...configDefaults.exclude,
  ".agents/**",
  ".claude/**",
  "internal-docs/**",
  ".product-docs/**",
];

const readers = packReaders(import.meta.dirname);

export default defineConfig({
  test: {
    retry: 0,
    sequence: { sequencer: EvenSequencer },
    reporters: [
      ...configDefaults.reporters,
      new SuiteBudgetReporter({ budgetMs: 60_000, shardBudgetMs: 90_000 }),
      new StuckSuiteReporter({ quietMs: 75_000 }),
    ],
    projects: [
      {
        extends: true,
        test: {
          name: "node",
          environment: "node",
          include: ["**/*.node.test.ts"],
          exclude,
          setupFiles: ["tools/vitest/localhost-only-fetch.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "browser",
          include: process.env["ONLY_PACK_READERS"] === "true" ? chosen(readers) : browserTests,
          exclude,
          setupFiles: ["tools/vitest/pack-guard.ts", "tools/vitest/size-guard.ts"],
          provide: { packReaders: readers },
          maxWorkers: "100%",
          // PLATFORM: vitest@5.1.2 looks every 50 ms by default, so each wait of a test cost up to that much.
          expect: { poll: { interval: 10 } },
          sequence: { groupOrder: 1 },
          browser: {
            enabled: true,
            headless: true,
            provider: playwright({
              // PLATFORM: Chromium waits for the sound device of the computer, and a clip never ends while that is stuck.
              launchOptions: { args: ["--disable-gpu", "--disable-audio-output"] },
              contextOptions: { timezoneId: "UTC", locale: "en-US", reducedMotion: "reduce" },
            }),
            instances: [{ browser: "chromium" }],
          },
        },
        plugins: [tailwindcss(), importGraph(import.meta.dirname)],
        optimizeDeps: {
          entries: ["**/*.test.tsx", "**/*.browser.test.ts"],
        },
        server: {
          headers: {
            "Content-Security-Policy":
              "default-src 'self' 'unsafe-inline' 'unsafe-eval' data: blob:",
          },
        },
      },
      {
        extends: true,
        test: {
          name: "verify",
          environment: "node",
          include: ["**/*.verify.test.ts"],
          exclude,
          setupFiles: ["tools/vitest/localhost-only-fetch.ts"],
        },
      },
    ],
  },
});
