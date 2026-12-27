import { createDb, type StreetThaiDb } from "@streetthai/db";
import { isConfirmed, parseDeviceRecord, type DeviceAnswer } from "@streetthai/progress";
import { array, assert, asyncProperty, constantFrom, record } from "fast-check";
import { getRxStorageMemory } from "rxdb/plugins/storage-memory";
import { expect } from "vitest";
import { unknownLearner } from "../src/db/learner-voice-store.ts";
import { createSavedStore } from "../src/features/saved/saved-store.ts";
import { createPlaceStore } from "../src/features/topics/places.ts";
import type { InTurn } from "../src/lib/in-turn.ts";
import { createAreaRecord, recordKey } from "../src/sync/area-record.ts";
import { mapStorage } from "./map-storage.ts";
import { ProgressServer } from "./progress-server.ts";

export const today = "2026-12-27";
export const clock = {
  now: () => new Date("2026-12-27T09:00:00.000Z"),
  sleep: () => Promise.resolve(),
};
let runs = 0;

/** One area with the real saved phrases and places of the app, and its real record. */
export class Device {
  readonly local = new Map<string, string>();
  /** Runs once, when the next change of the Memory Bank is asked for, in place of it. */
  insteadOfChange: (() => Promise<void>) | undefined;
  saved: ReturnType<Device["start"]>;
  readonly places = createPlaceStore(() => mapStorage(this.local));
  readonly #db: StreetThaiDb;
  readonly #name: string;
  #ids = 0;
  #last: Promise<void> = Promise.resolve();

  constructor(db: StreetThaiDb, name: string) {
    this.#db = db;
    this.#name = name;
    this.saved = this.start();
  }

  /** The saved phrases as a start of the app opens them. */
  start() {
    return createSavedStore({
      connection: {
        open: async () => ({ db: this.#db, politeParticles: [] }),
        current: () => undefined,
        learner: {
          read: () => unknownLearner,
          subscribe: () => () => {},
          choose: () => {},
          chooseFirst: () => {},
          start: () => {},
          refresh: () => {},
        },
      },
      clock,
      openStorage: () => mapStorage(this.local),
      inTurn: this.#inTurn,
    });
  }

  get area() {
    const { memoryBank } = this.#db;
    return createAreaRecord({
      openStorage: () => mapStorage(this.local),
      openMemoryBank: async () => ({
        ...memoryBank,
        change: (changes) => {
          const instead = this.insteadOfChange;
          this.insteadOfChange = undefined;
          return instead?.() ?? memoryBank.change(changes);
        },
      }),
      inTurn: this.#inTurn,
      today: () => today,
      newId: () => `${this.#name}-${(this.#ids += 1)}`,
    });
  }

  get isConfirmed() {
    const kept = parseDeviceRecord(this.local.get(recordKey) ?? null);
    return kept !== undefined && isConfirmed(kept);
  }

  async exchange(server: ProgressServer, meanwhile = async () => {}) {
    const request = await this.area.note();
    const answer: DeviceAnswer = server.answer(request, today);
    await meanwhile();
    await this.area.receive(request, answer);
  }

  async act(what: "save" | "remove" | "undo", id: string) {
    const phrase = this.stored().find((one) => one.id === id);
    if (what === "save") await this.saved.save(id);
    else if (phrase !== undefined) {
      await this.saved.remove([phrase]);
      if (what === "undo") await this.saved.restore([phrase]);
    }
  }

  stored() {
    return this.#db.memoryBank.phrases() ?? [];
  }

  ids() {
    return this.stored().map(({ id }) => id);
  }

  readonly #inTurn: InTurn = (work) => {
    const next = this.#last.then(work, work);
    this.#last = next.catch(() => undefined);
    return next;
  };
}

export async function withDevices(
  use: (phone: Device, laptop: Device, server: ProgressServer) => Promise<void>,
): Promise<void> {
  runs += 1;
  const open = (name: string) =>
    createDb({ storage: getRxStorageMemory(), name: `area-record-${runs}-${name}` });
  const dbs = await Promise.all([open("phone"), open("laptop")]);
  try {
    await Promise.all(dbs.map(({ memoryBank }) => memoryBank.preload()));
    const [phone, laptop] = dbs;
    await use(new Device(phone, "phone"), new Device(laptop, "laptop"), new ProgressServer());
  } finally {
    await Promise.all(dbs.map((db) => db.close()));
  }
}

/** Whatever happens on two devices, both end with the same saved phrases, and no save is lost. */
export async function walkTwoSavedLists(numRuns: number, seed = 81): Promise<void> {
  const ids = constantFrom("how-much", "pay-cash");
  const step = record({
    who: constantFrom(0 as const, 1 as const),
    what: constantFrom("save", "remove", "undo", "exchange", "lost answer", "stopped", "restart"),
    id: ids,
  });
  await assert(
    asyncProperty(array(step, { maxLength: 16, size: "max" }), async (steps) => {
      await withDevices(async (phone, laptop, server) => {
        const removed = new Set<string>();
        const savedEver = new Set<string>();
        for (const { who, what, id } of steps) {
          const device = [phone, laptop][who] ?? phone;
          if (what === "exchange") await device.exchange(server);
          else if (what === "lost answer") server.answer(await device.area.note(), today);
          else if (what === "restart") device.saved = device.start();
          else if (what === "stopped") {
            device.insteadOfChange = () => Promise.reject(new Error("the app is gone"));
            await device.exchange(server).catch(() => undefined);
            device.insteadOfChange = undefined;
          } else {
            if (what === "save") savedEver.add(id);
            if (what === "remove") removed.add(id);
            await device.act(what, id);
          }
        }
        for (const device of [phone, laptop, phone, laptop]) await device.exchange(server);

        expect(phone.ids().toSorted()).toEqual(laptop.ids().toSorted());
        const kept = [...savedEver].filter((id) => !removed.has(id));
        expect(phone.ids()).toEqual(expect.arrayContaining(kept));
        expect(phone.ids().every((id) => savedEver.has(id))).toBe(true);
        expect([phone.isConfirmed, laptop.isConfirmed]).toEqual([true, true]);
        const { version } = server.account;
        const before = [phone, laptop].map(({ local }) => [...local]);
        for (const device of [phone, laptop]) await device.exchange(server);
        expect(server.account.version).toBe(version);
        expect([phone, laptop].map(({ local }) => [...local])).toEqual(before);
      });
    }),
    { seed, numRuns },
  );
}
