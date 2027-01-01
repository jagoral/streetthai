import { expect, test } from "vitest";
import { createTalksDone, talksDoneKey } from "../src/features/daily-talk/talks-done.ts";
import { mapStorage } from "./map-storage.ts";

test("the next Evening is the lowest one that was not finished", () => {
  const storage = mapStorage();
  const talks = createTalksDone(() => storage);
  expect(talks.nextEvening()).toBe(1);

  for (const evening of [1, 2, 3, 5]) talks.finishEvening(evening);
  expect(talks.nextEvening()).toBe(4);
  talks.finishEvening(4);

  expect(createTalksDone(() => storage).nextEvening()).toBe(6);
});

test("a Big Talk stays held, also when it is held again", () => {
  const storage = mapStorage();
  const talks = createTalksDone(() => storage);
  expect(talks.talksHeld()).toEqual(new Set());

  talks.finishTalk("out-to-eat");
  talks.finishEvening(1);
  talks.finishTalk("out-to-eat");
  talks.finishTalk("market");

  expect(createTalksDone(() => storage).talksHeld()).toEqual(new Set(["out-to-eat", "market"]));
  expect(talks.nextEvening()).toBe(2);
});

test("two tabs take nothing from each other, and a browser without storage keeps it until the app closes", () => {
  const storage = mapStorage();
  const [one, other] = [createTalksDone(() => storage), createTalksDone(() => storage)];
  one.finishEvening(1);
  other.finishEvening(2);
  expect(one.nextEvening()).toBe(3);

  const blocked = createTalksDone(() => {
    throw new DOMException("blocked", "SecurityError");
  });
  blocked.finishEvening(1);
  blocked.finishTalk("market");
  expect(blocked.nextEvening()).toBe(2);
  expect(blocked.talksHeld()).toEqual(new Set(["market"]));
});

test("a mark for which there is no room lasts until the app closes, and beside it those of another tab", () => {
  const storage = mapStorage();
  const full = createTalksDone(() => ({
    ...storage,
    setItem: () => {
      throw new DOMException("no room", "QuotaExceededError");
    },
  }));
  full.finishEvening(1);
  createTalksDone(() => storage).finishEvening(2);

  expect(full.nextEvening()).toBe(3);
});

test("what cannot be read counts as nothing", () => {
  for (const kept of ["{", '{"evening:1":true}', '["evening:x", "evening:-1", "other", 7]']) {
    const talks = createTalksDone(() => mapStorage(new Map([[talksDoneKey, kept]])));
    expect(talks.nextEvening()).toBe(1);
    expect(talks.talksHeld()).toEqual(new Set());
  }
});
