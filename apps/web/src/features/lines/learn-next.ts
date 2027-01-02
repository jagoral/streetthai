import type { SettingStorage } from "../../lib/device-switch.ts";
import { nobodyWaits, parseLearnNext, type KeptNext } from "./learn-next.parse.ts";

/** The lines that wait to be learned. */
export interface LinesNext {
  /** All of them, the next one first. A visit takes them as its `learnNow`, which passes over what is known already. */
  readonly ids: readonly string[];
  /** Those of them that were taken one by one, which come before all others. */
  readonly taken: readonly string[];
}

/** The list behind "Learn it next". It stays on the device, and each person has one of their own. */
export interface LearnNextStore {
  /** The same object until something has changed. */
  read(): LinesNext;
  /** "Learn it next": the line waits before those of every Topic, and behind the ones that were taken before it. */
  take(id: string): void;
  /** Gives the line back the place that it had before it was taken, if it had one. */
  undo(id: string): void;
  /** "Learn these lines next": the lines wait in this order behind all others. One that waits already keeps its place. */
  takeAll(ids: readonly string[]): void;
  /** Takes out the lines of a Topic. One that was also taken by itself still waits. */
  undoAll(ids: readonly string[]): void;
  /** Looks again, as after another tab has written. */
  refresh(): void;
  subscribe(listener: () => void): () => void;
}

export const learnNextKey = "streetthai.learn-next.v1";

/** When the browser refuses to write, the list lasts until the app closes. */
export function createLearnNext(openStorage: () => SettingStorage): LearnNextStore {
  const listeners = new Set<() => void>();
  let kept = keptIn(openStorage) ?? nobodyWaits;
  let lines = linesOf(kept);
  let isWritten = true;
  const now = () => (isWritten ? keptIn(openStorage) : undefined) ?? kept;

  function show(next: KeptNext) {
    if (isSame(kept, next)) return;
    kept = next;
    lines = linesOf(next);
    for (const listener of listeners) listener();
  }

  function change(by: (before: KeptNext) => KeptNext) {
    const before = now();
    const next = by(before);
    if (!isSame(before, next)) isWritten = keep(openStorage, next);
    show(next);
  }

  return {
    read: () => lines,
    take: (id) => change(({ taken, behind }) => ({ taken: [...new Set([...taken, id])], behind })),
    undo: (id) =>
      change(({ taken, behind }) => ({ taken: taken.filter((one) => one !== id), behind })),
    takeAll: (ids) =>
      change(({ taken, behind }) => ({ taken, behind: [...new Set([...behind, ...ids])] })),
    undoAll: (ids) =>
      change(({ taken, behind }) => ({
        taken,
        behind: behind.filter((one) => !ids.includes(one)),
      })),
    refresh: () => show(now()),
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

function linesOf({ taken, behind }: KeptNext): LinesNext {
  return { ids: [...new Set([...taken, ...behind])], taken };
}

function isSame(one: KeptNext, other: KeptNext): boolean {
  return one.taken.join() === other.taken.join() && one.behind.join() === other.behind.join();
}

/** What the device keeps, or `undefined` when the browser blocks storage. */
function keptIn(openStorage: () => SettingStorage): KeptNext | undefined {
  try {
    return parseLearnNext(openStorage().getItem(learnNextKey));
  } catch {
    return undefined;
  }
}

/** Whether the device took it. */
function keep(openStorage: () => SettingStorage, next: KeptNext): boolean {
  try {
    openStorage().setItem(learnNextKey, JSON.stringify(next));
    return true;
  } catch {
    return false;
  }
}
