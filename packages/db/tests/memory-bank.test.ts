import { array, assert, asyncProperty, constantFrom, integer, record } from "fast-check";
import { getRxStorageMemory } from "rxdb/plugins/storage-memory";
import { expect, test } from "vitest";
import { createDb } from "../index.ts";

const NOON = new Date("2026-12-24T12:00:00.000Z");
const seed = 115;

test("the last saved phrase stands first, also after the device's clock went back", async () => {
  await withMemoryBank("clock", async (db) => {
    await db.memoryBank.save("how-much", NOON);
    await db.memoryBank.save("pay-cash", new Date("2020-01-01T00:00:00.000Z"));
    await db.memoryBank.save("check-bill", NOON);
    expect(savedIds(db)).toEqual(["check-bill", "pay-cash", "how-much"]);
  });
});

test("a phrase that is put back stays below one that was saved after it, also when the clock went back", async () => {
  await withMemoryBank("undo-clock", async (db) => {
    const howMuch = await db.memoryBank.save("how-much", NOON);
    await db.memoryBank.remove(["how-much"]);
    await db.memoryBank.save("pay-cash", new Date("2020-01-01T00:00:00.000Z"));
    await db.memoryBank.restore([howMuch, howMuch]);
    expect(savedIds(db)).toEqual(["pay-cash", "how-much"]);
  });
});

test("saving a saved phrase again changes nothing", async () => {
  await withMemoryBank("twice", async (db) => {
    const first = await db.memoryBank.save("how-much", NOON);
    await db.memoryBank.save("pay-cash", NOON);
    const again = await db.memoryBank.save("how-much", new Date("2026-12-25T12:00:00.000Z"));
    expect(again).toEqual(first);
    expect(savedIds(db)).toEqual(["pay-cash", "how-much"]);
  });
});

test("removing a phrase that is not saved does nothing", async () => {
  await withMemoryBank("unknown", async (db) => {
    await db.memoryBank.save("how-much", NOON);
    await db.memoryBank.remove(["pay-cash"]);
    expect(savedIds(db)).toEqual(["how-much"]);
  });
});

test("putting back a phrase that was saved again since leaves it where it is now", async () => {
  await withMemoryBank("late-restore", async (db) => {
    const first = await db.memoryBank.save("how-much", NOON);
    await db.memoryBank.save("pay-cash", NOON);
    await db.memoryBank.remove(["how-much"]);
    await db.memoryBank.save("how-much", NOON);
    await db.memoryBank.restore([first]);
    expect(savedIds(db)).toEqual(["how-much", "pay-cash"]);
  });
});

test("a listener hears the first load and each change, and the list stays the same in between", async () => {
  const db = await createDb({ storage: getRxStorageMemory(), name: "memory-bank-listener" });
  try {
    const { memoryBank } = db;
    const heard: number[] = [];
    const stop = memoryBank.subscribe(() => heard.push(memoryBank.phrases()?.length ?? -1));
    expect(memoryBank.phrases()).toBeUndefined();
    await memoryBank.preload();
    expect(heard.at(-1)).toBe(0);
    const { id, savedAt } = await memoryBank.save("how-much", NOON);
    expect(heard.at(-1)).toBe(1);
    expect(memoryBank.phrases()).toEqual([{ id, savedAt }]);
    expect(Object.keys(memoryBank.phrases()?.[0] ?? {})).toEqual(["id", "savedAt"]);
    expect(memoryBank.phrases()).toBe(memoryBank.phrases());
    await memoryBank.remove(["how-much"]);
    expect(heard.at(-1)).toBe(0);
    stop();
    const count = heard.length;
    await memoryBank.save("pay-cash", NOON);
    expect(heard).toHaveLength(count);
  } finally {
    await db.close();
  }
});

const phraseId = constantFrom("how-much", "pay-cash", "check-bill");
const step = record({
  kind: constantFrom("save", "remove", "remove and put back"),
  id: phraseId,
  minutes: integer({ min: -60, max: 60 }),
});

/** A database takes about 10 ms to close, alone or beside others. RxDB lets 13 collections be open, and each has 3. */
const closedTogether = 4;

test("any run of quick saves, removals and restores ends as if each had waited for the last", async () => {
  let run = 0;
  const open: Db[] = [];
  const closeAll = () => Promise.all(open.splice(0).map((db) => db.close()));
  try {
    await assert(
      asyncProperty(array(step, { maxLength: 12 }), async (steps) => {
        if (open.length === closedTogether) await closeAll();
        run += 1;
        const db = await openMemoryBank(`property-${run}`);
        open.push(db);
        let expected: string[] = [];
        const writes: Promise<unknown>[] = [];
        for (const { kind, id, minutes } of steps) {
          if (kind === "save") {
            writes.push(db.memoryBank.save(id, new Date(NOON.getTime() + minutes * 60_000)));
            if (!expected.includes(id)) expected = [id, ...expected];
          } else if (kind === "remove") {
            writes.push(db.memoryBank.remove([id]));
            expected = expected.filter((other) => other !== id);
          } else {
            await Promise.all(writes);
            const [last] = db.memoryBank.phrases() ?? [];
            if (last !== undefined) {
              writes.push(db.memoryBank.remove([last.id]), db.memoryBank.restore([last]));
            }
          }
        }
        await Promise.all(writes);
        expect(savedIds(db)).toEqual(expected);
      }),
      { seed, numRuns: 40 },
    );
  } finally {
    await closeAll();
  }
});

type Db = Awaited<ReturnType<typeof createDb>>;

function savedIds(db: Db): string[] {
  return (db.memoryBank.phrases() ?? []).map(({ id }) => id);
}

async function withMemoryBank(name: string, use: (db: Db) => Promise<void>): Promise<void> {
  const db = await openMemoryBank(name);
  try {
    await use(db);
  } finally {
    await db.close();
  }
}

async function openMemoryBank(name: string): Promise<Db> {
  const db = await createDb({ storage: getRxStorageMemory(), name: `memory-bank-${name}` });
  await db.memoryBank.preload();
  return db;
}
