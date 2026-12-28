import { expect, test } from "vitest";
import { isReloadOf, leaveLoadedPage } from "../src/lib/reloaded-page.ts";

const loaded = (type: string, name: string) => ({
  getEntriesByType: () => [
    { name, type, entryType: "navigation", startTime: 0, duration: 0, toJSON: () => ({}) },
  ],
});

test.each([
  ["reload", "https://streetthai.app/phrases/hello?list=saved", true],
  ["reload", "https://streetthai.app/saved", false],
  ["navigate", "https://streetthai.app/phrases/hello", false],
  ["back_forward", "https://streetthai.app/phrases/hello", true],
])("a load by %s of %s says %s for the page of that phrase", (type, name, isReloaded) => {
  expect(isReloadOf("/phrases/hello", loaded(type, name))).toBe(isReloaded);
});

test("who leaves the page and comes back to its phrase opens it", () => {
  const reload = loaded("reload", "https://streetthai.app/phrases/hello");
  expect(isReloadOf("/phrases/hello", reload)).toBe(true);
  leaveLoadedPage();
  expect(isReloadOf("/phrases/hello", reload)).toBe(false);
});
