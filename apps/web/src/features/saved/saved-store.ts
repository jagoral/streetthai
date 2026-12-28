import type { SavedPhrase } from "@streetthai/db";
import type { Clock } from "../../billing/clock.ts";
import { DbCodeMissingError, type DbConnection } from "../../db/use-street-thai-db.ts";
import type { InTurn } from "../../lib/in-turn.ts";
import { createSavedNotes, type NoteStorage, type SavedNote } from "./saved-notes.ts";
import type { SavedPlace } from "./saved-words.ts";
import { createSavedVisit, type SavedVisit } from "./saved-visit.ts";

export interface SavedStoreOptions {
  readonly connection: DbConnection;
  readonly clock: Clock;
  /** Where a tap is noted until the database holds it. */
  readonly openStorage: () => NoteStorage;
  /** Lets one tab after another carry out the notes. */
  readonly inTurn: InTurn;
  /** Where the saves live now. Without it that is this device. */
  readonly place?: () => SavedPlace;
}

/** The Memory Bank as the screens show it. */
export interface SavedView {
  /** Whether the device's saves are in `phrases`. Until then only what was tapped just now is. */
  readonly isLoaded: boolean;
  /** Whether the device could not read them. The next call of `load` tries again. */
  readonly hasFailed: boolean;
  /** Every saved phrase, the last saved one first. */
  readonly phrases: readonly SavedPhrase[];
}

/**
 * The Memory Bank, shared by every screen. A tap shows at once, is noted on the device in the same moment, and
 * is written to the database behind it. So it outlives a close or a crash, unless the browser keeps no notes.
 * A note goes only when the database holds the row, or when the Learner was told that the device refused. After that
 * the screens go back to what is stored, and the promise rejects. Without it, as on a page that was left, and also when
 * the code of the database is missing in this visit, the screens go on showing the tap, and each next start tries again.
 * Otherwise the promise resolves with whether the database now holds what the tap asked for, which a later tap may have
 * changed.
 */
export interface SavedStore {
  /** Returns the same object until something changes. */
  read(): SavedView;
  subscribe(listener: () => void): () => void;
  /** Opens the device's storage, and carries out the notes that an earlier visit left behind it. */
  load(): Promise<void>;
  save(id: string, tell?: TellRefusal): Promise<boolean>;
  /** Puts phrases that were just removed back in their old places. */
  restore(phrases: readonly SavedPhrase[], tell?: TellRefusal): Promise<boolean>;
  remove(phrases: readonly SavedPhrase[], tell?: TellRefusal): Promise<boolean>;
  /** What the open phrase remembers about Save until another one opens. */
  readonly visit: SavedVisit;
  /** Where the saves live. A sign-in on another page can change it. */
  readonly place: () => SavedPlace;
}

/** Tells the Learner that the device refused a tap. Answers whether they have seen it, once they have. */
export type TellRefusal = () => Promise<boolean>;

/** The view before the device's saves are loaded, and on the server. */
export const nothingLoaded: SavedView = { isLoaded: false, hasFailed: false, phrases: [] };

/** Creates the store. It does nothing until the first call, so the server can create it too. */
export function createSavedStore(options: SavedStoreOptions): SavedStore {
  const { connection, clock, inTurn } = options;
  const notes = createSavedNotes(options.openStorage);
  const listeners = new Set<() => void>();
  let edits: readonly Edit[] = [];
  let stored: readonly SavedPhrase[] | undefined;
  let watching: Promise<MemoryBank> | undefined;
  let returning: Promise<void> | undefined;
  let latest = 0;
  let hasFailed = false;
  let view: SavedView = nothingLoaded;

  function show() {
    const phrases = edits.reduce((list, edit) => edit(list), stored ?? []);
    view = { isLoaded: stored !== undefined, hasFailed, phrases };
    for (const listener of listeners) listener();
  }

  async function watch(): Promise<MemoryBank> {
    const { memoryBank } = (await connection.open({ canWait: true })).db;
    memoryBank.subscribe(() => {
      stored = memoryBank.phrases();
      latest = Math.max(latest, Date.parse(stored?.[0]?.savedAt ?? "") || 0);
      show();
    });
    return memoryBank;
  }

  function open(): Promise<MemoryBank> {
    watching ??= watch();
    return watching;
  }

  async function load(): Promise<void> {
    returning ??= carryOutLeft();
    try {
      const memoryBank = await open();
      await memoryBank.preload();
      hasFailed = memoryBank.phrases() === undefined;
    } catch {
      hasFailed = true;
    }
    if (hasFailed !== view.hasFailed) show();
  }

  /** A device that refuses keeps the notes for the next start, and the screens go on showing them. */
  async function carryOutLeft(): Promise<void> {
    const left = notes.left();
    if (left.length === 0) return;
    const shown: Edit = (list) => withWishes(list, left);
    edits = [shown, ...edits];
    show();
    let instead: readonly Edit[] = [];
    try {
      const memoryBank = await open();
      await carryOut(memoryBank, notes.left);
      await memoryBank.preload();
    } catch (error) {
      if (error instanceof DbCodeMissingError) return;
      instead = [(list) => withWishes(list, notes.left())];
    }
    edits = edits.flatMap((edit) => (edit === shown ? instead : edit));
    show();
  }

  /** Answers how many notes there were. */
  async function carryOut(
    memoryBank: MemoryBank,
    read: () => readonly SavedNote[],
  ): Promise<number> {
    let count = 0;
    await inTurn(async () => {
      const due = read();
      await settle(memoryBank, due);
      notes.drop(due);
      count = due.length;
    });
    return count;
  }

  /** `savedAt` is `null` for phrases that go. */
  async function write(
    phrases: readonly SavedWish[],
    tell: TellRefusal = nobodyIsTold,
  ): Promise<boolean> {
    const tappedAt = tapTime();
    const wishes = phrases.map((phrase) => ({ ...phrase, tappedAt, isAfterRemoval: false }));
    const ids = phrases.map(({ id }) => id);
    for (const wish of wishes) notes.keep(wish);
    const edit: Edit = (list) => withWishes(list, wishes);
    edits = [...edits, edit];
    show();
    let isLeft = false;
    try {
      await connection.open();
      const memoryBank = await open();
      const count = await carryOut(memoryBank, () => notes.of(ids));
      await load();
      const held = memoryBank.phrases();
      if (held === undefined) return count > 0;
      return phrases.every(
        ({ id, savedAt }) => held.some((phrase) => phrase.id === id) === (savedAt !== null),
      );
    } catch (error) {
      const isTold = !(error instanceof DbCodeMissingError) && (await tell());
      isLeft = !isTold && notes.leave(ids);
      if (isLeft) return false;
      notes.takeBack(ids, tappedAt);
      throw error;
    } finally {
      if (!isLeft) edits = edits.filter((other) => other !== edit);
      show();
    }
  }

  /** Later than every tap and save that this tab knows of, also after the device's clock went back. */
  function tapTime(): string {
    latest = Math.max(clock.now().getTime(), latest + 1);
    return new Date(latest).toISOString();
  }

  return {
    visit: createSavedVisit(),
    place: options.place ?? (() => "onDevice"),
    read: () => view,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    load,
    save: (id, tell) => write([{ id, savedAt: tapTime() }], tell),
    restore: write,
    remove: (phrases, tell) =>
      write(
        phrases.map(({ id }) => ({ id, savedAt: null })),
        tell,
      ),
  };
}

/** Adds the phrases that `list` lacks, each in the place that its time gives it. */
export function withPhrases(
  list: readonly SavedPhrase[],
  phrases: readonly SavedPhrase[],
): readonly SavedPhrase[] {
  const missing = phrases.filter(({ id }) => !list.some((other) => other.id === id));
  if (missing.length === 0) return list;
  return missing.reduce<readonly SavedPhrase[]>((all, phrase) => {
    const at = all.findIndex(({ savedAt }) => savedAt < phrase.savedAt);
    return at < 0 ? [...all, phrase] : all.toSpliced(at, 0, phrase);
  }, list);
}

/** The list once every wish is carried out. */
function withWishes(
  list: readonly SavedPhrase[],
  wishes: readonly SavedNote[],
): readonly SavedPhrase[] {
  const gone = new Set(goneIn(wishes));
  return withPhrases(
    list.filter(({ id }) => !gone.has(id)),
    savedIn(wishes),
  );
}

/** Carries out the notes. Each phrase gets the time of its tap, so doing it twice changes nothing. */
export async function settle(
  memoryBank: Pick<MemoryBank, "remove" | "restore">,
  notes: readonly SavedNote[],
): Promise<void> {
  const gone = goneIn(notes);
  const saved = savedIn(notes);
  if (gone.length > 0) await memoryBank.remove(gone);
  if (saved.length > 0) await memoryBank.restore(saved);
}

function goneIn(notes: readonly SavedNote[]): readonly string[] {
  return notes
    .filter(({ savedAt, isAfterRemoval }) => savedAt === null || isAfterRemoval)
    .map(({ id }) => id);
}

function savedIn(notes: readonly SavedNote[]): readonly SavedPhrase[] {
  return notes.flatMap(({ id, savedAt }) => (savedAt === null ? [] : { id, savedAt }));
}

const nobodyIsTold: TellRefusal = async () => false;

type SavedWish = Pick<SavedNote, "id" | "savedAt">;

type Edit = (list: readonly SavedPhrase[]) => readonly SavedPhrase[];

type MemoryBank = Awaited<ReturnType<DbConnection["open"]>>["db"]["memoryBank"];
