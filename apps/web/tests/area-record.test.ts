import { expect, test } from "vitest";
import { createAreaRecord, recordKey } from "../src/sync/area-record.ts";
import { createMetDaysStore } from "../src/features/old-lines/met-days.ts";
import { mapStorage } from "./map-storage.ts";
import { clock, today, walkTwoSavedLists, withDevices } from "./saved-walks.ts";

test("a phrase saved on the phone stands on the laptop, and a removal there reaches the phone", async () => {
  await withDevices(async (phone, laptop, server) => {
    await phone.act("save", "how-much");
    await phone.act("save", "pay-cash");
    await laptop.act("save", "hello");
    for (const device of [phone, laptop, phone]) await device.exchange(server);
    expect(phone.stored()).toEqual(laptop.stored());
    expect(phone.ids().toSorted()).toEqual(["hello", "how-much", "pay-cash"]);

    await laptop.act("remove", "how-much");
    for (const device of [laptop, phone]) await device.exchange(server);
    expect(phone.ids().toSorted()).toEqual(["hello", "pay-cash"]);

    await phone.act("undo", "hello");
    for (const device of [phone, laptop]) await device.exchange(server);
    expect(laptop.ids().toSorted()).toEqual(["hello", "pay-cash"]);
    expect([phone.isConfirmed, laptop.isConfirmed]).toEqual([true, true]);
  });
});

test("a phrase that arrives appears on the open screen", async () => {
  await withDevices(async (phone, laptop, server) => {
    await laptop.saved.load();
    let shown = laptop.saved.read().phrases;
    laptop.saved.subscribe(() => (shown = laptop.saved.read().phrases));
    await phone.act("save", "how-much");
    for (const device of [phone, laptop]) await device.exchange(server);
    expect(shown.map(({ id }) => id)).toEqual(["how-much"]);
  });
});

test("whatever happens on two devices, both end with the same phrases, and no save is lost", async () => {
  await expect(walkTwoSavedLists(12)).resolves.toBeUndefined();
});

test("a tap that waited is carried out before the area is noted", async () => {
  await withDevices(async (phone, laptop, server) => {
    await phone.act("save", "how-much");
    for (const device of [phone, laptop]) await device.exchange(server);
    const wish = { savedAt: null, tappedAt: "2026-12-27T08:00:00.000Z", isAfterRemoval: false };
    laptop.local.set("streetthai.saved-note.v1:how-much", JSON.stringify(wish));
    for (const device of [laptop, phone]) await device.exchange(server);
    expect([laptop.ids(), phone.ids()]).toEqual([[], []]);
    expect([...laptop.local.keys()]).toEqual([recordKey]);
  });
});

test("what is tapped while a request is on its way is neither lost nor taken for sent", async () => {
  await withDevices(async (phone, laptop, server) => {
    await phone.act("save", "how-much");
    await phone.exchange(server, async () => {
      await phone.act("remove", "how-much");
      await phone.act("save", "pay-cash");
      phone.places.open({ id: "hello" });
    });
    expect(phone.ids()).toEqual(["pay-cash"]);
    expect(phone.isConfirmed).toBe(false);
    for (const device of [phone, laptop]) await device.exchange(server);
    expect(laptop.ids()).toEqual(["pay-cash"]);
    expect(laptop.places.read().opened).toEqual(["hello"]);
  });
});

test("an app that stops before the Memory Bank is written shows the phrase after the next exchange", async () => {
  await withDevices(async (phone, laptop, server) => {
    await phone.act("save", "how-much");
    await phone.exchange(server);
    laptop.insteadOfChange = () => Promise.reject(new Error("the disk is full"));
    await expect(laptop.exchange(server)).rejects.toThrow("the disk is full");
    expect(laptop.ids()).toEqual([]);
    await laptop.exchange(server);
    expect(laptop.ids()).toEqual(["how-much"]);
  });
});

test("an app that stops before a removal reaches the Memory Bank carries it out later", async () => {
  await withDevices(async (phone, laptop, server) => {
    await phone.act("save", "how-much");
    for (const device of [phone, laptop]) await device.exchange(server);
    await phone.act("remove", "how-much");
    await phone.exchange(server);
    laptop.insteadOfChange = () => Promise.reject(new Error("the app is gone"));
    await expect(laptop.exchange(server)).rejects.toThrow("the app is gone");
    for (const device of [laptop, phone]) await device.exchange(server);
    expect([laptop.ids(), phone.ids()]).toEqual([[], []]);
  });
});

test("a saved phrase that names a country travels, and the same country said to Bee does not", async () => {
  await withDevices(async (phone, laptop, server) => {
    const metDays = createMetDaysStore(() => mapStorage(phone.local), clock);
    metDays.meet("from-canada");
    metDays.miss("from-canada", true);
    await phone.exchange(server);
    expect(server.asked.join()).not.toContain("from-canada");

    await phone.act("save", "from-canada");
    for (const device of [phone, laptop]) await device.exchange(server);

    expect(laptop.ids()).toEqual(["from-canada"]);
    const names = [...server.account.entries].filter(([, entry]) =>
      JSON.stringify(entry).includes("from-canada"),
    );
    expect(names.map(([, { kind }]) => kind)).toEqual(["save"]);
  });
});

test("without turns nothing is read, written or sent", async () => {
  await withDevices(async (phone) => {
    await phone.act("save", "how-much");
    const memoryBank = { documents: never, change: never, remove: never, restore: never };
    const area = createAreaRecord({
      openStorage: () => mapStorage(phone.local),
      openMemoryBank: async () => memoryBank,
      inTurn: () => Promise.reject(new Error("no locks")),
      today: () => today,
      newId: () => "never",
    });
    await expect(area.note()).rejects.toThrow("no locks");
    expect(phone.local.size).toBe(0);
  });
});

function never(): Promise<never> {
  return Promise.reject(new Error("the Memory Bank was asked"));
}

test("whoever waits for the note hears of it before anything else can happen, so a session ends without a gap", async () => {
  const order: string[] = [];
  const storage = mapStorage();
  const record = createAreaRecord({
    openStorage: () => ({
      ...storage,
      setItem(key, value) {
        storage.setItem(key, value);
        if (key !== recordKey) return;
        order.push("noted");
        queueMicrotask(() => order.push("a tap"));
      },
    }),
    openMemoryBank: async () => ({
      documents: async () => [],
      change: async () => {},
      remove: async () => {},
      restore: async () => {},
    }),
    inTurn: (work) => work(),
    today: () => today,
    newId: () => "id",
  });
  await record.note(undefined, () => order.push("the session ends"));
  expect(order).toEqual(["noted", "the session ends", "a tap"]);
});
