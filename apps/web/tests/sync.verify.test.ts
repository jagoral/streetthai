import { createDb, type StreetThaiDb } from "@streetthai/db";
import {
  array,
  assert,
  asyncProperty,
  constant,
  constantFrom,
  oneof,
  record,
  type Arbitrary,
} from "fast-check";
import { getRxStorageMemory } from "rxdb/plugins/storage-memory";
import { expect, test } from "vitest";
import {
  walkBesideOlderVersions,
  walkThreeDevicesWithWrongClocks,
  walkTwoAreas,
} from "./area-walks.ts";
import { walkTwoDevicesWithTabs } from "./exchange-walks.ts";
import { playInOneBrowser, walkOneHousehold } from "./people-walks.ts";
import { walkTwoSavedLists } from "./saved-walks.ts";
import { SavedDevice, finish, type Tab } from "./saved-device.ts";

/**
 * The promise of `specs/tla/SavedNotes.tla` on the real store and the real Memory Bank, with several phrases
 * and their places in the list: once a tap was shown, the next start of the app shows it.
 */
const seed = 131;
const numRuns = 400;

const refusals = 300;

interface WeightedEvent {
  readonly weight: number;
  readonly arbitrary: Arbitrary<Event>;
}

type Event =
  | { readonly kind: "tap"; readonly tab: number; readonly id: string }
  | { readonly kind: "step" | "crash" | "leave"; readonly tab: number }
  | { readonly kind: "storage" | "disk"; readonly isFull: boolean }
  | { readonly kind: "code"; readonly isMissing: boolean };

const tabs = constantFrom(0, 1);
const tap = {
  weight: 3,
  arbitrary: record({ kind: constant("tap"), tab: tabs, id: constantFrom("a", "b", "c") }),
};
const step = { weight: 6, arbitrary: record({ kind: constant("step"), tab: tabs }) };
const crash = { weight: 1, arbitrary: record({ kind: constant("crash"), tab: tabs }) };
const leave = { weight: 1, arbitrary: record({ kind: constant("leave"), tab: tabs }) };
const isFull = constantFrom(true, false);
const fullStorage = { weight: 1, arbitrary: record({ kind: constant("storage"), isFull }) };
const fullDisk = { weight: 1, arbitrary: record({ kind: constant("disk"), isFull }) };
const mostlyFullDisk = {
  weight: 3,
  arbitrary: record({ kind: constant("disk"), isFull: constantFrom(true, true, true, false) }),
};

const code = {
  weight: 1,
  arbitrary: record({ kind: constant("code"), isMissing: isFull }),
};

const withCrashes = events([tap, step, crash, leave, code]);
const withUntoldRefusals = events([tap, step, crash, leave, mostlyFullDisk, code], 30);
const withoutNotes = events([tap, step, fullStorage]).map(inOneTab);
const withRefusals = events([tap, step, crash, fullStorage, fullDisk, code]);

const areaSeeds = Array.from({ length: 10 }, (_, index) => 77 + index);

test.each(areaSeeds)("two devices with the real stores end alike, from seed %i", (areaSeed) => {
  expect(() => walkTwoAreas(500, areaSeed)).not.toThrow();
});

test.each(areaSeeds)(
  "no check of a line is lost beside an older version, from seed %i",
  (areaSeed) => {
    expect(() => walkBesideOlderVersions(300, areaSeed)).not.toThrow();
  },
);

test.each(areaSeeds)(
  "no check is lost on three devices with wrong clocks, from seed %i",
  (areaSeed) => {
    expect(() => walkThreeDevicesWithWrongClocks(300, areaSeed)).not.toThrow();
  },
);

test.each(areaSeeds)("two lists of saved phrases end alike, from seed %i", async (areaSeed) => {
  await expect(walkTwoSavedLists(50, areaSeed)).resolves.toBeUndefined();
});

test.each(areaSeeds)(
  "two devices with two tabs end alike, whatever becomes of their requests, from seed %i",
  async (areaSeed) => {
    await expect(walkTwoDevicesWithTabs(60, areaSeed)).resolves.toBeUndefined();
  },
);

test.each(areaSeeds)(
  "in one browser with two people, a guest and an old tab no account gets what somebody else learned, from seed %i",
  async (areaSeed) => {
    const seen = await walkOneHousehold(300, areaSeed);
    expect(seen.questions, "the walks reach the questions").toBeGreaterThan(50);
    expect(seen.bothServed, "and both accounts").toBeGreaterThan(20);
  },
  30_000,
);

test("somebody who learned after the session of another person had ended is asked about it at their own sign-in", async () => {
  const { questions } = await playInOneBrowser([
    { what: "sign in", actor: "ann" },
    { what: "learn", actor: "ann" },
    { what: "the session ends", actor: "ann" },
    { what: "learn", actor: "bo" },
    { what: "sign in", actor: "bo" },
    { what: "answer", actor: "bo" },
    { what: "answer", actor: "bo" },
  ]);
  expect(questions).toBe(1);
});

test("nobody is asked about the last phrase of the owner when the Pass was the first to hear that the session has ended", async () => {
  const { questions } = await playInOneBrowser([
    { what: "sign in", actor: "ann" },
    { what: "learn", actor: "ann" },
    { what: "the Pass hears that the session has ended", actor: "ann" },
    { what: "sign in", actor: "bo" },
    { what: "answer", actor: "bo" },
  ]);
  expect(questions).toBe(0);
});

test("nobody but the owner is asked about an area in which their last phrase could not be noted", async () => {
  const { questions } = await playInOneBrowser([
    { what: "sign in", actor: "ann" },
    { what: "learn", actor: "ann" },
    { what: "start", actor: "ann" },
    { what: "learn", actor: "ann" },
    { what: "the session ends and nothing can be noted", actor: "ann" },
    { what: "sign in", actor: "bo" },
    { what: "answer", actor: "bo" },
    { what: "sign out", actor: "bo" },
    { what: "sign in", actor: "ann" },
    { what: "answer", actor: "ann" },
  ]);
  expect(questions).toBe(1);
});

test("a guest whose phrases somebody left unanswered is still asked about them", async () => {
  const { questions } = await playInOneBrowser([
    { what: "learn", actor: "bo" },
    { what: "sign in", actor: "ann" },
    { what: "sign out", actor: "ann" },
    { what: "sign in", actor: "bo" },
    { what: "answer", actor: "bo" },
  ]);
  expect(questions).toBe(1);
});

test("an answer of the account that comes after a sign-out in an old tab does not note what the next person learns", async () => {
  const { questions } = await playInOneBrowser([
    { what: "sign in", actor: "ann", isHurried: true },
    { what: "sign out in the old tab", actor: "ann", isHurried: true },
    { what: "learn", actor: "bo" },
    { what: "sign in", actor: "ann" },
    { what: "learn", actor: "ann" },
    { what: "sign out", actor: "ann" },
  ]);
  expect(questions).toBe(0);
});

test("whatever was shown is there after any close, crash or page that is left, in its place, with two tabs", async () => {
  let crashes = 0;
  await assert(
    asyncProperty(withCrashes, async (all) => {
      crashes += all.filter(({ kind }) => kind === "crash").length;
      await withDevice(async (db, device) => {
        const { open, shown } = await play(device, all);
        for (const { tab } of open) tab.crash();
        device.isCodeMissing = false;

        const { tab } = new Learner(device);
        await finish(tab);

        expect(tab.store.read().phrases).toEqual(shown.phrases);
        expect(db.memoryBank.phrases()).toEqual(shown.phrases);
        expect([...device.local]).toEqual([]);
      });
    }),
    { seed, numRuns, examples: [[lateWriteOfAnotherTab]] },
  );
  expect(crashes).toBeGreaterThan(numRuns / 2);
}, 60_000);

test("whatever was shown is there after a refusal that nobody was told of", async () => {
  let refused = 0;
  await assert(
    asyncProperty(withUntoldRefusals, async (all) => {
      await withDevice(async (db, device) => {
        const { open, shown } = await play(device, all, { isTold: false });
        refused += device.refusals;
        for (const { tab } of open) tab.crash();
        device.isCodeMissing = false;
        device.isDiskFull = false;

        const { tab } = new Learner(device);
        await finish(tab);

        expect(tab.store.read().phrases).toEqual(shown.phrases);
        expect(db.memoryBank.phrases()).toEqual(shown.phrases);
        expect([...device.local]).toEqual([]);
      });
    }),
    { seed, numRuns: refusals },
  );
  expect(refused).toBeGreaterThan(refusals / 2);
}, 60_000);

test("a browser that refuses notes at any time changes nothing for somebody who stays", async () => {
  await assert(
    asyncProperty(withoutNotes, async (all) => {
      await withDevice(async (db, device) => {
        const { open, shown } = await play(device, all);
        for (const { tab } of open) await finish(tab);

        expect(db.memoryBank.phrases()).toEqual(shown.phrases);
        expect([...device.local]).toEqual([]);
      });
    }),
    { seed, numRuns: refusals },
  );
}, 60_000);

test("a tap says that it is done only when the database holds it, whatever the device refuses", async () => {
  let answers = 0;
  await assert(
    asyncProperty(withRefusals, async (all) => {
      await withDevice(async (db, device) => {
        const { open } = await play(device, all);
        device.isDiskFull = false;
        device.isCodeMissing = false;
        while ((await open[0].tab.step()) || (await open[1].tab.step()));

        for (const { tab, answered, untrue } of open) {
          answers += answered;
          expect(untrue).toEqual([]);
          tab.crash();
        }
        const { tab } = new Learner(device);
        await finish(tab);
        expect(tab.store.read().phrases).toEqual(db.memoryBank.phrases());
        expect([...device.local]).toEqual([]);
      });
    }),
    { seed, numRuns: refusals },
  );
  expect(answers).toBeGreaterThan(refusals);
}, 60_000);

function events(kinds: readonly WeightedEvent[], minLength = 4): Arbitrary<Event[]> {
  return array(oneof(...kinds), { minLength, maxLength: 40 });
}

function inOneTab(all: Event[]): Event[] {
  return all.map((next) => ("tab" in next ? { ...next, tab: 0 } : next));
}

let runs = 0;

async function withDevice(
  check: (db: StreetThaiDb, device: SavedDevice) => Promise<void>,
): Promise<void> {
  runs += 1;
  const db = await createDb({ storage: getRxStorageMemory(), name: `sync-${String(runs)}` });
  try {
    await check(db, new SavedDevice(db));
  } finally {
    await db.close();
  }
}

/** Plays the events on a device with two tabs. */
async function play(device: SavedDevice, all: readonly Event[], { isTold } = { isTold: true }) {
  const start = () => new Learner(device, isTold);
  const open: [Learner, Learner] = [start(), start()];
  const shown = new Shown();
  for (const next of all) {
    if (next.kind === "code") {
      device.isCodeMissing = next.isMissing;
    } else if ("isFull" in next) {
      device[next.kind === "disk" ? "isDiskFull" : "isStorageFull"] = next.isFull;
    } else {
      const at = next.tab === 0 ? 0 : 1;
      if (next.kind === "tap") {
        device.now += 1000;
        open[at].tap(next.id, new Date(device.now).toISOString(), shown);
      } else if (next.kind === "step") {
        await open[at].tab.step();
      } else {
        open[at].tab[next.kind]();
        open[at] = start();
      }
    }
  }
  return { open, shown };
}

/** One tab is about to save a phrase while the other, which opened meanwhile, removes it. */
const lateWriteOfAnotherTab: Event[] = [
  { kind: "tap", tab: 0, id: "a" },
  { kind: "crash", tab: 1 },
  { kind: "step", tab: 0 },
  { kind: "step", tab: 0 },
  { kind: "tap", tab: 1, id: "a" },
  ...Array.from({ length: 12 }, (): Event => ({ kind: "step", tab: 1 })),
  { kind: "step", tab: 0 },
];

/** Presses Save in one tab, which saves, removes or undoes, as `use-saved.tsx` does. */
class Learner {
  readonly tab: Tab;
  /** How many taps the app has called done. */
  answered = 0;
  /** The taps that the app called done although the database holds something else. */
  readonly untrue: string[] = [];
  readonly #device: SavedDevice;
  readonly #isTold: boolean;
  readonly #removed = new Map<string, Phrase>();

  constructor(device: SavedDevice, isTold = true) {
    this.#device = device;
    this.#isTold = isTold;
    this.tab = device.open();
    void this.tab.store.load();
  }

  tap(id: string, savedAt: string, shown: Shown): void {
    const { store } = this.tab;
    const tell = this.#isTold ? this.tab.tell : undefined;
    const row = store.read().phrases.find((phrase) => phrase.id === id);
    const removed = this.#removed.get(id);
    if (row !== undefined) {
      this.#removed.set(id, row);
      shown.remove(id);
      this.#follow(store.remove([row], tell), id, false);
    } else if (removed === undefined) {
      shown.put({ id, savedAt });
      this.#follow(store.save(id, tell), id, true);
    } else {
      this.#removed.delete(id);
      shown.put(removed);
      this.#follow(store.restore([removed], tell), id, true);
    }
  }

  #follow(done: Promise<boolean>, id: string, isWanted: boolean): void {
    done.then(
      (isDone) => {
        if (!isDone) return;
        this.answered += 1;
        if (this.#device.holds(id) !== isWanted) this.untrue.push(id);
      },
      () => {},
    );
  }
}

/** What all taps so far add up to when each one is done at once. */
class Shown {
  phrases: readonly Phrase[] = [];

  put(phrase: Phrase): void {
    if (this.phrases.some(({ id }) => id === phrase.id)) return;
    this.phrases = [...this.phrases, phrase].toSorted((one, other) =>
      other.savedAt.localeCompare(one.savedAt),
    );
  }

  remove(id: string): void {
    this.phrases = this.phrases.filter((phrase) => phrase.id !== id);
  }
}

interface Phrase {
  readonly id: string;
  readonly savedAt: string;
}
