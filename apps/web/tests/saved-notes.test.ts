import { createDb } from "@streetthai/db";
import { getRxStorageMemory } from "rxdb/plugins/storage-memory";
import { expect, test } from "vitest";
import { SavedDevice, finish, type Tab } from "./saved-device.ts";

test("a phrase saved before the database is open is there at the next start, from the first moment", async () => {
  await withDevice("closed-early", async (device) => {
    const first = device.open();
    void first.store.save("how-much");
    first.crash();

    const next = device.open();
    void next.store.load();
    expect(ids(next)).toEqual(["how-much"]);

    await finish(next);
    expect(ids(next)).toEqual(["how-much"]);
    expect(device.local.size).toBe(0);
  });
});

test("a browser that keeps no notes saves as soon as the database is open", async () => {
  await withDevice("full", async (device) => {
    device.isStorageFull = true;
    const tab = device.open();
    const saving = tab.store.save("how-much");
    await finish(tab);
    await saving;

    expect(ids(tab)).toEqual(["how-much"]);
    expect(await afterRestart(device)).toEqual(["how-much"]);
  });
});

test("a removal that could not be noted is not undone by the older note of the save", async () => {
  await withDevice("full-later", async (device) => {
    const tab = device.open();
    const saving = tab.store.save("how-much");
    device.isStorageFull = true;
    const removing = tab.store.remove(tab.store.read().phrases);
    expect(device.local.size).toBe(0);
    await finish(tab);
    await Promise.all([saving, removing]);

    expect(await afterRestart(device)).toEqual([]);
  });
});

test("a save that the device refused says so, and does not come back at the next start", async () => {
  await withDevice("refused", async (device) => {
    device.isDiskFull = true;
    const tab = device.open();
    const answer = tab.store.save("how-much", tab.tell).then(
      () => "saved",
      (error) => String(error),
    );
    await finish(tab);
    expect(await answer).toBe("Error: the disk is full");

    expect(ids(tab)).toEqual([]);
    device.isDiskFull = false;
    expect(await afterRestart(device)).toEqual([]);
  });
});

/** Before each step at the database, and after the last one. */
const moments = [0, 1, 2, 3, 4, 5, 6];

test.each(moments)(
  "a phrase saved on a page that is left after %i steps is there at the next start",
  async (steps) => {
    await withDevice(`left-${steps}`, async (device) => {
      const tab = device.open();
      void tab.store.save("how-much", tab.tell);
      for (let step = 0; step < steps; step += 1) await tab.step();
      tab.leave();
      await finish(tab);

      expect(await afterRestart(device)).toEqual(["how-much"]);
      expect(device.local.size).toBe(0);
    });
  },
);

test.each(moments)(
  "a phrase removed on a page that is left after %i steps is gone at the next start",
  async (steps) => {
    await withDevice(`left-removed-${steps}`, async (device) => {
      const early = device.open();
      void early.store.save("how-much");
      await finish(early);
      early.crash();
      device.now += 1000;

      const tab = device.open();
      void tab.store.load();
      await finish(tab);
      void tab.store.remove(tab.store.read().phrases, tab.tell);
      for (let step = 0; step < steps; step += 1) await tab.step();
      tab.leave();
      await finish(tab);

      expect(await afterRestart(device)).toEqual([]);
      expect(device.local.size).toBe(0);
    });
  },
);

test("a save that the device refused after the Learner had gone on stays noted, and the next start stores it", async () => {
  await withDevice("refused-unseen", async (device) => {
    device.isDiskFull = true;
    const tab = device.open();
    const saving = tab.store.save("how-much", async () => false);
    await finish(tab);

    expect(await saving).toBe(false);
    expect(ids(tab)).toEqual(["how-much"]);
    expect(device.local.size).toBe(1);
    tab.crash();

    device.isDiskFull = false;
    expect(await afterRestart(device)).toEqual(["how-much"]);
    expect(device.local.size).toBe(0);
  });
});

test("a note that the next start cannot carry out stays in sight, and the start after it does", async () => {
  await withDevice("refused-later", async (device) => {
    const first = device.open();
    void first.store.save("how-much");
    first.crash();
    device.isDiskFull = true;

    expect(await afterRestart(device)).toEqual(["how-much"]);
    expect(device.local.size).toBe(1);

    device.isDiskFull = false;
    expect(await afterRestart(device)).toEqual(["how-much"]);
    expect(device.local.size).toBe(0);
  });
});

test("a note that this version cannot read changes nothing and does not stop the others", async () => {
  await withDevice("unreadable", async (device) => {
    const first = device.open();
    void first.store.save("how-much");
    first.crash();
    device.local.set("streetthai.saved-note.v1:pay-cash", "saved");
    device.local.set("streetthai.saved-note.v1:check-bill", '{"at":1}');

    expect(await afterRestart(device)).toEqual(["how-much"]);
  });
});

test("the last saved phrase stands first, also after the device's clock went back", async () => {
  await withDevice("clock", async (device) => {
    const tab = device.open();
    void tab.store.save("how-much");
    device.now -= 1_000_000;
    void tab.store.save("pay-cash");
    await finish(tab);

    expect(await afterRestart(device)).toEqual(["pay-cash", "how-much"]);
  });
});

test("no tap is called done when the device refused all of them", async () => {
  await withDevice("refused-chain", async (device) => {
    device.isDiskFull = true;
    const { store, ...tab } = device.open();
    const { tell } = tab;
    const saving = store.save("how-much", tell);
    const phrases = store.read().phrases;
    const taps = [
      saving,
      store.remove(phrases, tell),
      store.restore(phrases, tell),
      store.remove(phrases, tell),
      store.restore(phrases, tell),
    ];
    const answers = Promise.all(taps.map((done) => done.catch(() => "refused")));
    await finish({ store, ...tab });

    expect(await answers).toEqual(taps.map(() => "refused"));
    expect(device.local.size).toBe(0);
  });
});

test("a save in one tab is not called done once another tab removed the phrase", async () => {
  await withDevice("removed-elsewhere", async (device) => {
    const one = device.open();
    const saving = one.store.save("how-much");
    const other = device.open();
    void other.store.load();
    device.now += 1000;
    const removing = other.store.remove(other.store.read().phrases);
    await finish(one);
    await finish(other);

    expect(await saving).toBe(false);
    expect(await removing).toBe(true);
    expect(await afterRestart(device)).toEqual([]);
  });
});

test("a removal that the device refused leaves the phrase that an earlier visit saved", async () => {
  await withDevice("refused-after-visit", async (device) => {
    const first = device.open();
    void first.store.save("how-much");
    first.crash();
    device.isDiskFull = true;
    device.now += 1000;

    const next = device.open();
    void next.store.load();
    const answer = next.store.remove(next.store.read().phrases, next.tell).catch(() => "refused");
    await finish(next);
    expect(await answer).toBe("refused");
    expect(ids(next)).toEqual(["how-much"]);
    next.crash();

    device.isDiskFull = false;
    expect(await afterRestart(device)).toEqual(["how-much"]);
  });
});

test("a save that one tab could not store is still stored by the other tab that asked for it", async () => {
  await withDevice("refused-elsewhere", async (device) => {
    const [one, other] = [device.open(), device.open()];
    const saving = one.store.save("how-much");
    device.now += 1000;
    const refused = other.store.save("how-much", other.tell).catch(() => "refused");
    device.isDiskFull = true;
    await finish(other);
    expect(await refused).toBe("refused");

    device.isDiskFull = false;
    await finish(one);
    expect(await saving).toBe(true);
    expect(ids(one)).toEqual(["how-much"]);
  });
});

test("a tab that stopped in the middle of its turn does not hide the saved phrases from another", async () => {
  await withDevice("suspended", async (device) => {
    const early = device.open();
    const saving = early.store.save("pay-cash");
    await finish(early);
    await saving;
    device.now += 1000;
    const suspended = device.open();
    void suspended.store.save("how-much");
    await suspended.step();
    await suspended.step();

    const next = device.open();
    void next.store.load();
    await finish(next);

    expect(next.store.read().isLoaded).toBe(true);
    expect(ids(next)).toEqual(["how-much", "pay-cash"]);
  });
});

test("without the code of the database, every tap shows on and is stored at the next start", async () => {
  await withDevice("no-code", async (device) => {
    const early = device.open();
    void early.store.save("pay-cash");
    await finish(early);
    early.crash();

    device.isCodeMissing = true;
    const tab = device.open();
    void tab.store.load();
    const taps = [tab.store.save("how-much"), tab.store.save("check-bill")];
    const [gone] = tab.store.read().phrases;
    taps.push(tab.store.remove(gone === undefined ? [] : [gone]));
    await finish(tab);
    expect(await Promise.all(taps)).toEqual([false, false, false]);
    expect(ids(tab)).toEqual(["how-much"]);
    taps.push(tab.store.restore(gone === undefined ? [] : [gone]));
    await finish(tab);
    expect(await taps[3]).toBe(false);
    expect(ids(tab)).toEqual(["check-bill", "how-much"]);
    tab.crash();

    device.isCodeMissing = false;
    expect(await afterRestart(device)).toEqual(["check-bill", "how-much", "pay-cash"]);
    expect(device.local.size).toBe(0);
  });
});

test("without the code of the database and without a note, a tap is refused and the one before it stays", async () => {
  await withDevice("no-code-no-note", async (device) => {
    device.isCodeMissing = true;
    const tab = device.open();
    const saving = tab.store.save("how-much");
    await finish(tab);
    expect(await saving).toBe(false);

    device.isStorageFull = true;
    const refusedSave = tab.store.save("pay-cash").catch(() => "refused");
    await finish(tab);
    expect(await refusedSave).toBe("refused");
    expect(ids(tab)).toEqual(["how-much"]);
    tab.crash();

    device.isStorageFull = false;
    device.isCodeMissing = false;
    expect(await afterRestart(device)).toEqual(["how-much"]);
  });
});

async function withDevice(
  name: string,
  check: (device: SavedDevice) => Promise<void>,
): Promise<void> {
  const db = await createDb({ storage: getRxStorageMemory(), name: `saved-notes-${name}` });
  try {
    await check(new SavedDevice(db));
  } finally {
    await db.close();
  }
}

/** What a new start of the app shows once it is at rest. */
async function afterRestart(device: SavedDevice): Promise<readonly string[]> {
  const tab = device.open();
  void tab.store.load();
  await finish(tab);
  tab.crash();
  return ids(tab);
}

function ids({ store }: Tab): readonly string[] {
  return store.read().phrases.map(({ id }) => id);
}
