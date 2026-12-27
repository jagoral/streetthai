import { expect, test } from "vitest";
import { createSavedNotes } from "../src/features/saved/saved-notes.ts";
import { areaKey, createArea, readInArea, type AreaStorage } from "../src/lib/area.ts";

const browserWith = (kept: Readonly<Record<string, string>> = {}) => {
  const values = new Map(Object.entries(kept));
  const storage: AreaStorage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => void values.set(key, value),
    removeItem: (key) => void values.delete(key),
    key: (index) => [...values.keys()][index] ?? null,
    get length() {
      return values.size;
    },
  };
  return { values, storage };
};

const tappedAt = "2026-12-27T08:00:00.000Z";
const noteOf = (id: string) => ({ id, tappedAt, savedAt: tappedAt, isAfterRemoval: false });

test("without a pointer the area is the storage of today, with its keys and its database", () => {
  const { storage } = browserWith({ "streetthai.places.v2": "here" });
  const area = createArea(() => storage);

  expect(area.openStorage()).toBe(storage);
  expect(area.databaseName()).toBe("streetthai");
});

test("two areas share neither a key nor a database", () => {
  const { storage, values } = browserWith({ "streetthai.places.v2": "Ann" });
  const first = createArea(() => storage);
  first.openStorage();
  storage.setItem(areaKey, "area-two:");
  const second = createArea(() => storage);

  expect(second.openStorage().getItem("streetthai.places.v2")).toBeNull();
  second.openStorage().setItem("streetthai.places.v2", "Ben");
  expect(first.openStorage().getItem("streetthai.places.v2")).toBe("Ann");
  second.openStorage().removeItem("streetthai.places.v2");

  expect([...values]).toEqual([
    ["streetthai.places.v2", "Ann"],
    [areaKey, "area-two:"],
  ]);
  expect(second.databaseName()).toBe("streetthai-area-two");
});

test("a tab stays in the area that it opened", () => {
  const { storage, values } = browserWith();
  const area = createArea(() => storage);
  area.openStorage();

  storage.setItem(areaKey, "area-two:");
  area.openStorage().setItem("streetthai.met-days.v1", "late");

  expect(values.get("streetthai.met-days.v1")).toBe("late");
  expect(area.databaseName()).toBe("streetthai");
});

test("the notes of the taps on Save are listed in their own area only", () => {
  const { storage } = browserWith();
  const first = createSavedNotes(createArea(() => storage).openStorage);
  first.keep(noteOf("of-ann"));
  storage.setItem(areaKey, "area-two:");
  const second = createSavedNotes(createArea(() => storage).openStorage);
  second.keep(noteOf("of-ben"));

  expect(first.left().map(({ id }) => id)).toEqual(["of-ann"]);
  expect(second.left().map(({ id }) => id)).toEqual(["of-ben"]);
});

test("a browser that blocks storage keeps the name of the database", () => {
  const area = createArea(() => {
    throw new DOMException("blocked", "SecurityError");
  });

  expect(() => area.openStorage()).toThrow("blocked");
  expect(area.databaseName()).toBe("streetthai");
});

test("a script before the first paint reads what the app reads", () => {
  const { storage } = browserWith({ mark: "Ann", [areaKey]: "area-two:", "area-two:mark": "Ben" });
  const read = new Function("localStorage", `return ${readInArea("mark")}`);

  expect(read(storage)).toBe(
    createArea(() => storage)
      .openStorage()
      .getItem("mark"),
  );
  expect(read(storage)).toBe("Ben");
});
