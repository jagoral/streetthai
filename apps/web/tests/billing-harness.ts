import {
  MS_PER_DAY,
  type CheckoutConfig,
  type EntitlementSnapshot,
} from "@streetthai/entitlements/client";
import { getRxStorageDexie } from "rxdb/plugins/storage-dexie";
import { BillingApiError, type BillingApiClient } from "../src/billing/api-client.ts";
import type { SettingStorage } from "../src/audio/click-sounds-setting.ts";
import type { Clock } from "../src/billing/clock.ts";
import type {
  PaddleCheckoutAdapter,
  PaddleCheckoutEvent,
  PaddleCheckoutOpenOptions,
} from "../src/billing/paddle-adapter.ts";
import { createSessionStore, type LearnerSession } from "../src/billing/session-store.ts";
import { createDbConnection, type DbConnection } from "../src/db/use-street-thai-db.ts";

export const day0 = new Date("2026-01-26T00:00:00.000Z");
export const learner: LearnerSession = {
  learnerId: "learner-1",
  email: "traveler@example.com",
  token: "tok-1",
};
export const signInCode = "654321";

export function daysAfter(days: number, from: Date = day0): Date {
  return new Date(from.getTime() + days * MS_PER_DAY);
}

/** A clock that moves only when the app sleeps, and that can hold a sleep until the test lets it go. */
export class FakeClock implements Clock {
  #now = day0.getTime();
  #held: Promise<void> = Promise.resolve();

  now = (): Date => new Date(this.#now);

  sleep = async (ms: number): Promise<void> => {
    await this.#held;
    this.#now += ms;
  };

  hold(): () => void {
    const { promise, resolve } = Promise.withResolvers<void>();
    this.#held = promise;
    return resolve;
  }
}

/** The server as the app sees it: what it answers about the Learner's access, and whether it can. */
export class FakeBillingServer {
  readonly checkoutConfig: CheckoutConfig = {
    environment: "sandbox",
    clientToken: "test_client_token",
    prices: { pass90d: "pri_pass_90d", monthly: "pri_monthly", annual: "pri_annual" },
  };
  readonly api: BillingApiClient;
  answer: () => Promise<EntitlementSnapshot> = async () => snapshotOf("free");
  asked = 0;

  constructor(signedInAs: LearnerSession | null) {
    const session = createSessionStore();
    session.write(signedInAs);
    this.api = {
      session,
      sendEmailOtp: async () => {},
      verifyEmailOtp: async (email, otp) => {
        if (otp !== signInCode) throw new BillingApiError("bad-request", 400, "Invalid OTP");
        const next = { ...learner, email };
        session.write(next);
        return next;
      },
      signOut: async () => session.write(null),
      getCheckoutConfig: async () => this.checkoutConfig,
      getLearnerEntitlement: () => {
        this.asked += 1;
        return this.answer();
      },
    };
  }

  free(passEndedAt: Date | null = null): void {
    this.answer = async () => snapshotOf("free", null, passEndedAt);
  }

  passUntil(expiresAt: Date): void {
    this.answer = async () => snapshotOf("thailand_pass", expiresAt);
  }

  subscriptionUntil(expiresAt: Date): void {
    this.answer = async () => snapshotOf("subscription", expiresAt);
  }

  offline(): void {
    this.answer = () => Promise.reject(new BillingApiError("offline", 0, "offline"));
  }
}

/** Paddle's form: it records what the app opened, and the test plays the Learner's part. */
export class FakePaddle implements PaddleCheckoutAdapter {
  readonly opened: PaddleCheckoutOpenOptions[] = [];
  /** Whether its form appears at once, or only when the test says that it has loaded. */
  loadsAtOnce = true;

  openCheckout = async (options: PaddleCheckoutOpenOptions): Promise<void> => {
    this.opened.push(options);
    if (this.loadsAtOnce) options.onEvent({ type: "checkout.loaded" });
  };

  emit(...events: (PaddleCheckoutEvent | PlainPaddleEvent)[]): void {
    for (const event of events) {
      this.opened.at(-1)?.onEvent(typeof event === "string" ? { type: event } : event);
    }
  }
}

/** The events that say nothing more than their name. */
export type PlainPaddleEvent = Exclude<
  PaddleCheckoutEvent["type"],
  "checkout.totals" | "checkout.payment_started"
>;

const loadStorage = async () => getRxStorageDexie();

export function openTestConnection(name: string, openStorage?: () => SettingStorage): DbConnection {
  return createDbConnection({ loadStorage, name, ...(openStorage && { openStorage }) });
}

/**
 * Opens the database before a screen mounts, as the rail does in the app. A screen that has to wait for
 * it keeps its fallback for 300 ms, in every test. A database that cannot open is left to the screen.
 */
export async function openFirst(connection: DbConnection): Promise<void> {
  await connection.open().catch(() => undefined);
}

export async function clearTestDatabases(nameFragment: string): Promise<void> {
  const databases = await indexedDB.databases();
  await Promise.all(
    databases.flatMap(({ name }) =>
      name?.includes(nameFragment) === true ? [deleteDatabase(name)] : [],
    ),
  );
}

function snapshotOf(
  status: EntitlementSnapshot["status"],
  expiresAt: Date | null = null,
  passEndedAt: Date | null = null,
): EntitlementSnapshot {
  return {
    status,
    expiresAt: expiresAt?.toISOString() ?? null,
    passEndedAt: passEndedAt?.toISOString() ?? null,
    checkedAt: day0.toISOString(),
    subscriptionActive: status === "subscription",
    offlineAllowanceDays: 7,
  };
}

function deleteDatabase(name: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.deleteDatabase(name);
    request.addEventListener("success", () => resolve(), { once: true });
    request.addEventListener("error", () => reject(request.error), { once: true });
    request.addEventListener(
      "blocked",
      () => reject(new Error(`Deletion of IndexedDB database "${name}" was blocked`)),
      { once: true },
    );
  });
}
