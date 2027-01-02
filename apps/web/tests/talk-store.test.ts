import { parseTalkRecord, type Fact, type TalkRecord } from "@streetthai/talk";
import { expect, test } from "vitest";
import { talkRecordKey } from "../src/features/talk-page/talk-record-key.ts";
import { createTalkStore } from "../src/features/talk-page/talk-store.ts";
import { mapStorage } from "./map-storage.ts";

const evening = (id: number): Fact => ({ id, kind: "evening", evening: id, day: "2027-01-02" });
const owing =
  (...owed: readonly Fact[]) =>
  (record: TalkRecord): TalkRecord => ({ ...record, owed: [...record.owed, ...owed] });
const nothing = (record: TalkRecord) => record;

test("what a talk owes is written once the record is saved, and then the record forgets it", () => {
  const local = new Map<string, string>();
  const store = createTalkStore({ openStorage: () => mapStorage(local) });
  const written: string[] = [];
  store.change(owing(evening(1), evening(2)), (fact) => {
    const saved = parseTalkRecord(local.get(talkRecordKey) ?? null).owed.map(({ id }) => id);
    written.push(`${fact.id} of ${saved.join(" and ")}`);
  });
  expect(written).toEqual(["1 of 1 and 2", "2 of 1 and 2"]);
  expect(store.read().owed).toEqual([]);
  expect(parseTalkRecord(local.get(talkRecordKey) ?? null).owed).toEqual([]);
});

test("what an app that was killed still owes is written when the page opens", () => {
  const local = new Map([
    [talkRecordKey, JSON.stringify(owing(evening(4))(parseTalkRecord(null)))],
  ]);
  const written: Fact[] = [];
  const store = createTalkStore({ openStorage: () => mapStorage(local) });
  store.change(nothing, (fact) => written.push(fact));
  store.change(nothing, (fact) => written.push(fact));
  expect(written).toEqual([evening(4)]);
});

test("a tab changes what another tab stored, and hears of it", () => {
  const local = new Map<string, string>();
  const heard: string[] = [];
  const ears: ((key: string | null) => void)[] = [];
  const open = (name: string) => {
    const store = createTalkStore({
      openStorage: () => mapStorage(local),
      hearOtherTabs: (hear) => ears.push(hear),
    });
    store.subscribe(() => heard.push(name));
    return store;
  };
  const [one, other] = [open("one"), open("other")];
  const before = one.read();
  other.change(
    (record) => ({ ...record, count: 7 }),
    () => {},
  );
  one.change(
    (record) => ({ ...record, count: record.count + 1 }),
    () => {},
  );
  expect(other.read().count).toBe(8);
  expect(heard).toEqual(["other", "one"]);
  expect(one.read()).not.toBe(before);
  expect(one.read()).toBe(one.read());
  for (const hear of ears) hear(`area:${talkRecordKey}`);
  for (const hear of ears) hear("something.else");
  expect(heard).toEqual(["other", "one", "one", "other"]);
});

test("where the browser refuses to write, the talk goes on until the app closes", () => {
  const store = createTalkStore({ openStorage: fullStorage });
  const written: Fact[] = [];
  store.change(
    (record) => ({ ...owing(evening(1))(record), count: 3 }),
    (fact) => written.push(fact),
  );
  expect(store.read()).toMatchObject({ count: 3, owed: [] });
  expect(written).toEqual([evening(1)]);
  store.change(
    (record) => ({ ...record, count: record.count + 1 }),
    () => {},
  );
  expect(store.read().count).toBe(4);
});

test("a browser that lets nobody read has an empty record", () => {
  const store = createTalkStore({
    openStorage: () => {
      throw new DOMException("blocked", "SecurityError");
    },
  });
  expect(store.read()).toEqual(parseTalkRecord(null));
});

function fullStorage() {
  return {
    ...mapStorage(),
    setItem: () => {
      throw new DOMException("no room", "QuotaExceededError");
    },
  };
}
