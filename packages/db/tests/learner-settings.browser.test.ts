import { getRxStorageDexie } from "rxdb/plugins/storage-dexie";
import { afterEach, beforeEach, expect, test } from "vitest";
import { createDb, LEARNER_SETTINGS_ID, learnerSettingsSchema } from "../index.ts";
import { clearTestDatabases } from "./clear-test-databases.ts";

const TEST_DB_NAME = "streetthai-learner-settings-reopen-test";

beforeEach(async () => {
  await clearTestDatabases(TEST_DB_NAME);
});

afterEach(async () => {
  await clearTestDatabases(TEST_DB_NAME);
});

test("persists Learner settings across DB close and reopen", async () => {
  const db = await createDb({
    storage: getRxStorageDexie(),
    name: TEST_DB_NAME,
  });

  try {
    await db.learnerSettings.preload();
    const writeTx = db.learnerSettings.insert({
      id: LEARNER_SETTINGS_ID,
      politeParticle: "ka",
    });
    await writeTx.when("settled");
  } finally {
    await db.close();
  }

  const reopened = await createDb({
    storage: getRxStorageDexie(),
    name: TEST_DB_NAME,
  });

  try {
    await reopened.learnerSettings.preload();
    expect(learnerSettingsSchema.parse(reopened.learnerSettings.get(LEARNER_SETTINGS_ID))).toEqual({
      id: LEARNER_SETTINGS_ID,
      politeParticle: "ka",
    });
  } finally {
    await reopened.close();
  }
});
