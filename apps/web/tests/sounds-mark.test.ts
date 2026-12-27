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

test("it is new once, until Home has told it, and not after the app opens again", () => {
  const kept = new Map<string, string>();
  const storage = {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
  };
  const mark = createSoundsMark(() => storage);
  expect(mark.isNew()).toBe(false);
  mark.set();
  expect(mark.isNew()).toBe(true);
  mark.told();
  mark.set();
  expect([mark.isNew(), createSoundsMark(() => storage).isNew()]).toEqual([false, false]);
});

function blocked(): never {
  throw new Error("blocked");
}
