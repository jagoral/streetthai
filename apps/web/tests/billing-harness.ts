import {
  MS_PER_DAY,
  type CheckoutConfig,
  type EntitlementSnapshot,
  type PassSnapshot,
} from "@streetthai/entitlements/client";
import { getRxStorageDexie } from "rxdb/plugins/storage-dexie";
import {
  BillingApiError,
  type BillingApiClient,
  type PassAgreement,
} from "../src/billing/api-client.ts";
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
  constructor(from = day0) {
    this.#now = from.getTime();
  }

  now = (): Date => new Date(this.#now);

  sleep = async (ms: number): Promise<void> => {
    this.#current = this.#next.shift() ?? this.#current;
    await this.#current;
    this.#now += ms;
  };

  /**
   * Holds the next sleep and all after it, up to the next hold, and returns what lets them go. Sleeps meet holds in
   * their order, because the app goes to sleep a moment after the page shows why: a test that lets go in that moment
   * and holds again still means the sleep that is about to come.
   */
  hold(): () => void {
    const { promise, resolve } = Promise.withResolvers<void>();
    this.#next.push(promise);
    return resolve;
  }

  #now: number;
  #current: Promise<void> = Promise.resolve();
  /** The holds that no sleep has met yet. */
  readonly #next: Promise<void>[] = [];
}

/** The server as the app sees it: what it answers about the Learner's access, and whether it can. */
export class FakeBillingServer {
  readonly checkoutConfig: CheckoutConfig = {
    environment: "sandbox",
    clientToken: "test_client_token",
  };
  readonly api: BillingApiClient;
  answer: () => Promise<EntitlementSnapshot> = async () => snapshotOf("free");
  asked = 0;
  /** What the Learner agreed to, once for each checkout that was made. */
  readonly started: PassAgreement[] = [];
  /** What the server does when it is asked for a change. */
  change: () => Promise<void> = async () => {};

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
      startPass: async (agreement) => {
        await this.change();
        this.started.push(agreement);
        return `txn_${this.started.length}`;
      },
      cancelPass: async () => {
        await this.change();
        await this.#edit(({ phase, endsAt }) =>
          phase === "payment_refused"
            ? { phase: "ended", endsAt, isCancelled: true }
            : { phase, endsAt, isCancelled: true },
        );
        return this.answer();
      },
      turnPassOnAgain: async () => {
        await this.change();
        await this.#edit((pass) => ({ ...pass, isCancelled: false }));
        return this.answer();
      },
      changeCard: async () => {
        await this.change();
        return "txn_card";
      },
    };
  }

  free(passEndedAt: Date | null = null): void {
    this.answer = async () => snapshotOf("free", null, passEndedAt);
  }

  /** A paid month, whose next payment is at `endsAt`. */
  passUntil(endsAt: Date, isCancelled = false): void {
    this.answer = async () => monthlySnapshot("paid", endsAt, isCancelled);
  }

  freeDaysUntil(endsAt: Date, isCancelled = false): void {
    this.answer = async () => monthlySnapshot("free_days", endsAt, isCancelled);
  }

  /** The payment at `endsAt` did not go through. */
  refusedAt(endsAt: Date): void {
    this.answer = async () => monthlySnapshot("payment_refused", endsAt, false);
  }

  /** A 90-day Pass from before the monthly one. */
  oldPassUntil(expiresAt: Date): void {
    this.answer = async () => ({ ...snapshotOf("thailand_pass", expiresAt), freeDays: 1 });
  }

  async #edit(change: (pass: PassSnapshot) => PassSnapshot): Promise<void> {
    const { pass } = await this.answer();
    if (pass === null || pass === undefined || pass.endsAt === null) return;
    const { phase, endsAt, isCancelled } = change(pass);
    const at = new Date(endsAt ?? day0);
    this.answer = async () => monthlySnapshot(phase, at, isCancelled);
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
    pass:
      passEndedAt === null
        ? null
        : { phase: "ended", endsAt: passEndedAt.toISOString(), isCancelled: true },
    freeDays: passEndedAt === null ? 7 : 0,
  };
}

/** The server's answer about a monthly Pass, which stays open for an hour more while a payment is expected. */
export function monthlySnapshot(
  phase: PassSnapshot["phase"],
  endsAt: Date,
  isCancelled: boolean,
): EntitlementSnapshot {
  const isOpen = phase === "free_days" || phase === "paid";
  const openUntil = isCancelled ? endsAt : new Date(endsAt.getTime() + 60 * 60_000);
  return {
    ...snapshotOf(
      isOpen ? "subscription" : "free",
      isOpen ? openUntil : null,
      isOpen ? null : endsAt,
    ),
    offlineAllowanceDays: phase === "free_days" ? 0 : 7,
    pass: { phase, endsAt: endsAt.toISOString(), isCancelled },
    freeDays: 0,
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
