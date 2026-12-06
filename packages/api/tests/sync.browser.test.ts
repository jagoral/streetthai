import { createRxDatabase, type RxCollection, type RxJsonSchema } from "rxdb";
import { getRxStorageDexie } from "rxdb/plugins/storage-dexie";
import { filter, firstValueFrom, map, timeout } from "rxjs";
import { afterEach, expect, test } from "vitest";
import {
  replicateLearnerSettings,
  type ClientLearnerSettings,
} from "./harness/replicate-learner-settings.ts";

const retryTime = 50;
const repeats = 4;
let run = 0;
const removeDatabases: (() => Promise<unknown>)[] = [];

afterEach(async () => {
  await Promise.all(removeDatabases.splice(0).map((remove) => remove()));
});

test(
  "offline edits reach the server and a second device after reconnect, with no write lost",
  { repeats },
  async () => {
    const learner = `learner-offline-${++run}`;
    const phone = await openClient(learner, `phone-${run}`);
    const tablet = await openClient(learner, `tablet-${run}`);

    await phone.collection.insert({ id: "default", politeParticle: "krap" });
    await phone.replication.awaitInSync();
    await settledOn(tablet.collection, "krap");

    phone.network.goOffline();
    await phone.collection.upsert({ id: "default", politeParticle: "ka" });
    await phone.collection.upsert({ id: "default", politeParticle: "krap" });
    await phone.collection.upsert({ id: "default", politeParticle: "ka" });
    await wait(retryTime * 4);
    expect(await particleOf(tablet.collection)).toBe("krap");

    phone.network.goOnline();
    await phone.replication.awaitInSync();
    await settledOn(tablet.collection, "ka");

    const laptop = await openClient(learner, `laptop-${run}`);
    await laptop.replication.awaitInitialReplication();
    expect(await particleOf(laptop.collection)).toBe("ka");
  },
);

test(
  "an offline edit survives closing the app and is pushed after reopening online",
  { repeats },
  async () => {
    const learner = `learner-reopen-${++run}`;
    const phone = await openClient(learner, `phone-reopen-${run}`);
    const tablet = await openClient(learner, `tablet-reopen-${run}`);

    await phone.collection.insert({ id: "default", politeParticle: "krap" });
    await phone.replication.awaitInSync();
    await settledOn(tablet.collection, "krap");

    phone.network.goOffline();
    await phone.collection.upsert({ id: "default", politeParticle: "ka" });
    await phone.replication.cancel();
    await phone.database.close();

    const reopened = await openClient(learner, `phone-reopen-${run}`);
    await reopened.replication.awaitInSync();
    await settledOn(tablet.collection, "ka");
    expect(await particleOf(reopened.collection)).toBe("ka");
  },
);

test(
  "a stale offline edit loses to the server's newer state, and every device converges on it",
  { repeats },
  async () => {
    const learner = `learner-conflict-${++run}`;
    const phone = await openClient(learner, `phone-conflict-${run}`);
    const tablet = await openClient(learner, `tablet-conflict-${run}`);

    await phone.collection.insert({ id: "default", politeParticle: "krap" });
    await phone.replication.awaitInSync();
    await settledOn(tablet.collection, "krap");

    phone.network.goOffline();
    await phone.collection.upsert({ id: "default", politeParticle: "ka" });
    await (await tablet.collection.findOne("default").exec())?.remove();
    await tablet.replication.awaitInSync();

    phone.network.goOnline();
    await phone.replication.awaitInSync();
    await settledOn(phone.collection, undefined);

    const laptop = await openClient(learner, `laptop-conflict-${run}`);
    await laptop.replication.awaitInitialReplication();
    expect(await particleOf(laptop.collection)).toBeUndefined();
    expect(await particleOf(tablet.collection)).toBeUndefined();
  },
);

test(
  "content-equality conflict checks accept an offline edit when the server changed and changed back (ABA)",
  { repeats },
  async () => {
    const learner = `learner-aba-${++run}`;
    const phone = await openClient(learner, `phone-aba-${run}`);
    const tablet = await openClient(learner, `tablet-aba-${run}`);

    await phone.collection.insert({ id: "default", politeParticle: "krap" });
    await phone.replication.awaitInSync();
    await settledOn(tablet.collection, "krap");

    phone.network.goOffline();
    await phone.collection.upsert({ id: "default", politeParticle: "ka" });
    await tablet.collection.upsert({ id: "default", politeParticle: "ka" });
    await tablet.replication.awaitInSync();
    await tablet.collection.upsert({ id: "default", politeParticle: "krap" });
    await tablet.replication.awaitInSync();

    phone.network.goOnline();
    await phone.replication.awaitInSync();
    await settledOn(tablet.collection, "ka");
    expect(await particleOf(phone.collection)).toBe("ka");
  },
);

const learnerSettingsRxSchema: RxJsonSchema<ClientLearnerSettings> = {
  version: 0,
  primaryKey: "id",
  type: "object",
  properties: {
    id: { type: "string", maxLength: 64 },
    politeParticle: { type: "string", enum: ["krap", "ka"] },
  },
  required: ["id", "politeParticle"],
  additionalProperties: false,
};

async function openClient(learner: string, name: string) {
  const database = await createRxDatabase<{
    learner_settings: RxCollection<ClientLearnerSettings>;
  }>({
    name: `streetthai-sync-test-${name}`,
    storage: getRxStorageDexie(),
    multiInstance: false,
  });
  removeDatabases.push(() => database.remove());
  const { learner_settings: collection } = await database.addCollections({
    learner_settings: { schema: learnerSettingsRxSchema },
  });
  const network = createNetwork();
  const replication = replicateLearnerSettings({
    collection,
    accessToken: learner,
    fetch: network.fetch,
    retryTime,
    wait,
  });
  return { database, collection, replication, network };
}

function createNetwork() {
  let online = true;
  const inFlight = new Set<AbortController>();
  return {
    goOffline() {
      online = false;
      for (const controller of inFlight) controller.abort();
    },
    goOnline() {
      online = true;
    },
    fetch: (async (input, init) => {
      if (!online) throw new TypeError("Failed to fetch: offline");
      const controller = new AbortController();
      init?.signal?.addEventListener("abort", () => controller.abort());
      inFlight.add(controller);
      controller.signal.addEventListener("abort", () => inFlight.delete(controller));
      return fetch(input, { ...init, signal: controller.signal });
    }) satisfies typeof globalThis.fetch,
  };
}

async function particleOf(collection: RxCollection<ClientLearnerSettings>) {
  return (await collection.findOne("default").exec())?.politeParticle;
}

function settledOn(collection: RxCollection<ClientLearnerSettings>, particle: string | undefined) {
  return firstValueFrom(
    collection.findOne("default").$.pipe(
      map((doc) => doc?.politeParticle),
      filter((value) => value === particle),
      timeout(3_000),
    ),
  );
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
