import type { MemoryBank, StreetThaiDb } from "@streetthai/db";
import { unknownLearner } from "../src/db/learner-voice-store.ts";
import { DbCodeMissingError } from "../src/db/use-street-thai-db.ts";
import { createSavedStore, type SavedStore } from "../src/features/saved/saved-store.ts";
import { mapStorage } from "./map-storage.ts";

/** One tab of the app. It goes on only when the test says so. */
export interface Tab {
  readonly store: SavedStore;
  /** Lets it do its next step at the database. Answers whether there was one. */
  step(): Promise<boolean>;
  /** The tab is gone at the step it has reached. Another tab may take its turn. */
  crash(): void;
}

/** A device with a real Memory Bank, whose tabs close and crash between any two steps. */
export class SavedDevice {
  readonly local = new Map<string, string>();
  now = Date.parse("2026-12-26T12:00:00.000Z");
  /** Whether the browser refuses to keep notes. */
  isStorageFull = false;
  /** Whether the Memory Bank refuses every write. */
  isDiskFull = false;
  /** Whether a tab that asks for the database gets no code. Such a tab never gets it. */
  isCodeMissing = false;
  readonly #db: StreetThaiDb;
  readonly #turns: Turn[] = [];
  #running = 0;

  constructor(db: StreetThaiDb) {
    this.#db = db;
  }

  /** Whether the Memory Bank holds the phrase. */
  holds(id: string): boolean {
    return (this.#db.memoryBank.phrases() ?? []).some((phrase) => phrase.id === id);
  }

  open(): Tab {
    const gates: (() => void)[] = [];
    let isGone = false;
    const gate = () =>
      new Promise<void>((resolve) => {
        if (!isGone) gates.push(resolve);
      });
    const storage = mapStorage(this.local);
    const setItem = (key: string, value: string) => {
      if (this.isStorageFull) throw new DOMException("full", "QuotaExceededError");
      storage.setItem(key, value);
    };
    const memoryBank = this.#stepped(gate);
    const db = { ...this.#db, memoryBank };
    const openDb = async () => {
      await gate();
      if (this.isCodeMissing) throw new DbCodeMissingError("404");
      return { db, politeParticles: [] };
    };
    let opening: ReturnType<typeof openDb> | undefined;
    const store = createSavedStore({
      connection: {
        open: () => (opening ??= openDb()),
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
      clock: { now: () => new Date(this.now), sleep: () => Promise.resolve() },
      openStorage: () => ({ ...storage, setItem, length: this.local.size }),
      inTurn: async (work) => {
        const turn = { owner: gates, start: () => {} };
        await new Promise<void>((resolve) => {
          if (isGone) return;
          turn.start = resolve;
          this.#turns.push(turn);
          if (this.#turns[0] === turn) resolve();
        });
        try {
          await gate();
          await work();
        } finally {
          this.#end((other) => other === turn);
        }
      },
    });
    return {
      store,
      step: async () => {
        await this.#settle();
        const next = gates.shift();
        next?.();
        await this.#settle();
        return next !== undefined;
      },
      crash: () => {
        isGone = true;
        gates.length = 0;
        this.#end(({ owner }) => owner === gates);
      },
    };
  }

  /**
   * The real Memory Bank, with a stop before and after each write. A new tab hears of its first load, also
   * when another tab here has loaded it before.
   */
  #stepped(gate: () => Promise<void>): MemoryBank {
    const real = this.#db.memoryBank;
    const listeners = new Set<() => void>();
    const write = async (work: () => Promise<void>) => {
      await gate();
      if (this.isDiskFull) throw new Error("the disk is full");
      await this.#track(work());
      await gate();
    };
    return {
      ...real,
      subscribe: (listener) => {
        listeners.add(listener);
        const unsubscribe = real.subscribe(listener);
        return () => {
          listeners.delete(listener);
          unsubscribe();
        };
      },
      preload: async () => {
        await this.#track(real.preload());
        for (const listener of listeners) listener();
      },
      restore: (phrases) => write(() => real.restore(phrases)),
      remove: (ids) => write(() => real.remove(ids)),
    };
  }

  async #track(work: Promise<void>): Promise<void> {
    this.#running += 1;
    try {
      await work;
    } finally {
      this.#running -= 1;
    }
  }

  async #settle(): Promise<void> {
    do await new Promise((resolve) => setImmediate(resolve));
    while (this.#running > 0);
  }

  #end(isOver: (turn: Turn) => boolean): void {
    const [first] = this.#turns;
    this.#turns.splice(0, Infinity, ...this.#turns.filter((turn) => !isOver(turn)));
    if (this.#turns[0] !== first) this.#turns[0]?.start();
  }
}

interface Turn {
  readonly owner: readonly (() => void)[];
  start: () => void;
}

/** Lets the tab do everything that it still has to do. */
export async function finish(tab: Tab): Promise<void> {
  while (await tab.step());
}
