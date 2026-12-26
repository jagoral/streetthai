import { expect, test } from "vitest";
import { askToKeep, askedKey, type KeepsData } from "../src/features/saved/ask-to-keep.ts";
import { createFirstSave } from "../src/features/saved/first-save.ts";

test("the browser is asked once per device to keep the saves, also after a no", async () => {
  const storage = settings();
  let asked = 0;
  const openBrowser = () => ({
    persist: () => {
      asked += 1;
      return Promise.resolve(false);
    },
  });
  await askToKeep(storage, openBrowser);
  await askToKeep(storage, openBrowser);
  await createFirstSave(() => storage, openBrowser).askToKeep();
  expect(asked).toBe(1);
  expect(storage.getItem(askedKey)).toBe("asked");
});

test("asking does not count as telling where saves live", async () => {
  const storage = settings();
  const firstSave = createFirstSave(
    () => storage,
    () => undefined,
  );
  await firstSave.askToKeep();
  expect(firstSave.isTold()).toBe(false);
  expect(firstSave.take()).toBe(true);
});

test.each<[string, () => KeepsData | undefined]>([
  ["has no storage manager", () => undefined],
  ["cannot be asked", () => ({})],
  ["refuses with an error", () => ({ persist: () => Promise.reject(new TypeError("no")) })],
  [
    "throws",
    () => {
      throw new TypeError("no storage here");
    },
  ],
])("nothing happens in a browser that %s", async (_, openBrowser) => {
  await expect(askToKeep(settings(), openBrowser)).resolves.toBeUndefined();
});

test("a browser that blocks storage is not asked, because it keeps nothing", async () => {
  let asked = 0;
  const firstSave = createFirstSave(
    () => {
      throw new Error("blocked");
    },
    () => {
      asked += 1;
      return undefined;
    },
  );
  await firstSave.askToKeep();
  expect(asked).toBe(0);
});

function settings() {
  const kept = new Map<string, string>();
  return {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
  };
}
