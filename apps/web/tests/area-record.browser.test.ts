import { createDb } from "@streetthai/db";
import { isConfirmed, parseDeviceRecord } from "@streetthai/progress";
import { getRxStorageDexie } from "rxdb/plugins/storage-dexie";
import { afterEach, beforeEach, expect, test } from "vitest";
import { clearTestDatabases } from "../../../packages/db/tests/clear-test-databases.ts";
import { createDbConnection } from "../src/db/use-street-thai-db.ts";
import { createSavedStore } from "../src/features/saved/saved-store.ts";
import { areaKey, createArea } from "../src/lib/area.ts";
import { inTurnAcrossTabs } from "../src/lib/in-turn.ts";
import { createAreaRecord, onlyInTurn, recordKey } from "../src/sync/area-record.ts";
import { ProgressServer } from "./progress-server.ts";

const today = "2026-12-27";
const lock = "area-record-test";
const clock = {
  now: () => new Date("2026-12-27T09:00:00.000Z"),
  sleep: () => new Promise<void>(() => {}),
};
const open: (() => Promise<void>)[] = [];
let ids = 0;

/** A tab in the area with this name, on the real storage, database and locks of the browser. */
async function openTab(name: string) {
  localStorage.setItem(areaKey, `${name}:`);
  const area = createArea(() => localStorage);
  const databaseName = area.databaseName();
  const connection = createDbConnection({
    loadStorage: async () => getRxStorageDexie(),
    name: databaseName,
    openStorage: area.openStorage,
    sleep: clock.sleep,
  });
  const { db } = await connection.open();
  open.push(() => db.close());
  const { openStorage } = area;
  return {
    saved: createSavedStore({ connection, clock, openStorage, inTurn: inTurnAcrossTabs(lock) }),
    record: createAreaRecord({
      openStorage,
      openMemoryBank: async () => db.memoryBank,
      inTurn: onlyInTurn(lock),
      today: () => today,
      newId: () => `id-${(ids += 1)}`,
    }),
    kept: () => parseDeviceRecord(openStorage().getItem(recordKey)),
    databaseName,
  };
}

beforeEach(clear);
afterEach(clear);

async function clear() {
  await Promise.all(open.splice(0).map((close) => close()));
  await clearTestDatabases("streetthai-area-record-test");
  localStorage.clear();
}

test("saved phrases go from one area to another, while somebody taps, and are there after a restart", async () => {
  const server = new ProgressServer();
  const phone = await openTab("area-record-test-phone");
  const laptop = await openTab("area-record-test-laptop");
  await phone.saved.save("how-much");
  await phone.saved.save("pay-cash");
  const request = await phone.record.note();
  await phone.record.receive(request, server.answer(request, today));

  const asked = await laptop.record.note();
  const answer = server.answer(asked, today);
  await Promise.all([
    laptop.saved.save("hello"),
    laptop.record.receive(asked, answer),
    laptop.saved.save("thank-you"),
  ]);
  const everything = ["hello", "how-much", "pay-cash", "thank-you"];
  expect(savedIn(laptop)).toEqual(everything);

  const next = await laptop.record.note();
  const last = await laptop.record.receive(next, server.answer(next, today));
  expect(isConfirmed(last)).toBe(true);
  expect(laptop.kept()).toEqual(last);
  const saves = [...server.account.entries.values()].filter(({ kind }) => kind === "save");
  expect(saves).toHaveLength(everything.length);

  await Promise.all(open.splice(0).map((close) => close()));
  const db = await createDb({ storage: getRxStorageDexie(), name: laptop.databaseName });
  open.push(() => db.close());
  await db.memoryBank.preload();
  expect(
    db.memoryBank
      .phrases()
      ?.map(({ id }) => id)
      .toSorted(),
  ).toEqual(everything);
});

test("a browser without locks notes nothing", async () => {
  const noLocks = onlyInTurn(lock, () => {
    throw new Error("no locks");
  });
  await expect(noLocks(refuse)).rejects.toThrow("no locks");
});

function refuse(): Promise<never> {
  return Promise.reject(new Error("it ran"));
}

function savedIn({ saved }: Awaited<ReturnType<typeof openTab>>) {
  return saved
    .read()
    .phrases.map(({ id }) => id)
    .toSorted();
}
