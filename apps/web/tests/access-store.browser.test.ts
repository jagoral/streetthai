import type { EntitlementSnapshot } from "@streetthai/entitlements/client";
import { afterEach, beforeEach, expect, test } from "vitest";
import { createAccessStore, type AccessStore } from "../src/billing/access-store.ts";
import type { LearnerSession } from "../src/billing/session-store.ts";
import { createDbConnection } from "../src/db/use-street-thai-db.ts";
import {
  FakeBillingServer,
  FakeClock,
  clearTestDatabases,
  day0,
  daysAfter,
  learner,
  openTestConnection,
} from "./billing-harness.ts";

const TEST_DB_NAME = "streetthai-access-test";
let connection = openTestConnection(TEST_DB_NAME);

beforeEach(async () => {
  await clearTestDatabases(TEST_DB_NAME);
  connection = openTestConnection(TEST_DB_NAME);
});

afterEach(async () => {
  const { db } = await connection.open();
  await db.close();
});

test("a signed-out Learner is free as soon as the phone's cache is open, without the server", async () => {
  const { store, server } = createStore(null);
  expect(store.read()).toBeUndefined();

  await store.refresh();

  expect(store.read()).toMatchObject({ hasPaidAccess: false, passEndedAt: null });
  expect(server.asked).toBe(0);
  expect(store.isConfirmed()).toBe(true);
});

test("a signed-in Learner without a cached Pass stays unknown until the server answers", async () => {
  const { store, server, clock } = createStore(learner);
  const answer = Promise.withResolvers<EntitlementSnapshot>();
  const asked = Promise.withResolvers<void>();
  clock.hold();
  server.answer = () => {
    asked.resolve();
    return answer.promise;
  };
  const refreshed = store.refresh();
  await asked.promise;
  expect(store.read()).toBeUndefined();

  server.passUntil(daysAfter(40), true);
  answer.resolve(await server.answer());
  await refreshed;

  expect(store.read()).toMatchObject({ hasPaidAccess: true, expiresAt: daysAfter(40) });
  expect(store.isConfirmed()).toBe(true);
});

test("a server that does not answer within three seconds leaves the Learner free", async () => {
  const { store, server, clock } = createStore(learner);
  const answer = Promise.withResolvers<EntitlementSnapshot>();
  server.answer = () => answer.promise;

  await store.refresh();

  expect(clock.now().getTime() - day0.getTime()).toBe(3_000);
  expect(store.read()).toMatchObject({ hasPaidAccess: false });
  expect(store.isConfirmed()).toBe(false);

  server.free();
  answer.resolve(await server.answer());
  await expect.poll(() => store.isConfirmed()).toBe(true);
});

test("a Pass in the phone's cache counts before the server answers, and also offline", async () => {
  const { db } = await connection.open();
  await db.reconcileEntitlement(
    { status: "thailand_pass", expiresAt: daysAfter(5), passEndedAt: null, checkedAt: day0 },
    day0,
  );
  const { store, server } = createStore(learner);
  server.offline();
  const seen: (boolean | undefined)[] = [];
  store.subscribe(() => seen.push(store.read()?.hasPaidAccess));

  await store.refresh();

  expect(new Set(seen)).toEqual(new Set([true]));
  expect(store.isConfirmed()).toBe(false);
});

test("a change in the phone's cache reaches the screens, and equal reads stay the same object", async () => {
  const { store } = createStore(null);
  await store.refresh();
  const free = store.read();
  expect(store.read()).toBe(free);
  let changes = 0;
  const unsubscribe = store.subscribe(() => (changes += 1));

  const { db } = await connection.open();
  await db.reconcileEntitlement(
    { status: "free", expiresAt: null, passEndedAt: daysAfter(-1), checkedAt: day0 },
    day0,
  );

  await expect.poll(() => store.read()?.passEndedAt).toEqual(daysAfter(-1));
  expect(changes).toBeGreaterThan(0);
  unsubscribe();
});

test("a phone that cannot open its storage gets the free phrases", async () => {
  const broken = createDbConnection({
    loadStorage: () => Promise.reject(new Error("storage unavailable")),
  });
  const { store } = createStore(learner, broken);

  await store.refresh();

  expect(store.read()).toMatchObject({ hasPaidAccess: false });
});

test("checks that run at the same time share one request, and the next one asks again", async () => {
  const { store, server } = createStore(learner);
  await Promise.all([store.refresh(), store.refresh(), store.refresh()]);
  expect(server.asked).toBe(1);
  await store.refresh();
  expect(server.asked).toBe(2);
});

test("a Learner who signs in during a check gets a check of their own", async () => {
  const { store, server } = createStore(learner);
  await store.refresh();
  server.answer = () => new Promise(() => {});
  void store.refresh();
  server.passUntil(daysAfter(40));
  server.api.session.write({ ...learner, learnerId: "learner-2", token: "tok-2" });
  await expect.poll(() => store.read()?.hasPaidAccess).toBe(true);
});

interface CreatedStore {
  store: AccessStore;
  server: FakeBillingServer;
  clock: FakeClock;
}

function createStore(signedInAs: LearnerSession | null, db = connection): CreatedStore {
  const server = new FakeBillingServer(signedInAs);
  const clock = new FakeClock();
  const store = createAccessStore({ connection: db, billingApi: server.api, clock });
  return { store, server, clock };
}
