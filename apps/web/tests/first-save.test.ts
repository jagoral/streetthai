import { expect, test } from "vitest";
import { createFirstSave, type KeepsData } from "../src/features/saved/first-save.ts";

test("the browser is asked once per device to keep the saves, also after a no", async () => {
  const storage = new Map<string, string>();
  const browser = new FakeBrowser(() => Promise.resolve(false));
  const visit = () => createFirstSave(() => settings(storage), browser.open);
  const first = visit();
  expect(browser.asked).toBe(0);
  first.askToKeep();
  first.askToKeep();
  visit().askToKeep();
  await Promise.resolve();
  expect(browser.asked).toBe(1);
});

test("asking does not count as telling where saves live", () => {
  const firstSave = createFirstSave(
    () => settings(new Map()),
    () => undefined,
  );
  firstSave.askToKeep();
  expect(firstSave.isTold()).toBe(false);
  expect(firstSave.take()).toBe(true);
  expect(firstSave.take()).toBe(false);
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
  const firstSave = createFirstSave(() => settings(new Map()), openBrowser);
  expect(() => firstSave.askToKeep()).not.toThrow();
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(firstSave.take()).toBe(true);
});

test("where storage is blocked, it asks once until the app reloads", () => {
  const browser = new FakeBrowser(() => Promise.resolve(true));
  const firstSave = createFirstSave(() => {
    throw new Error("blocked");
  }, browser.open);
  firstSave.askToKeep();
  firstSave.askToKeep();
  expect(browser.asked).toBe(1);
});

class FakeBrowser {
  asked = 0;
  readonly open = (): KeepsData => ({
    persist: () => {
      this.asked += 1;
      return this.answer();
    },
  });
  private readonly answer: () => Promise<boolean>;

  constructor(answer: () => Promise<boolean>) {
    this.answer = answer;
  }
}

function settings(kept: Map<string, string>) {
  return {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
  };
}
