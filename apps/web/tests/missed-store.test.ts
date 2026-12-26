import { expect, test } from "vitest";
import type { SettingStorage } from "../src/audio/click-sounds-setting.ts";
import { createMissedStore, missedKey } from "../src/features/answer-drill/missed-store.ts";

test("a missed answer is still there after a reload, and leaves once it is understood", () => {
  const storage = storageWith();
  const store = createMissedStore(() => storage);
  store.record("a", "Meaning a", false);
  store.record("b", "Meaning b", false);
  store.record("c", "Meaning c", true);

  const reloaded = createMissedStore(() => storage);
  expect([...reloaded.read()]).toEqual([
    ["a", "Meaning a"],
    ["b", "Meaning b"],
  ]);
  reloaded.record("a", "Meaning a", true);
  expect([...createMissedStore(() => storage).read()]).toEqual([["b", "Meaning b"]]);
});

test("a phrase keeps both of its missed answers, and each one leaves by itself", () => {
  const store = createMissedStore(() => storageWith());
  store.record("a", "One", false);
  store.record("a", "Other", false);
  expect(store.read()).toEqual([
    ["a", "One"],
    ["a", "Other"],
  ]);
  store.record("a", "One", true);
  expect(store.read()).toEqual([["a", "Other"]]);
});

test("two open tabs keep the missed answers of each other", () => {
  const storage = storageWith();
  const [one, other] = [createMissedStore(() => storage), createMissedStore(() => storage)];
  expect([one.read().length, other.read().length]).toEqual([0, 0]);
  one.record("a", "Meaning a", false);
  other.record("b", "Meaning b", false);
  const both = createMissedStore(() => storage).read();
  expect(both.map(([id]) => id)).toEqual(["a", "b"]);
});

test("a full storage keeps the later answers until the app reloads", () => {
  const storage = storageWith('[["a","Meaning a"]]');
  const store = createMissedStore(() => ({
    getItem: storage.getItem,
    setItem: () => {
      throw new Error("full");
    },
  }));
  store.record("b", "Meaning b", false);
  store.record("c", "Meaning c", false);
  expect(store.read().map(([id]) => id)).toEqual(["a", "b", "c"]);
});

test.each(["{", "[1]", '{"a":"b"}', '[["a"]]'])(
  "what cannot be read counts as nothing: %s",
  (kept) => {
    expect([...createMissedStore(() => storageWith(kept)).read()]).toEqual([]);
  },
);

test("a browser that blocks the storage keeps the answers until the app reloads", () => {
  const store = createMissedStore(() => {
    throw new Error("blocked");
  });
  store.record("a", "Meaning a", false);
  expect([...store.read()]).toEqual([["a", "Meaning a"]]);
});

function storageWith(kept?: string): SettingStorage {
  const items = new Map(kept === undefined ? [] : [[missedKey, kept]]);
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => void items.set(key, value),
  };
}
