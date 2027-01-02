import { parseTalkRecord, settleFacts, type Fact, type TalkRecord } from "@streetthai/talk";
import type { SettingStorage } from "../../lib/device-switch.ts";
import { talkRecordKey } from "./talk-record-key.ts";

/**
 * Keeps the Daily Talk on this phone: the visit, where somebody left it, what the street knows, and what isn't written
 * elsewhere yet. It never leaves the phone (ADR-0008).
 */
export interface TalkStore {
  /** The record now, also with what another tab wrote. It is the same object while nothing changes. */
  read(): TalkRecord;
  /** Calls `listener` after each change, also of another tab, until the returned function is called. */
  subscribe(listener: () => void): () => void;
  /**
   * Changes the stored record, saves it whole, and then gives `write` each fact that it owes. A fact leaves the record
   * only after that, so one that a crash interrupts is written again by the next change. So writing one twice must
   * change nothing. Call it once without a change when the page opens.
   */
  change(change: (record: TalkRecord) => TalkRecord, write: WriteFact): void;
}

export type WriteFact = (fact: Fact) => void;

export interface TalkStoreOptions {
  readonly openStorage: () => SettingStorage;
  /** Tells of each key that another tab changes. */
  readonly hearOtherTabs?: (hear: (key: string | null) => void) => void;
}

/** When the browser refuses to write, the talk goes on and lasts until the app closes. */
export function createTalkStore({ openStorage, hearOtherTabs }: TalkStoreOptions): TalkStore {
  const listeners = new Set<() => void>();
  let text: string | null = null;
  let record = parseTalkRecord(null);
  let isRefused = false;

  const tell = () => {
    for (const listener of listeners) listener();
  };
  hearOtherTabs?.((key) => {
    if (key === null || key.endsWith(talkRecordKey)) tell();
  });

  function read(): TalkRecord {
    if (isRefused) return record;
    try {
      const now = openStorage().getItem(talkRecordKey);
      if (now !== text) record = parseTalkRecord(now);
      text = now;
    } catch {
      return record;
    }
    return record;
  }

  function save(next: TalkRecord): void {
    if (next === read()) return;
    record = next;
    const written = JSON.stringify(next);
    try {
      openStorage().setItem(talkRecordKey, written);
      text = written;
      isRefused = false;
    } catch {
      isRefused = true;
    }
  }

  return {
    read,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    change(change, write) {
      const before = read();
      const next = change(before);
      save(next);
      const { owed } = next;
      for (const fact of owed) write(fact);
      if (owed.length > 0) save(settleFacts(read(), owed));
      if (read() !== before) tell();
    },
  };
}
