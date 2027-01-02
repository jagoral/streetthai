import oxlintrc from "@streetthai/config/oxlintrc.json" with { type: "json" };
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "vitest";
import packageJson from "../package.json" with { type: "json" };
import playwrightConfig from "../playwright.config.ts";
import { SuiteBudgetReporter } from "../tools/vitest/suite-budget-reporter.ts";
import turbo from "../turbo.json" with { type: "json" };
import config from "../vitest.config.ts";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");

test("Vitest never retries a failing test", () => {
  expect(config.test?.retry).toBe(0);
});

test("the suite budgets of AGENTS.md are wired into the commands that bun run check runs", () => {
  expect(packageJson.scripts["test:bun"]).toBe("bun tools/bun/suite-budget.ts");
  const reporters = [config.test?.reporters].flat();
  const budgets = reporters.filter((reporter) => reporter instanceof SuiteBudgetReporter);
  expect(budgets.map(({ budgetMs }) => budgetMs)).toEqual([60_000]);
  expect(budgets.map(({ shardBudgetMs }) => shardBudgetMs)).toEqual([90_000]);
});

test("the build, bun test and the browser suite run one after another, so none slows another down", () => {
  expect(turbo.tasks["//#test:bun"].dependsOn).toEqual(["@streetthai/web#build"]);
  expect(turbo.tasks["//#test:browser"].dependsOn).toEqual(["//#test:bun"]);
});

test("bun run check starts without an older web build, whose files Turbo leaves next to a cached one", () => {
  expect(packageJson.scripts["check:no-browser"]).toMatch(
    /^rm -rf apps\/web\/\.output && turbo run /,
  );
});

test("CI runs every part of bun run check, and its required check fails unless all of them pass", () => {
  const ci = readFileSync(join(repoRoot, ".github/workflows/ci.yml"), "utf8");
  expect(ci).toContain("      - run: bun run check:no-browser\n");
  expect(ci).toContain("        part: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]\n");
  expect(ci).toContain("      - run: bun run test:browser --shard=${{ matrix.part }}/10\n");
  expect(ci).toContain(
    [
      "    name: bun run check",
      "    needs: [static, hydration, browser]",
      "    if: ${{ !cancelled() && github.event_name == 'pull_request' }}",
      "    runs-on: ubuntu-latest",
      "    timeout-minutes: 2",
      "    steps:",
      "      - run: test '${{ needs.static.result }} ${{ needs.hydration.result }} ${{ needs.browser.result }}' = 'success success success'",
    ].join("\n"),
  );
});

test("each merge to main has a CI run of its own, which no later merge cancels", () => {
  const ci = readFileSync(join(repoRoot, ".github/workflows/ci.yml"), "utf8");
  expect(ci).toContain(
    "  group: ci-${{ github.event_name == 'pull_request' && github.ref || github.sha }}\n",
  );
});

test("the browser tests with every phrase run in four parts, and no part is left out", () => {
  const size = readFileSync(join(repoRoot, ".github/workflows/library-size.yml"), "utf8");
  expect(size).toContain("        part: [1, 2, 3, 4, 5, 6]\n");
  expect(size).toContain("      - run: bun run test:browser --shard=${{ matrix.part }}/6\n");
});

test("only a draft leaves out the browser tests with every phrase, and Ready for review starts them", () => {
  const size = readFileSync(join(repoRoot, ".github/workflows/library-size.yml"), "utf8");
  expect(size).toContain("    types: [opened, synchronize, reopened, ready_for_review]\n");
  expect(size.match(/^    if: .*$/gm)).toEqual([
    "    if: github.event_name != 'pull_request' || !github.event.pull_request.draft",
  ]);
});

test("OXLint bans focused, skipped and todo tests and fixed Playwright timeouts", () => {
  expect(oxlintrc.plugins).toContain("vitest");
  expect(oxlintrc.rules).toMatchObject({
    "vitest/no-focused-tests": "error",
    "vitest/no-disabled-tests": "error",
    "vitest/warn-todo": "error",
    "eslint/no-restricted-properties": [
      "error",
      expect.objectContaining({ object: "page", property: "waitForTimeout" }),
    ],
  });
});

test("the node project runs only *.node.test.ts, offline in plain Node", () => {
  expect(config.test?.projects?.[0]).toMatchObject({
    test: {
      name: "node",
      environment: "node",
      include: ["**/*.node.test.ts"],
      setupFiles: ["tools/vitest/localhost-only-fetch.ts"],
    },
  });
});

test("bun test runs every other *.test.ts offline, with no retries", () => {
  const bunfig = readFileSync(join(repoRoot, "bunfig.toml"), "utf8");
  expect(bunfig).toMatch(/^retry = 0$/m);
  expect(bunfig).toMatch(/^preload = \["\.\/tools\/bun\/localhost-only-fetch\.ts"\]$/m);
  for (const pattern of [
    "e2e/**",
    "**/*.browser.test.ts",
    "**/*.node.test.ts",
    "**/*.verify.test.ts",
    "**/*.test.tsx",
  ]) {
    expect(bunfig).toContain(`  "${pattern}",`);
  }
});

test("the browser project runs *.test.tsx and *.browser.test.ts offline in headless Playwright Chromium", () => {
  expect(config.test?.projects?.[1]).toMatchObject({
    test: {
      name: "browser",
      include: ["**/*.test.tsx", "**/*.browser.test.ts"],
      browser: {
        enabled: true,
        headless: true,
        provider: {
          name: "playwright",
          options: {
            contextOptions: { timezoneId: "UTC", locale: "en-US", reducedMotion: "reduce" },
          },
        },
        instances: [{ browser: "chromium" }],
      },
    },
    server: {
      headers: {
        "Content-Security-Policy": "default-src 'self' 'unsafe-inline' 'unsafe-eval' data: blob:",
      },
    },
  });
});

test("the browser project leaves a processor to Chromium and Vite, as Vitest does unless a number is set", () => {
  expect(config.test).not.toHaveProperty("maxWorkers");
  expect(config.test?.projects?.[1]).not.toHaveProperty("test.maxWorkers");
});

test("Playwright e2e runs in Chromium with the browser project's context, no retries, no focus, under 60s", () => {
  expect(playwrightConfig).toMatchObject({
    testDir: "e2e",
    retries: 0,
    forbidOnly: true,
    globalTimeout: 60_000,
    workers: 3,
    use: { timezoneId: "UTC", locale: "en-US", reducedMotion: "reduce" },
    projects: [
      { name: "chromium-dev", use: { defaultBrowserType: "chromium" } },
      { name: "chromium", use: { defaultBrowserType: "chromium" } },
    ],
  });
});

test("Playwright e2e builds and serves apps/web in production mode, plus a dev server for hydration checks", () => {
  const { webServer = [] } = playwrightConfig;
  expect(structuredClone(webServer)).toMatchObject([
    {
      command: expect.stringMatching(
        /--cwd apps\/web dev --host 127\.0\.0\.1 --port [1-9]\d+ --strictPort$/,
      ),
    },
    {
      command: expect.stringMatching(
        /turbo run build --filter=@streetthai\/web && bun apps\/web\/\.output\/server\/index\.mjs$/,
      ),
      env: { NODE_ENV: "production", HOST: "127.0.0.1", PORT: "0" },
    },
  ]);
});

test.each(["ci.yml", "library-size.yml"])(
  "%s runs every Playwright project, and both halves of the flows, each on a machine of its own",
  (file) => {
    const workflow = readFileSync(join(repoRoot, ".github/workflows", file), "utf8");
    const runs = [
      ...workflow.matchAll(
        /run: bun run test:e2e(?: --shard=(\S+))?\n\s+env:\n\s+E2E_PROJECT: (\S+)/g,
      ),
    ];
    expect(workflow.match(/bun run test:e2e/g)).toHaveLength(runs.length);
    expect(runs.map(([, part, name]) => [name, part])).toEqual([
      ["chromium", "1/2"],
      ["chromium-dev", undefined],
      ["chromium", "2/2"],
    ]);
    expect(playwrightConfig.projects?.map(({ name }) => name).toSorted()).toEqual([
      "chromium",
      "chromium-dev",
    ]);
  },
);

test("Playwright waits for the line of its own servers, never for an address that another run could answer", () => {
  const [dev, app] = [playwrightConfig.webServer ?? []].flat();
  expect(app?.wait?.stdout?.exec("Listening on: http://127.0.0.1:52011/")?.groups).toEqual({
    e2e_app_port: "52011",
  });
  expect(dev?.command).toContain(`--port ${process.env["E2E_DEV_PORT"]} `);
  expect(dev?.wait?.stdout?.source).toContain(`:${process.env["E2E_DEV_PORT"]}`);
  for (const server of [app, dev]) {
    expect(server).not.toHaveProperty("url");
    expect(server).not.toHaveProperty("port");
  }
});

test("OXLint bans Radix imports because shadcn/ui runs on Base UI (ADR-0002)", () => {
  expect(oxlintrc.rules).toMatchObject({
    "eslint/no-restricted-imports": [
      "error",
      { patterns: [expect.objectContaining({ group: ["@radix-ui/*", "radix-ui"] })] },
    ],
  });
});

test("OXLint bans overlapping tests in the files that bun runs, and only there", () => {
  const [banned, ...others] = oxlintrc.overrides.filter(({ rules }) =>
    JSON.stringify(rules).includes('"concurrent"'),
  );
  expect(others).toEqual([]);
  expect(banned?.files).toEqual(["**/*.test.ts"]);
  expect(banned).toHaveProperty("excludeFiles", [
    "**/*.node.test.ts",
    "**/*.browser.test.ts",
    "**/*.verify.test.ts",
  ]);
  expect(banned?.rules).toHaveProperty("eslint/no-restricted-properties", [
    "error",
    expect.objectContaining({ object: "page", property: "waitForTimeout" }),
    { property: "concurrent", message: expect.stringContaining("bun 1.4.5") },
  ]);
});

test("OXLint bans focused, skipped and deferred Playwright specs", () => {
  const restricted = oxlintrc.overrides
    .filter((override) => override.files.includes("e2e/**"))
    .flatMap((override) => Object.entries(override.rules))
    .find(([rule]) => rule === "eslint/no-restricted-properties")?.[1];
  for (const property of ["only", "skip", "fixme", "todo"]) {
    expect(restricted).toContainEqual(expect.objectContaining({ property }));
  }
  expect(restricted).toContainEqual(
    expect.objectContaining({ object: "page", property: "waitForTimeout" }),
  );
});

test("the verify project runs only *.verify.test.ts, offline in plain Node", () => {
  expect(config.test?.projects?.[2]).toMatchObject({
    test: {
      name: "verify",
      environment: "node",
      include: ["**/*.verify.test.ts"],
      setupFiles: ["tools/vitest/localhost-only-fetch.ts"],
    },
  });
});

test("no project emulates the DOM with jsdom or happy-dom", () => {
  expect(config.test?.projects).toHaveLength(3);
  expect(JSON.stringify(config)).not.toMatch(/jsdom|happy-dom/);
});
