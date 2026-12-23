import { MS_PER_DAY } from "@streetthai/entitlements/client";
import { designTokensCss } from "@streetthai/ui";
import { Component, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { getRxStorageDexie } from "rxdb/plugins/storage-dexie";
import { afterEach, beforeAll, beforeEach, expect, test } from "vitest";
import { page } from "vitest/browser";
import type { BillingApiClient } from "../src/billing/api-client.ts";
import type { Clock } from "../src/billing/clock.ts";
import { createSessionStore, type LearnerSession } from "../src/billing/session-store.ts";
import { createDbConnection, type DbConnection } from "../src/db/use-street-thai-db.ts";
import { SettingsView } from "../src/features/settings/settings-view.tsx";
import { paddleBuyerPortalUrl, supportEmail } from "../src/legal/refund.ts";
import globalCss from "../src/styles.css?inline";
import { contentShown } from "./content-shown.ts";

const TEST_DB_NAME = "streetthai-settings-view-test";
const DAY_0 = new Date("2026-01-01T00:00:00.000Z");

const unmounts: Array<() => Promise<void>> = [];

beforeAll(() => {
  const style = document.createElement("style");
  style.textContent = `${designTokensCss}${globalCss}`;
  document.head.append(style);
});

beforeEach(async () => {
  await clearTestDatabases(TEST_DB_NAME);
});

afterEach(async () => {
  await unmountAll();
  await clearTestDatabases(TEST_DB_NAME);
});

test("a polite particle saved elsewhere updates the settings view without a reload", async () => {
  const connection = await mountOnTestDb();
  const krap = page.getByRole("radio", { name: "krap" });
  const ka = page.getByRole("radio", { name: "ka" });

  await expect.element(krap).not.toBeChecked();
  await expect.element(ka).not.toBeChecked();

  const { db } = await connection.open();
  await db.savePoliteParticle("krap");

  await expect.element(krap).toBeChecked();
  await expect.element(ka).not.toBeChecked();
});

test("a clock that advances on every read still settles on Free", async () => {
  let elapsedMs = 0;
  const clock: Clock = {
    now: () => new Date(DAY_0.getTime() + elapsedMs++),
    sleep: async () => {},
  };
  const connection = createDbConnection({
    loadStorage: async () => getRxStorageDexie(),
    name: TEST_DB_NAME,
  });
  await mount(
    <TestErrorBoundary>
      <SettingsView connection={connection} clock={clock} />
    </TestErrorBoundary>,
    async () => {
      const { db } = await connection.open();
      await db.close();
    },
  );

  await expect.element(page.getByRole("radio", { name: "krap" })).toBeVisible();
  await expect.element(page.getByText("Free", { exact: true })).toBeVisible();
});

test("a chosen polite particle is still selected after the database is closed and reopened", async () => {
  await mountOnTestDb();
  const ka = page.getByRole("radio", { name: "ka" });

  await ka.click();
  await expect.element(ka).toBeChecked();
  await expect
    .element(page.getByRole("group", { name: "Polite particle" }))
    .toHaveAttribute("aria-busy", "false");
  await unmountAll();

  await mountOnTestDb();

  await expect.element(page.getByRole("radio", { name: "ka" })).toBeChecked();
  await expect.element(page.getByRole("radio", { name: "krap" })).not.toBeChecked();
});

test("a database that fails to open reaches the nearest error boundary", async () => {
  const connection = createDbConnection({
    loadStorage: () => Promise.reject(new Error("storage unavailable")),
    name: TEST_DB_NAME,
  });

  await mount(
    <TestErrorBoundary>
      <SettingsView connection={connection} />
    </TestErrorBoundary>,
    async () => undefined,
  );

  await expect.element(page.getByRole("alert")).toHaveTextContent("storage unavailable");
});

test("shows Free, Thailand Pass, Subscription and an ended Pass, names no plans, links to refunds and fits 360px", async () => {
  await page.viewport(360, 780);
  let now = DAY_0;
  const clock: Clock = {
    now: () => now,
    sleep: async () => {},
  };
  const sessionStore = createSessionStore();
  const billingApi: BillingApiClient = {
    session: sessionStore,
    async sendEmailOtp() {},
    async verifyEmailOtp(email) {
      const verified: LearnerSession = { learnerId: "learner-s1", email, token: "tok-s1" };
      sessionStore.write(verified);
      return verified;
    },
    async signOut() {
      sessionStore.write(null);
    },
    async getCheckoutConfig() {
      throw new Error("unused");
    },
    async getLearnerEntitlement() {
      return {
        status: "free",
        expiresAt: null,
        passEndedAt: null,
        checkedAt: now.toISOString(),
        subscriptionActive: false,
        offlineAllowanceDays: 7,
      };
    },
  };

  const connection = createDbConnection({
    loadStorage: async () => getRxStorageDexie(),
    name: TEST_DB_NAME,
  });
  await mount(
    <SettingsView connection={connection} billingApi={billingApi} clock={clock} />,
    async () => {
      const { db } = await connection.open();
      await db.close();
    },
  );

  await expect.element(page.getByText("Free", { exact: true })).toBeVisible();
  await expect
    .element(page.getByRole("link", { name: "See the Thailand Pass" }))
    .toHaveAttribute("href", "/plans");
  await expect
    .element(page.getByRole("link", { name: /Receipts & refunds/i }))
    .toHaveAttribute("href", paddleBuyerPortalUrl);
  await expect
    .element(page.getByRole("link", { name: /Refund & withdrawal support/i }))
    .toHaveAttribute("href", `mailto:${supportEmail}`);
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(360);

  await page.getByRole("button", { name: /Sign in/i }).click();
  await page.getByLabelText("Email").fill("learner@example.com");
  await page.getByRole("button", { name: "Send 6-digit code" }).click();
  await page.getByLabelText("6-digit code").fill("123456");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect.element(page.getByText("learner@example.com")).toBeVisible();

  const { db } = await connection.open();
  await db.reconcileEntitlement(
    {
      status: "thailand_pass",
      expiresAt: new Date(DAY_0.getTime() + 62 * MS_PER_DAY),
      passEndedAt: null,
      checkedAt: DAY_0,
    },
    DAY_0,
  );
  await expect.element(page.getByText(/62 days left - until/)).toBeVisible();
  await expect
    .element(page.getByRole("link", { name: "Extend by 90 days" }))
    .toHaveAttribute("href", "/plans");

  await db.reconcileEntitlement(
    {
      status: "subscription",
      expiresAt: new Date(DAY_0.getTime() + 30 * MS_PER_DAY),
      passEndedAt: null,
      checkedAt: DAY_0,
    },
    DAY_0,
  );
  await expect.element(page.getByRole("region", { name: "Subscription" })).toBeVisible();
  await expect.element(page.getByText(/Active until/)).toBeVisible();

  now = new Date(DAY_0.getTime() + 92 * MS_PER_DAY);
  await db.reconcileEntitlement(
    {
      status: "thailand_pass",
      expiresAt: new Date(DAY_0.getTime() + 90 * MS_PER_DAY),
      passEndedAt: null,
      checkedAt: DAY_0,
    },
    DAY_0,
  );
  await expect.element(page.getByText("Ended on 1 Apr")).toBeVisible();
  expect(document.body.textContent).not.toMatch(/\bPro\b|\bplans?\b|offline/i);
  await expect
    .element(page.getByRole("link", { name: "Extend", exact: true }))
    .toHaveAttribute("href", "/plans");
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(360);
});

test("clears local session and entitlement best-effort when signOut rejects", async () => {
  const clock: Clock = {
    now: () => DAY_0,
    sleep: async () => {},
  };
  const sessionStore = createSessionStore();
  sessionStore.write({ learnerId: "learner-s2", email: "signedin@example.com", token: "tok-s2" });

  const connection = createDbConnection({
    loadStorage: async () => getRxStorageDexie(),
    name: TEST_DB_NAME,
  });
  const { db } = await connection.open();
  await db.reconcileEntitlement(
    {
      status: "thailand_pass",
      expiresAt: new Date(DAY_0.getTime() + 45 * MS_PER_DAY),
      passEndedAt: null,
      checkedAt: DAY_0,
    },
    DAY_0,
  );

  const billingApi: BillingApiClient = {
    session: sessionStore,
    async sendEmailOtp() {},
    async verifyEmailOtp() {
      throw new Error("unused");
    },
    async signOut() {
      throw new Error("network down");
    },
    async getCheckoutConfig() {
      throw new Error("unused");
    },
    async getLearnerEntitlement() {
      return {
        status: "thailand_pass",
        expiresAt: new Date(DAY_0.getTime() + 45 * MS_PER_DAY).toISOString(),
        passEndedAt: null,
        checkedAt: DAY_0.toISOString(),
        subscriptionActive: false,
        offlineAllowanceDays: 7,
      };
    },
  };

  await mount(
    <SettingsView connection={connection} billingApi={billingApi} clock={clock} />,
    async () => {
      const opened = await connection.open();
      await opened.db.close();
    },
  );

  await expect.element(page.getByText("signedin@example.com")).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();

  await expect.element(page.getByRole("button", { name: /Sign in/i })).toBeVisible();
  await expect.element(page.getByText("Free", { exact: true })).toBeVisible();
  expect(sessionStore.read()).toBeNull();
});

class TestErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  override state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  override render() {
    return this.state.error === null ? (
      this.props.children
    ) : (
      <p role="alert">{this.state.error.message}</p>
    );
  }
}

async function mountOnTestDb(): Promise<DbConnection> {
  const connection = createDbConnection({
    loadStorage: async () => getRxStorageDexie(),
    name: TEST_DB_NAME,
  });
  await mount(<SettingsView connection={connection} />, async () => {
    const { db } = await connection.open();
    await db.close();
  });
  return connection;
}

async function mount(element: ReactNode, release: () => Promise<void>): Promise<void> {
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  root.render(element);
  unmounts.push(async () => {
    root.unmount();
    container.remove();
    await release();
  });
  await contentShown(container);
}

async function unmountAll(): Promise<void> {
  for (const unmount of unmounts.splice(0)) {
    await unmount();
  }
}

async function clearTestDatabases(nameFragment: string): Promise<void> {
  const databases = await indexedDB.databases();
  const matching = databases
    .map((entry) => entry.name)
    .filter((name): name is string => typeof name === "string" && name.includes(nameFragment));

  await Promise.all(
    matching.map(
      (name) =>
        new Promise<void>((resolve, reject) => {
          const request = indexedDB.deleteDatabase(name);
          request.addEventListener("success", () => resolve(), { once: true });
          request.addEventListener(
            "error",
            () => reject(request.error ?? new Error(`Failed to delete ${name}`)),
            { once: true },
          );
          request.addEventListener(
            "blocked",
            () =>
              reject(
                new Error(
                  `Deletion of IndexedDB database "${name}" was blocked by an open connection`,
                ),
              ),
            { once: true },
          );
        }),
    ),
  );
}
