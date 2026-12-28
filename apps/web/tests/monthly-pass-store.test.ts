import { PGlite } from "@electric-sql/pglite";
import { createFakePaddle, createPassKeeper } from "@streetthai/api";
import {
  drizzleEntitlementStore,
  entitlementsSchema,
  freeDaysFor,
  MS_PER_DAY,
  parsePaddleWebhook,
} from "@streetthai/entitlements";
import { createWideEventLogger } from "@streetthai/logging";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { fileURLToPath } from "node:url";
import { beforeAll, beforeEach, expect, test } from "vitest";

const queries: string[] = [];
const db = drizzle({
  client: new PGlite(),
  logger: { logQuery: (query) => void queries.push(query) },
});
const start = Date.UTC(2026, 11, 27, 11, 45);
const prices = { pass90d: "pri_pass", monthly: "pri_month", annual: "pri_year" };

/** `toMatchObject` in Bun 1.4.5 takes any two dates for equal, so dates are compared as text. */
const plain = (value: unknown): unknown => JSON.parse(JSON.stringify(value));

function openShop() {
  let nowMs = start;
  let isDeleted = false;
  const now = () => new Date(nowMs);
  const store = drizzleEntitlementStore(db, { learnerExists: async () => !isDeleted });
  const paddle = createFakePaddle({ now });
  const keeper = createPassKeeper({
    now,
    logger: createWideEventLogger({ now, write: () => {} }),
    store,
    paddle: paddle.api,
    place: "staging",
    emailSender: { send: async () => {} },
    emailFrom: "a@streetthai.test",
    alarmTo: "b@streetthai.test",
    appUrl: "https://streetthai.test",
    emailOf: async () => "sam@example.com",
  });
  return {
    store,
    paddle,
    keeper,
    now,
    row: () => store.getByLearnerId("sam"),
    goTo: (ms: number) => {
      nowMs = ms;
    },
    deleteAccount: () => {
      isDeleted = true;
    },
    async subscribe() {
      const row = await store.openRow("sam", "Asia/Bangkok", now());
      const checkout = await paddle.api.createCheckout(
        {
          learnerId: "sam",
          place: "staging",
          art16mConsentedAt: now().toISOString(),
          legalTextDate: "28 Dec 2026",
          timeZone: "Asia/Bangkok",
        },
        freeDaysFor(row, now()),
      );
      return paddle.finishCheckout(checkout);
    },
    async deliver(bodies: readonly string[]) {
      const results: string[] = [];
      for (const body of bodies) {
        const event = parsePaddleWebhook(body, prices);
        if (event.kind === "malformed") throw new RangeError(event.parseReason);
        results.push((await store.ingestPaddleWebhook(event, now())).result);
      }
      return results;
    },
  };
}

beforeAll(async () => {
  await migrate(db, {
    migrationsFolder: fileURLToPath(new URL("../drizzle", import.meta.url)),
  });
});

beforeEach(async () => {
  await db.delete(entitlementsSchema.learnerEntitlements);
  await db.delete(entitlementsSchema.paddleWebhookEvents);
});

test("free days, a paid month and a cancel leave the right row, whether told by messages or by a look", async () => {
  const { paddle, keeper, subscribe, deliver, goTo, row } = openShop();
  await subscribe();
  expect(await deliver([...paddle.messages, ...paddle.messages])).toEqual(["applied", "duplicate"]);
  expect(plain(await row())).toMatchObject({
    paddleStatus: "trialing",
    expiresAt: new Date(start + 7 * MS_PER_DAY).toISOString(),
    timeZone: "Asia/Bangkok",
    legalTextDate: "28 Dec 2026",
  });

  goTo(start + 7 * MS_PER_DAY);
  paddle.bill();
  await keeper.look();
  goTo(start + 10 * MS_PER_DAY);
  expect(await keeper.cancel("sam")).toBe("done");
  goTo(start + 37 * MS_PER_DAY);
  paddle.bill();
  await keeper.look();

  expect(paddle.payments).toHaveLength(1);
  expect(plain(await row())).toMatchObject({
    paddleStatus: "canceled",
    subscriptionActive: false,
    expiresAt: new Date(start + 37 * MS_PER_DAY).toISOString(),
    cancelAskedAt: new Date(start + 10 * MS_PER_DAY).toISOString(),
  });
});

test("an account that had free days gets none again, not after a cancel and not from an old tab", async () => {
  const { store, paddle, keeper, subscribe, goTo, row, now } = openShop();
  await subscribe();
  await keeper.look();
  await keeper.cancel("sam");
  goTo(start + 8 * MS_PER_DAY);
  paddle.bill();
  await keeper.look();
  expect(freeDaysFor(await row(), now())).toBe(0);

  const again = await subscribe();
  await keeper.look();
  expect(paddle.statusOf(again)).toBe("active");
  expect((await store.getByLearnerId("sam"))?.paddleSubscriptionId).toBe(again);
});

test("a 90-day Pass that runs gives its days as free days, and a refunded one gives none", async () => {
  const { store, row, now, deliver, goTo } = openShop();
  await store.openRow("sam", "Asia/Bangkok", now());
  const message = (event_id: string, event_type: string, data: object) =>
    JSON.stringify({ event_id, event_type, occurred_at: now().toISOString(), data });
  await deliver([
    message("evt_1", "transaction.completed", {
      id: "txn_1",
      subscription_id: null,
      custom_data: { learnerId: "sam" },
      items: [{ price: { id: "pri_pass" } }],
    }),
  ]);
  goTo(start + 50.5 * MS_PER_DAY);
  expect(freeDaysFor(await row(), now())).toBe(40);

  await deliver([
    message("evt_2", "adjustment.updated", {
      transaction_id: "txn_1",
      action: "refund",
      status: "approved",
    }),
  ]);
  expect(freeDaysFor(await row(), now())).toBe(0);
});

test("a deleted account is known by its row, and its subscription ends", async () => {
  const { store, paddle, keeper, subscribe, deleteAccount } = openShop();
  const subscriptionId = await subscribe();
  await keeper.look();
  deleteAccount();
  await keeper.look();

  expect(paddle.statusOf(subscriptionId)).toBe("canceled");
  expect(await store.lookAt(["sam", "nobody"])).toMatchObject([
    { learnerId: "sam", isAccountThere: false },
    { learnerId: "nobody", row: null },
  ]);
});

test("each change of a row takes the lock on it first", async () => {
  const { store, paddle, subscribe, deliver, now } = openShop();
  await subscribe();
  queries.length = 0;
  await deliver(paddle.messages);
  await store.changeRow("sam", (row) => ({ ...row, cancelAskedAt: now() }), now());

  const ofRow = queries.filter((query) => /(select|update) .*"learner_entitlements"/.test(query));
  expect(ofRow.map((query) => (query.endsWith("for update") ? "lock" : query.slice(0, 6)))).toEqual(
    ["lock", "update", "lock", "update"],
  );
});

test("the row that an older server writes, without the new columns, still works", async () => {
  await db.execute(
    sql`insert into learner_entitlements (learner_id, status, expires_at) values ('sam', 'thailand_pass', ${new Date(start + MS_PER_DAY).toISOString()})`,
  );
  const { row } = openShop();

  expect(await row()).toMatchObject({
    status: "thailand_pass",
    paddleStatus: null,
    cancelAskedAt: null,
    remindedAt: null,
    timeZone: null,
  });
});
