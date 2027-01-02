import type { Clock } from "../../billing/clock.ts";
import { keysOf, type AreaStorage } from "../../lib/area.ts";
import type { LocalDay } from "../old-lines/met-days.ts";
import { readCopy } from "./copy-data.ts";
import {
  identityOf,
  inOrderOfPage,
  type DayTold,
  type DiaryEntry,
  type KeptEntry,
  type Told,
} from "./diary-entry.ts";
import { dayKeyPrefix, lastCopyKey, lastTopKey, notNowKey } from "./diary-keys.ts";
import {
  parseEntry,
  parseEntryText,
  parseLastCopy,
  parseLastTop,
  type LastCopy,
  type LastTop,
} from "./diary.parse.ts";
import { learnerDay } from "./learner-day.ts";
import { tooMany } from "./month-pictures.ts";

/**
 * What the Learner told about their days, for *My Days*. It never leaves this phone by itself: `sync/area-stores.ts`
 * names everything that does, and the diary is not in it (ADR-0008). When the browser refuses to write, what was told
 * lasts until the app closes. No screen uses it yet: the first one adds it to the composition root (`router.tsx`).
 */
export interface Diary {
  /** The day that it is for the Learner. It begins at 4 in the morning. */
  today(): LocalDay;
  /** The diary now, also with what other tabs wrote. It is the same object while nothing changes. */
  read(): DiaryNow;
  /** Calls `listener` after each change in this tab and after `refresh`, until the returned function is called. */
  subscribe(listener: () => void): () => void;
  /** Lets the page look again, such as when somebody comes back to it from another tab. */
  refresh(): void;
  /**
   * Keeps what somebody told. The same thing told again in the same Evening stays one entry and only gets what is new in
   * it, such as `more`. So it is safe to write it twice.
   */
  tell(told: Told): void;
  /** Puts the right answer in the place of a wrong one. The second sentence goes, because it was about the wrong one. */
  changeAnswer(id: string, answer: OtherAnswer): void;
  /** Takes an entry out. The function that it returns puts it back as it was. */
  takeOut(id: string): () => void;
  /**
   * Joins the days of a file of `makeCopy` with those that are here. Opening it twice changes nothing. Whatever else
   * stands in the file is ignored, and nothing of it is run.
   */
  openCopy(file: string): OpenedCopy;
  /** Call it with the copy once the file was shared or saved. */
  keptCopy(copy: LastCopy): void;
  /** Call it with the old day that stands on top, so that another one does tomorrow. */
  showedOnTop(day: LocalDay): void;
  /** "Not now", when the page asks to keep a copy. */
  saidNotNow(): void;
}

export interface DiaryNow {
  /** The newest first, as *My Days* shows them. So the first one of today is what was told last. */
  readonly entries: readonly DiaryEntry[];
  readonly lastTop?: LastTop;
  readonly lastCopy?: LastCopy;
  /** Whether somebody said "Not now" here. */
  readonly isNotNow: boolean;
}

export type OtherAnswer = Pick<DayTold, "picture" | "word" | "english" | "line" | "ownWord">;

export type OpenedCopy = CopyIsOpen | CopyStaysShut;

export interface CopyIsOpen {
  readonly isOpen: true;
  /** How many different days the file holds, for "28 days are back." */
  readonly days: number;
}

export interface CopyStaysShut {
  readonly isOpen: false;
  /** `no-room`: the browser refuses to keep the days, and everything is as before. */
  readonly why: "no-copy" | "no-room";
}

/** `openStorage` is the one of the area, because a diary belongs to one person. */
export function createDiary(openStorage: () => AreaStorage, clock: Pick<Clock, "now">): Diary {
  const listeners = new Set<() => void>();
  const waiting = new Map<string, string | null>();
  const known = new Map<string, KnownText>();
  let stored: Texts = new Map();
  let texts: Texts = new Map();
  let now: DiaryNow = { entries: [], isNotNow: false };

  function look(): Texts {
    try {
      stored = textsIn(openStorage());
    } catch {
      return joined(stored, waiting);
    }
    return joined(stored, waiting);
  }

  function entryOf(key: string, text: string): readonly DiaryEntry[] {
    const before = known.get(key);
    if (before?.text === text) return before.entry;
    const kept = parseEntryText(text);
    const entry = kept === undefined ? [] : [{ ...kept, id: key.slice(dayKeyPrefix.length) }];
    known.set(key, { text, entry });
    return entry;
  }

  function read(): DiaryNow {
    const next = look();
    if (isSame(next, texts)) return now;
    texts = next;
    const lastTop = parseLastTop(next.get(lastTopKey));
    const lastCopy = parseLastCopy(next.get(lastCopyKey));
    now = {
      entries: inOrderOfPage(
        [...next].flatMap(([key, text]) =>
          key.startsWith(dayKeyPrefix) ? entryOf(key, text) : [],
        ),
      ),
      ...(lastTop !== undefined && { lastTop }),
      ...(lastCopy !== undefined && { lastCopy }),
      isNotNow: next.has(notNowKey),
    };
    return now;
  }

  function writeInOrder(...changes: readonly Change[]): void {
    for (const [key, text] of changes) {
      waiting.delete(key);
      waiting.set(key, text);
    }
    try {
      const storage = openStorage();
      for (const [key, text] of waiting) {
        put(storage, key, text);
        waiting.delete(key);
      }
    } catch {
      return callListeners();
    }
    callListeners();
  }

  function callListeners(): void {
    for (const listener of listeners) listener();
  }

  function makeRoom(): void {
    const gone = tooMany(read().entries);
    if (gone.length > 0) writeInOrder(...gone.map(({ id }): Change => [dayKeyPrefix + id, null]));
  }

  return {
    today: () => learnerDay(clock.now()),
    read,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    refresh: callListeners,
    tell(told) {
      const { entries } = read();
      const id = identityOf(told);
      const before = entries.find((entry) => identityOf(entry) === id);
      const key = dayKeyPrefix + (before?.id ?? id);
      const toldAt = before?.toldAt ?? laterThanAll(clock.now(), entries);
      const text = textOf({ ...before, ...told, toldAt });
      if (before !== undefined && text === textOf(before)) return;
      writeInOrder([key, text]);
      makeRoom();
    },
    changeAnswer(id, { picture, word, english, line, ownWord }) {
      const { entries } = read();
      const wrong = entries.find((entry) => entry.id === id);
      if (wrong?.kind !== "day") return;
      const { more: _, line: _line, ownWord: _ownWord, ...rest } = wrong;
      const right = {
        ...rest,
        picture,
        word,
        english,
        ...(line !== undefined && { line }),
        ...(ownWord !== undefined && { ownWord }),
      };
      const [was, is] = [identityOf(wrong), identityOf(right)];
      const old = dayKeyPrefix + id;
      if (was === is) return writeInOrder([old, textOf(right)]);
      const isToldAlready = entries.some((entry) => identityOf(entry) === is);
      if (isToldAlready) writeInOrder([old, null]);
      else writeInOrder([dayKeyPrefix + is, textOf(right)], [old, null]);
    },
    takeOut(id) {
      const key = dayKeyPrefix + id;
      const text = look().get(key);
      if (text === undefined) return () => {};
      writeInOrder([key, null]);
      return () => writeInOrder([key, text]);
    },
    openCopy(file) {
      const copy = readCopy(file);
      if (copy === undefined) return { isOpen: false, why: "no-copy" };
      const { entries, lastCopy } = read();
      const here = new Map(entries.map((entry) => [identityOf(entry), entry]));
      const changes = copy.entries.flatMap((entry): readonly Change[] => {
        const id = identityOf(entry);
        const held = here.get(id);
        const text = textOf({ ...entry, ...held });
        if (held !== undefined && text === textOf(held)) return [];
        return [[dayKeyPrefix + (held?.id ?? id), text]];
      });
      const inFile = new Set(copy.entries.map(identityOf));
      const holdsAll = [...here.keys()].every((id) => inFile.has(id));
      if (holdsAll && copy.at > (lastCopy?.at ?? -1))
        changes.push([lastCopyKey, JSON.stringify({ day: copy.day, at: copy.at })]);
      if (!putAllOrNothing(openStorage, changes)) return { isOpen: false, why: "no-room" };
      callListeners();
      makeRoom();
      return { isOpen: true, days: new Set(copy.entries.map(({ day }) => day)).size };
    },
    keptCopy: ({ day, at }) => writeInOrder([lastCopyKey, JSON.stringify({ day, at })]),
    showedOnTop(day) {
      const text = JSON.stringify({ day, on: learnerDay(clock.now()) });
      if (look().get(lastTopKey) !== text) writeInOrder([lastTopKey, text]);
    },
    saidNotNow: () => writeInOrder([notNowKey, "1"]),
  };
}

type Texts = ReadonlyMap<string, string>;

type Change = readonly [key: string, textOrGone: string | null];

interface KnownText {
  readonly text: string;
  readonly entry: readonly DiaryEntry[];
}

function textsIn(storage: AreaStorage): Texts {
  return new Map(
    keysOf(storage).flatMap((key) => {
      if (!key.startsWith(dayKeyPrefix) && !marks.includes(key)) return [];
      const text = storage.getItem(key);
      return text === null ? [] : [[key, text] as const];
    }),
  );
}

const marks: readonly string[] = [lastTopKey, lastCopyKey, notNowKey];

function joined(stored: Texts, waiting: ReadonlyMap<string, string | null>): Texts {
  const all = new Map(stored);
  for (const [key, text] of waiting) {
    if (text === null) all.delete(key);
    else all.set(key, text);
  }
  return all;
}

function isSame(one: Texts, other: Texts): boolean {
  return one.size === other.size && [...one].every(([key, text]) => other.get(key) === text);
}

function put(storage: AreaStorage, key: string, text: string | null): void {
  if (text === null) storage.removeItem(key);
  else storage.setItem(key, text);
}

function putAllOrNothing(openStorage: () => AreaStorage, changes: readonly Change[]): boolean {
  const before: Change[] = [];
  try {
    const storage = openStorage();
    try {
      for (const [key, text] of changes) {
        before.push([key, storage.getItem(key)]);
        put(storage, key, text);
      }
    } catch {
      for (const [key, text] of before) put(storage, key, text);
      return false;
    }
  } catch {
    return false;
  }
  return true;
}

function textOf(entry: KeptEntry): string {
  const kept = parseEntry(entry);
  if (kept === undefined) throw new UnreadableEntryError(entry);
  return JSON.stringify(kept);
}

class UnreadableEntryError extends Error {
  constructor({ day, kind, toldAt }: KeptEntry) {
    super(`The diary could not read this again: ${kind} of ${day}, told at ${toldAt}.`);
    this.name = "UnreadableEntryError";
  }
}

function laterThanAll(now: Date, entries: readonly DiaryEntry[]): number {
  return entries.reduce((latest, { toldAt }) => Math.max(latest, toldAt + 1), now.getTime());
}
