import {
  MS_PER_DAY,
  type CheckoutConfig,
  type EntitlementSnapshot,
} from "@streetthai/entitlements/client";
import { designTokensCss } from "@streetthai/ui";
import { createRoot } from "react-dom/client";
import { getRxStorageDexie } from "rxdb/plugins/storage-dexie";
import { afterEach, beforeAll, beforeEach, expect, test } from "vitest";
import { page } from "vitest/browser";
import { BillingApiError, type BillingApiClient } from "../src/billing/api-client.ts";
import type { Clock } from "../src/billing/clock.ts";
import { PADDLE_CHECKOUT_ERROR_COPY } from "../src/billing/error-copy.ts";
import type {
  PaddleCheckoutAdapter,
  PaddleCheckoutOpenOptions,
} from "../src/billing/paddle-adapter.ts";
import { createSessionStore, type LearnerSession } from "../src/billing/session-store.ts";
import { createDbConnection, type DbConnection } from "../src/db/use-street-thai-db.ts";
import {
  EU_ART_16M_CONSENT_LABEL,
  POST_EXPIRY_MATRIX_ROWS,
  STATEMENT_DESCRIPTOR,
} from "../src/features/paywall/paywall-data.ts";
import { PaywallScreen } from "../src/features/paywall/paywall-screen.tsx";
import { paywallRefundLine } from "../src/legal/refund.ts";
import { legalTextDate } from "../src/legal/seller.ts";
import globalCss from "../src/styles.css?inline";
import { contentShown } from "./content-shown.ts";

const TEST_DB_NAME = "streetthai-paywall-test";
const DAY_0 = new Date("2026-01-01T00:00:00.000Z");

const checkoutConfig: CheckoutConfig = {
  environment: "sandbox",
  clientToken: "test_client_token",
  prices: {
    pass90d: "pri_pass_90d",
    monthly: "pri_monthly",
    annual: "pri_annual",
  },
};

interface FakeClock extends Clock {
  advance(ms: number): void;
}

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
  for (const unmount of unmounts.splice(0)) {
    await unmount();
  }
  await clearTestDatabases(TEST_DB_NAME);
});

test("preselects 90-Day Thailand Pass, reveals verbatim 4-row matrix, requires Art. 16(m) checkbox, signs in unauthenticated buyer, and activates via poll", async () => {
  await page.viewport(360, 780);
  const clock = createFakeClock(DAY_0);
  const sessionStore = createSessionStore();
  let entitlementCalls = 0;
  let serverEntitlement: EntitlementSnapshot = {
    status: "free",
    expiresAt: null,
    passEndedAt: null,
    checkedAt: DAY_0.toISOString(),
    subscriptionActive: false,
    offlineAllowanceDays: 7,
  };

  const billingApi: BillingApiClient = {
    session: sessionStore,
    async sendEmailOtp() {},
    async verifyEmailOtp(email, otp) {
      expect(otp).toBe("654321");
      const next: LearnerSession = { learnerId: "learner-99", email, token: "tok-99" };
      sessionStore.write(next);
      return next;
    },
    async signOut() {
      sessionStore.write(null);
    },
    async getCheckoutConfig() {
      return checkoutConfig;
    },
    async getLearnerEntitlement() {
      entitlementCalls += 1;
      if (entitlementCalls >= 3) {
        serverEntitlement = {
          status: "thailand_pass",
          expiresAt: new Date(DAY_0.getTime() + 90 * MS_PER_DAY).toISOString(),
          passEndedAt: null,
          checkedAt: clock.now().toISOString(),
          subscriptionActive: false,
          offlineAllowanceDays: 7,
        };
      }
      return serverEntitlement;
    },
  };

  const openedCheckouts: PaddleCheckoutOpenOptions[] = [];
  const paddle: PaddleCheckoutAdapter = {
    async openCheckout(options) {
      openedCheckouts.push(options);
      options.onEvent({ type: "checkout.loaded" });
      options.onEvent({ type: "checkout.completed", transactionId: "txn_1" });
    },
  };

  const connection = createTestConnection();
  await mount(
    <PaywallScreen
      connection={connection}
      billingApi={billingApi}
      paddle={paddle}
      clock={clock}
      activationPollIntervalMs={50}
      activationTimeoutMs={500}
    />,
    connection,
  );

  await expect
    .element(page.getByRole("heading", { level: 1, name: "Learn with Pro" }))
    .toBeVisible();

  const passRadio = page.getByRole("radio", { name: /90-Day Thailand Pass/i });
  const monthlyRadio = page.getByRole("radio", { name: /Monthly/i });
  const annualRadio = page.getByRole("radio", { name: /Annual/i });
  await expect.element(passRadio).toBeChecked();
  await expect.element(monthlyRadio).not.toBeChecked();
  await expect.element(annualRadio).not.toBeChecked();

  await expect.element(page.getByText(/\$19\.99 one-time · never auto-renews/)).toBeVisible();
  await expect.element(page.getByText(/\$9\.99\/mo/)).toBeVisible();
  await expect.element(page.getByText(/\$59\.99\/yr/)).toBeVisible();
  await expect.element(page.getByText(paywallRefundLine)).toBeVisible();
  await expect.element(page.getByText(STATEMENT_DESCRIPTOR)).toBeVisible();

  await page.getByRole("button", { name: "What happens after it ends" }).click();
  for (const row of POST_EXPIRY_MATRIX_ROWS) {
    await expect.element(page.getByText(row.title, { exact: false })).toBeVisible();
    await expect.element(page.getByText(row.description, { exact: true })).toBeVisible();
  }
  await expect
    .element(
      page.getByText(
        "First 15 phrases + 5 replies stay 100% reviewable in FSRS & offline; items 16-30 pause until extension.",
        { exact: true },
      ),
    )
    .toBeVisible();
  await expect
    .element(page.getByText("100% usable & offline forever (active account).", { exact: true }))
    .toBeVisible();

  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(360);

  const consentBox = page.getByRole("checkbox", { name: EU_ART_16M_CONSENT_LABEL });
  await expect.element(consentBox).not.toBeChecked();

  const buyButton = page.getByRole("button", { name: "Get 90-Day Pass - $19.99" });
  await expect.element(buyButton).toHaveAttribute("aria-disabled", "true");
  await buyButton.click({ force: true });
  expect(openedCheckouts).toHaveLength(0);
  await expect.element(page.getByText("Tick the box above to continue")).toBeVisible();

  await consentBox.click();
  await expect.element(consentBox).toBeChecked();
  await expect.element(buyButton).toHaveAttribute("aria-disabled", "false");

  await buyButton.click();
  await expect.element(page.getByText("Sign in to continue")).toBeVisible();

  await page.getByLabelText("Email").fill("traveler@example.com");
  await page.getByRole("button", { name: "Send 6-digit code" }).click();
  await page.getByLabelText("6-digit code").fill("654321");
  await page.getByRole("button", { name: "Continue" }).click();

  await expect.element(page.getByText("Your 90-Day Pass is on")).toBeVisible();
  expect(openedCheckouts).toHaveLength(1);
  expect(openedCheckouts[0]).toMatchObject({
    config: checkoutConfig,
    priceId: "pri_pass_90d",
    customerEmail: "traveler@example.com",
    customData: {
      learnerId: "learner-99",
      art16mConsentedAt: DAY_0.toISOString(),
      legalTextDate,
    },
  });

  const { db } = await connection.open();
  expect(db.readOfflineEntitlement(clock.now())).toMatchObject({
    status: "thailand_pass",
    hasPaidAccess: true,
  });
});

test("shows Activating your pass while polling and falls back to email message after ~15s timeout", async () => {
  const clock = createFakeClock(DAY_0);
  const sessionStore = createSessionStore();
  sessionStore.write({ learnerId: "learner-7", email: "slow@example.com", token: "tok-7" });

  const firstSleepReached = Promise.withResolvers<void>();
  const resumeFirstSleep = Promise.withResolvers<void>();
  let sleepCalls = 0;
  const controlledClock: Clock = {
    now: () => clock.now(),
    sleep: async (ms) => {
      sleepCalls += 1;
      if (sleepCalls === 1) {
        firstSleepReached.resolve();
        await resumeFirstSleep.promise;
        clock.advance(ms);
        return;
      }
      clock.advance(ms);
    },
  };

  const billingApi: BillingApiClient = {
    session: sessionStore,
    async sendEmailOtp() {},
    async verifyEmailOtp() {
      throw new Error("unused");
    },
    async signOut() {},
    async getCheckoutConfig() {
      return checkoutConfig;
    },
    async getLearnerEntitlement() {
      return {
        status: "free",
        expiresAt: null,
        passEndedAt: null,
        checkedAt: clock.now().toISOString(),
        subscriptionActive: false,
        offlineAllowanceDays: 7,
      };
    },
  };

  const paddle: PaddleCheckoutAdapter = {
    async openCheckout(options) {
      options.onEvent({ type: "checkout.completed" });
    },
  };

  const connection = createTestConnection();
  await mount(
    <PaywallScreen
      connection={connection}
      billingApi={billingApi}
      paddle={paddle}
      clock={controlledClock}
    />,
    connection,
  );

  await page.getByRole("checkbox", { name: EU_ART_16M_CONSENT_LABEL }).click();
  await page.getByRole("button", { name: "Get 90-Day Pass - $19.99" }).click();

  await expect.element(page.getByRole("status").getByText("Activating your pass")).toBeVisible();
  await firstSleepReached.promise;
  resumeFirstSleep.resolve();

  await expect
    .element(page.getByText("Ready in a few minutes. We'll email you when it's ready."))
    .toBeVisible();
});

test("blocks Subscription purchase when Thailand Pass is active and offers Extend Pass instead", async () => {
  const clock = createFakeClock(DAY_0);
  const sessionStore = createSessionStore();
  sessionStore.write({ learnerId: "learner-pass", email: "pass@example.com", token: "tok-pass" });

  const connection = createTestConnection();
  const { db } = await connection.open();
  await db.reconcileEntitlement(
    {
      status: "thailand_pass",
      expiresAt: new Date(DAY_0.getTime() + 12 * MS_PER_DAY),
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
    async signOut() {},
    async getCheckoutConfig() {
      return checkoutConfig;
    },
    async getLearnerEntitlement() {
      return {
        status: "thailand_pass",
        expiresAt: new Date(DAY_0.getTime() + 12 * MS_PER_DAY).toISOString(),
        passEndedAt: null,
        checkedAt: DAY_0.toISOString(),
        subscriptionActive: false,
        offlineAllowanceDays: 7,
      };
    },
  };

  await mount(
    <PaywallScreen
      connection={connection}
      billingApi={billingApi}
      paddle={{ async openCheckout() {} }}
      clock={clock}
    />,
    connection,
  );

  await expect
    .element(page.getByRole("heading", { level: 1, name: "Extend your pass" }))
    .toBeVisible();
  await expect.element(page.getByText(/102 days left/)).toBeVisible();
  await expect
    .element(page.getByRole("button", { name: "Extend by 90 days - $19.99" }))
    .toBeVisible();
  expect(page.getByRole("radio", { name: /Monthly/i }).elements()).toHaveLength(0);
  expect(page.getByRole("radio", { name: /Annual/i }).elements()).toHaveLength(0);
});

test("blocks Thailand Pass purchase when Subscription is active", async () => {
  const clock = createFakeClock(DAY_0);
  const sessionStore = createSessionStore();
  sessionStore.write({ learnerId: "learner-sub", email: "sub@example.com", token: "tok-sub" });

  const connection = createTestConnection();
  const { db } = await connection.open();
  await db.reconcileEntitlement(
    {
      status: "subscription",
      expiresAt: new Date(DAY_0.getTime() + 30 * MS_PER_DAY),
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
    async signOut() {},
    async getCheckoutConfig() {
      return checkoutConfig;
    },
    async getLearnerEntitlement() {
      return {
        status: "subscription",
        expiresAt: new Date(DAY_0.getTime() + 30 * MS_PER_DAY).toISOString(),
        passEndedAt: null,
        checkedAt: DAY_0.toISOString(),
        subscriptionActive: true,
        offlineAllowanceDays: 7,
      };
    },
  };

  await mount(
    <PaywallScreen
      connection={connection}
      billingApi={billingApi}
      paddle={{ async openCheckout() {} }}
      clock={clock}
    />,
    connection,
  );

  await expect
    .element(page.getByRole("heading", { level: 1, name: "Pro Subscription active" }))
    .toBeVisible();
  await expect
    .element(page.getByText(/You can't buy a 90-Day Thailand Pass while a Subscription is active/))
    .toBeVisible();
  expect(page.getByRole("button", { name: /Get 90-Day Pass/i }).elements()).toHaveLength(0);
});

test("does not treat an expired Thailand Pass in Offline Allowance as an active pass blocking Subscriptions", async () => {
  const day92 = new Date(DAY_0.getTime() + 92 * MS_PER_DAY);
  const clock = createFakeClock(day92);
  const sessionStore = createSessionStore();
  sessionStore.write({ learnerId: "learner-grace", email: "grace@example.com", token: "tok-g" });

  const connection = createTestConnection();
  const { db } = await connection.open();
  await db.reconcileEntitlement(
    {
      status: "thailand_pass",
      expiresAt: new Date(DAY_0.getTime() + 90 * MS_PER_DAY),
      passEndedAt: null,
      checkedAt: DAY_0,
    },
    DAY_0,
  );
  expect(db.readOfflineEntitlement(day92)).toMatchObject({
    status: "thailand_pass",
    hasPaidAccess: true,
    inOfflineAllowance: true,
  });

  const openedCheckouts: PaddleCheckoutOpenOptions[] = [];
  const billingApi: BillingApiClient = {
    session: sessionStore,
    async sendEmailOtp() {},
    async verifyEmailOtp() {
      throw new Error("unused");
    },
    async signOut() {},
    async getCheckoutConfig() {
      return checkoutConfig;
    },
    async getLearnerEntitlement() {
      throw new BillingApiError("offline", 0, "offline");
    },
  };

  await mount(
    <PaywallScreen
      connection={connection}
      billingApi={billingApi}
      paddle={{
        async openCheckout(options) {
          openedCheckouts.push(options);
          options.onEvent({ type: "checkout.closed" });
        },
      }}
      clock={clock}
    />,
    connection,
  );

  await expect
    .element(page.getByRole("heading", { level: 1, name: "Learn with Pro" }))
    .toBeVisible();
  const monthlyRadio = page.getByRole("radio", { name: /Monthly/i });
  const annualRadio = page.getByRole("radio", { name: /Annual/i });
  await expect.element(monthlyRadio).toBeVisible();
  await expect.element(annualRadio).toBeVisible();

  await monthlyRadio.click();
  await page.getByRole("checkbox", { name: EU_ART_16M_CONSENT_LABEL }).click();
  await page.getByRole("button", { name: "Start Monthly - $9.99/mo" }).click();

  expect(openedCheckouts).toHaveLength(1);
  expect(openedCheckouts[0]?.priceId).toBe("pri_monthly");
});

test("uses subscription-specific activating copy and static error copy on Paddle checkout errors", async () => {
  const clock = createFakeClock(DAY_0);
  const sessionStore = createSessionStore();
  sessionStore.write({ learnerId: "learner-sub2", email: "sub2@example.com", token: "tok-s2" });

  const firstSleepReached = Promise.withResolvers<void>();
  const resumeFirstSleep = Promise.withResolvers<void>();
  let sleepCalls = 0;
  let entitlementCalls = 0;
  const controlledClock: Clock = {
    now: () => clock.now(),
    sleep: async (ms) => {
      sleepCalls += 1;
      if (sleepCalls === 1) {
        firstSleepReached.resolve();
        await resumeFirstSleep.promise;
      }
      clock.advance(ms);
    },
  };

  const billingApi: BillingApiClient = {
    session: sessionStore,
    async sendEmailOtp() {},
    async verifyEmailOtp() {
      throw new Error("unused");
    },
    async signOut() {},
    async getCheckoutConfig() {
      return checkoutConfig;
    },
    async getLearnerEntitlement() {
      entitlementCalls += 1;
      if (entitlementCalls >= 3) {
        return {
          status: "subscription",
          expiresAt: new Date(DAY_0.getTime() + 30 * MS_PER_DAY).toISOString(),
          passEndedAt: null,
          checkedAt: clock.now().toISOString(),
          subscriptionActive: true,
          offlineAllowanceDays: 7,
        };
      }
      return {
        status: "free",
        expiresAt: null,
        passEndedAt: null,
        checkedAt: clock.now().toISOString(),
        subscriptionActive: false,
        offlineAllowanceDays: 7,
      };
    },
  };

  let checkoutAttempts = 0;
  const paddle: PaddleCheckoutAdapter = {
    async openCheckout(options) {
      checkoutAttempts += 1;
      if (checkoutAttempts === 1) {
        options.onEvent({ type: "checkout.error" });
        return;
      }
      options.onEvent({ type: "checkout.completed" });
    },
  };

  const connection = createTestConnection();
  await mount(
    <PaywallScreen
      connection={connection}
      billingApi={billingApi}
      paddle={paddle}
      clock={controlledClock}
    />,
    connection,
  );

  await page.getByRole("radio", { name: /Monthly/i }).click();
  await page.getByRole("checkbox", { name: EU_ART_16M_CONSENT_LABEL }).click();
  const buyButton = page.getByRole("button", { name: "Start Monthly - $9.99/mo" });

  await buyButton.click();
  await expect.element(page.getByRole("alert")).toHaveTextContent(PADDLE_CHECKOUT_ERROR_COPY);

  await buyButton.click();
  await expect
    .element(page.getByRole("status").getByText("Activating your subscription"))
    .toBeVisible();
  await expect
    .element(page.getByRole("button", { name: "Activating your subscription..." }))
    .toBeVisible();

  await firstSleepReached.promise;
  resumeFirstSleep.resolve();

  await expect.element(page.getByText("Pro is on")).toBeVisible();
});

function createFakeClock(initial: Date): FakeClock {
  let currentMs = initial.getTime();
  return {
    now: () => new Date(currentMs),
    sleep: async (ms) => {
      currentMs += ms;
    },
    advance(ms) {
      currentMs += ms;
    },
  };
}

function createTestConnection(): DbConnection {
  return createDbConnection({
    loadStorage: async () => getRxStorageDexie(),
    name: TEST_DB_NAME,
  });
}

async function mount(element: React.ReactNode, connection: DbConnection): Promise<void> {
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  root.render(element);
  unmounts.push(async () => {
    root.unmount();
    container.remove();
    const { db } = await connection.open();
    await db.close();
  });
  await contentShown(container);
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
