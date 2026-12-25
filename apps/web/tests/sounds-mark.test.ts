import { expect, test } from "vitest";
import { createSoundsMark, soundsMarkKey } from "../src/features/sounds/sounds-mark.ts";

test("the mark is kept on the device and tells who listens", () => {
  const kept = new Map<string, string>();
  const storage = {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
  };
  const mark = createSoundsMark(() => storage);
  let calls = 0;
  const leave = mark.subscribe(() => (calls += 1));
  expect(mark.isSet()).toBe(false);
  mark.set();
  leave();
  expect([mark.isSet(), calls, kept.has(soundsMarkKey)]).toEqual([true, 1, true]);
  expect(createSoundsMark(() => storage).isSet()).toBe(true);
});

test("with blocked storage it lasts until the app is closed", () => {
  const mark = createSoundsMark(blocked);
  expect(mark.isSet()).toBe(false);
  mark.set();
  expect(mark.isSet()).toBe(true);
  expect(createSoundsMark(blocked).isSet()).toBe(false);
});

function blocked(): never {
  throw new Error("blocked");
}
