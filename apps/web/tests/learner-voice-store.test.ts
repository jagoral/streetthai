import type { PoliteParticle } from "@streetthai/db";
import { expect, test } from "vitest";
import {
  createLearnerVoiceStore,
  politeWordKey,
  startedKey,
  type LearnerVoiceStore,
  type PoliteWordDb,
} from "../src/db/learner-voice-store.ts";

test("somebody new is unknown until the device has answered, and then has no word", async () => {
  const device = new Device();
  const store = device.openTab();
  expect(store.read()).toEqual({ voice: undefined, hasStarted: false, isKnown: false });
  await device.settle();
  expect(store.read()).toEqual({ voice: undefined, hasStarted: false, isKnown: true });
  expect(device.marks.size).toBe(0);
});

test("a first choice is saved and marked, and only Start starts the app", async () => {
  const device = new Device();
  const store = device.openTab();
  await device.settle();
  store.chooseFirst("female");
  expect(store.read()).toEqual({ voice: "female", hasStarted: false, isKnown: true });
  expect(device.marks.get(politeWordKey)).toBe("ka*");
  await device.settle();
  expect(device.saved).toBe("ka");
  expect(device.marks.get(politeWordKey)).toBe("ka");
  expect(device.marks.has(startedKey)).toBe(false);
  store.start();
  expect(store.read().hasStarted).toBe(true);
  expect(device.marks.get(startedKey)).toBe("1");
});

test("a choice on any other screen starts the app", async () => {
  const device = new Device();
  const store = device.openTab();
  await device.settle();
  store.choose("male");
  expect(store.read()).toEqual({ voice: "male", hasStarted: true, isKnown: true });
});

test("a word saved before there were marks goes straight to Home, and is marked", async () => {
  const device = new Device({ saved: "ka" });
  const store = device.openTab();
  await device.settle();
  expect(store.read()).toEqual({ voice: "female", hasStarted: true, isKnown: true });
  expect(Object.fromEntries(device.marks)).toEqual({ [politeWordKey]: "ka", [startedKey]: "1" });
});

test("a tap before the device has answered waits, and a saved word wins over it", async () => {
  const device = new Device({ saved: "ka" });
  const store = device.openTab();
  store.chooseFirst("male");
  expect(store.read().voice).toBeUndefined();
  await device.settle();
  expect(store.read()).toEqual({ voice: "female", hasStarted: true, isKnown: true });
  expect(device.saved).toBe("ka");
});

test("the last of the waiting taps acts once nothing was saved", async () => {
  const device = new Device();
  const store = device.openTab();
  store.chooseFirst("male");
  store.chooseFirst("female");
  await device.settle();
  expect(store.read()).toEqual({ voice: "female", hasStarted: false, isKnown: true });
  expect(device.saved).toBe("ka");
});

test("a waiting tap acts when the wait ends, and a word read later does not replace it", async () => {
  const device = new Device({ saved: "ka", isOpen: false });
  const store = device.openTab();
  store.chooseFirst("male");
  await device.endWait();
  expect(store.read()).toEqual({ voice: "male", hasStarted: false, isKnown: true });
  device.open();
  await device.settle();
  expect(store.read()).toEqual({ voice: "male", hasStarted: false, isKnown: true });
  expect(device.saved).toBe("krap");
});

test("a word found after the wait still opens Home when nobody has tapped", async () => {
  const device = new Device({ saved: "ka", isOpen: false });
  const store = device.openTab();
  await device.endWait();
  expect(store.read()).toEqual({ voice: undefined, hasStarted: false, isKnown: true });
  device.open();
  await device.settle();
  expect(store.read()).toEqual({ voice: "female", hasStarted: true, isKnown: true });
});

test("a database that fails lets a waiting tap act, and the word waits for the next start", async () => {
  const device = new Device({ isBroken: true });
  const store = device.openTab();
  store.chooseFirst("female");
  await device.settle();
  expect(store.read().voice).toBe("female");
  expect(device.marks.get(politeWordKey)).toBe("ka*");
  device.isBroken = false;
  const next = device.openTab();
  expect(next.read().voice).toBe("female");
  await device.settle();
  expect(device.saved).toBe("ka");
  expect(device.marks.get(politeWordKey)).toBe("ka");
});

test("a word that was not saved wins over an older one in the database", async () => {
  const device = new Device({
    saved: "krap",
    marks: { [politeWordKey]: "ka*", [startedKey]: "1" },
  });
  const store = device.openTab();
  await device.settle();
  expect(store.read().voice).toBe("female");
  expect(device.saved).toBe("ka");
});

test("the saved word wins over a mark that says something else", async () => {
  const device = new Device({ saved: "ka", marks: { [politeWordKey]: "krap", [startedKey]: "1" } });
  const store = device.openTab();
  expect(store.read().voice).toBe("male");
  await device.settle();
  expect(store.read().voice).toBe("female");
  expect(device.marks.get(politeWordKey)).toBe("ka");
});

test("a reload before Start stays before Start, although the word is saved", async () => {
  const device = new Device({ saved: "ka", marks: { [politeWordKey]: "ka" } });
  const store = device.openTab();
  await device.settle();
  expect(store.read()).toEqual({ voice: "female", hasStarted: false, isKnown: true });
});

test("quick changes never go back to an older word while they are saved", async () => {
  const device = new Device({ holdsWrites: true });
  const store = device.openTab();
  await device.settle();
  const seen: unknown[] = [];
  store.subscribe(() => seen.push(store.read().voice));
  store.chooseFirst("female");
  store.chooseFirst("male");
  store.chooseFirst("female");
  await device.writeNext();
  expect(device.saved).toBe("ka");
  expect(device.marks.get(politeWordKey)).toBe("ka*");
  await device.writeNext();
  expect(device.saved).toBe("krap");
  await device.writeNext();
  expect(seen).toEqual(["female", "male", "female"]);
  expect(device.saved).toBe("ka");
  expect(device.marks.get(politeWordKey)).toBe("ka");
});

test("a change in another tab changes the word here, and does not start the app", async () => {
  const device = new Device();
  const [here, there] = [device.openTab(), device.openTab()];
  await device.settle();
  there.chooseFirst("female");
  await device.settle();
  expect(here.read()).toEqual({ voice: "female", hasStarted: false, isKnown: true });
});

test("a save that ends does not unmark a word that another tab has not saved yet", async () => {
  const device = new Device({ holdsWrites: true });
  const [here, there] = [device.openTab(), device.openTab()];
  await device.settle();
  here.chooseFirst("female");
  there.chooseFirst("male");
  await device.writeNext();
  expect(device.marks.get(politeWordKey)).toBe("krap*");
  await device.writeNext();
  expect(device.marks.get(politeWordKey)).toBe("krap");
  expect(here.read().voice).toBe("male");
  expect(there.read().voice).toBe("male");
});

test("a page that comes back reads the marks again", async () => {
  const device = new Device();
  const [here, there] = [device.openTab(), device.openTab()];
  await device.settle();
  there.chooseFirst("female");
  there.start();
  here.refresh();
  expect(here.read()).toEqual({ voice: "female", hasStarted: true, isKnown: true });
});

test("with blocked storage a choice and Start last until the app closes", async () => {
  const device = new Device({ isBlocked: true });
  const store = device.openTab();
  await device.settle();
  store.chooseFirst("female");
  store.start();
  store.refresh();
  expect(store.read()).toEqual({ voice: "female", hasStarted: true, isKnown: true });
});

interface DeviceState {
  saved?: PoliteParticle;
  marks?: Readonly<Record<string, string>>;
  /** Whether the database opens at once. */
  isOpen?: boolean;
  isBroken?: boolean;
  /** Whether the browser blocks the storage of the marks. */
  isBlocked?: boolean;
  /** Whether a write waits for `writeNext`. */
  holdsWrites?: boolean;
}

/** One browser with one database, one storage and any number of tabs. */
class Device {
  readonly marks: Map<string, string>;
  saved: PoliteParticle | undefined;
  isBroken: boolean;
  readonly #isBlocked: boolean;
  readonly #holdsWrites: boolean;
  readonly #opening = Promise.withResolvers<void>();
  readonly #wait = Promise.withResolvers<void>();
  readonly #watchers = new Set<() => void>();
  readonly #writes: (() => void)[] = [];

  constructor({ saved, marks, isOpen, isBroken, isBlocked, holdsWrites }: DeviceState = {}) {
    this.saved = saved;
    this.marks = new Map(Object.entries(marks ?? {}));
    this.isBroken = isBroken === true;
    this.#isBlocked = isBlocked === true;
    this.#holdsWrites = holdsWrites === true;
    if (isOpen !== false) this.open();
  }

  openTab(): LearnerVoiceStore {
    const store = createLearnerVoiceStore({
      open: async () => {
        await this.#opening.promise;
        if (this.isBroken) throw new Error("the database did not open");
        return { db: this.#db };
      },
      openStorage: () => {
        if (this.#isBlocked) throw new Error("the storage is blocked");
        return {
          getItem: (key) => this.marks.get(key) ?? null,
          setItem: (key, value) => void this.marks.set(key, value),
        };
      },
      sleep: () => this.#wait.promise,
    });
    store.subscribe(() => {});
    return store;
  }

  open(): void {
    this.#opening.resolve();
  }

  async endWait(): Promise<void> {
    this.#wait.resolve();
    await this.settle();
  }

  async writeNext(): Promise<void> {
    await this.settle();
    this.#writes.shift()?.();
    await this.settle();
  }

  /** Lets everything that can happen now happen. */
  async settle(): Promise<void> {
    for (let turn = 0; turn < 20; turn += 1) await Promise.resolve();
  }

  get #db(): PoliteWordDb {
    return {
      politeParticle: () => this.saved,
      savePoliteParticle: async (particle: PoliteParticle) => {
        if (this.#holdsWrites) {
          await new Promise<void>((resolve) => this.#writes.push(resolve));
        }
        this.saved = particle;
        for (const watcher of this.#watchers) watcher();
      },
      learnerSettings: {
        subscribeChanges: (watcher) => void this.#watchers.add(watcher),
      },
    };
  }
}
