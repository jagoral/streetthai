import { createDb } from "@streetthai/db";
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
import { SavedDevice, finish, type Tab } from "./saved-device.ts";

/**
 * The promise of `specs/tla/SavedNotes.tla` on the real store and the real Memory Bank, with several phrases
 * and their places in the list: once a tap was shown, the next start of the app shows it.
 */
const seed = 131;
const numRuns = 400;

type Event =
  | { readonly kind: "tap"; readonly tab: number; readonly id: string }
  | { readonly kind: "step" | "crash"; readonly tab: number };

const tabs = constantFrom(0, 1);
const event = oneof<{ weight: number; arbitrary: Arbitrary<Event> }[]>(
  {
    weight: 3,
    arbitrary: record({ kind: constant("tap"), tab: tabs, id: constantFrom("a", "b", "c") }),
  },
  { weight: 6, arbitrary: record({ kind: constant("step"), tab: tabs }) },
  { weight: 1, arbitrary: record({ kind: constant("crash"), tab: tabs }) },
);

test("whatever was shown is there after any close or crash, in its place, with two tabs", async () => {
  let runs = 0;
  let crashes = 0;
  await assert(
    asyncProperty(array(event, { minLength: 4, maxLength: 40 }), async (events) => {
      runs += 1;
      const db = await createDb({ storage: getRxStorageMemory(), name: `sync-${String(runs)}` });
      try {
        const device = new SavedDevice(db);
        const open = [new Learner(device), new Learner(device)];
        const shown = new Shown();
        for (const next of events) {
          const learner = open[next.tab] ?? new Learner(device);
          if (next.kind === "tap") {
            device.now += 1000;
            learner.tap(next.id, new Date(device.now).toISOString(), shown);
          } else if (next.kind === "step") {
            await learner.tab.step();
          } else {
            crashes += 1;
            learner.tab.crash();
            open[next.tab] = new Learner(device);
          }
        }
        for (const { tab } of open) tab.crash();

        const { tab } = new Learner(device);
        await finish(tab);

        expect(tab.store.read().phrases).toEqual(shown.phrases);
        expect(db.memoryBank.phrases()).toEqual(shown.phrases);
        expect([...device.local]).toEqual([]);
      } finally {
        await db.close();
      }
    }),
    { seed, numRuns, examples: [[lateWriteOfAnotherTab]] },
  );
  expect(crashes).toBeGreaterThan(numRuns / 2);
}, 60_000);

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
  readonly #removed = new Map<string, Phrase>();

  constructor(device: SavedDevice) {
    this.tab = device.open();
    void this.tab.store.load();
  }

  tap(id: string, savedAt: string, shown: Shown): void {
    const { store } = this.tab;
    const row = store.read().phrases.find((phrase) => phrase.id === id);
    const removed = this.#removed.get(id);
    if (row !== undefined) {
      this.#removed.set(id, row);
      shown.remove(id);
      void store.remove([row]);
    } else if (removed === undefined) {
      shown.put({ id, savedAt });
      void store.save(id);
    } else {
      this.#removed.delete(id);
      shown.put(removed);
      void store.restore([removed]);
    }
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
