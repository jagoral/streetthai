import { expect, test } from "vitest";
import {
  chooseOldPhrases,
  type OldPhrasesQuestion,
} from "../src/features/home/choose-old-phrases.ts";
import { createMetDaysStore, metDaysKey } from "../src/features/topics/met-days.ts";
import { createPlaceStore } from "../src/features/topics/places.ts";
import { frozenCatalog } from "./frozen-pack.ts";
import { courseUpTo } from "./home-source.ts";

const [a = "", b = "", c = "", d = "", e = ""] = courseUpTo(frozenCatalog, "check-bill");

test("on the first day nothing comes back, and on the next day the first three do", () => {
  const phone = device();
  for (const id of [a, b, c, d]) phone.meet(id);
  expect(phone.choose()).toEqual({ ids: [], areFromYesterday: false });
  phone.sleepOver();
  expect(phone.choose()).toEqual({ ids: [a, b, c], areFromYesterday: true });
});

test("the phrases met on the fewest days come first, then those met the longest ago", () => {
  const phone = device();
  for (const id of [a, b, c]) phone.meet(id);
  phone.sleepOver();
  phone.meet(d);
  phone.meet(a);
  phone.sleepOver();
  phone.meet(e);
  phone.sleepOver();
  expect(phone.choose()).toEqual({ ids: [b, c, d], areFromYesterday: false });
  expect(phone.choose({ room: 2 }).ids).toEqual([b, c]);
});

test("three a day: each old phrase met again today leaves one place fewer, and new ones do not count", () => {
  const phone = device();
  for (const id of [a, b, c, d]) phone.meet(id);
  phone.sleepOver();
  phone.meet(e);
  phone.metDays.note(a, true);
  phone.metDays.note(a, true);
  expect(phone.choose().ids).toEqual([b, c]);
  phone.metDays.note(b, true);
  phone.metDays.note(c, true);
  expect(phone.choose().ids).toEqual([]);
  phone.sleepOver();
  expect(phone.choose().ids).toEqual([d, e, a]);
});

test("only yesterday is called yesterday, also over the end of a month and a year", () => {
  const phone = device(new Date(2026, 11, 31, 23, 50));
  phone.meet(a);
  phone.sleepOver();
  expect(phone.choose()).toEqual({ ids: [a], areFromYesterday: true });
  phone.sleepOver();
  expect(phone.choose()).toEqual({ ids: [a], areFromYesterday: false });
});

test("a phrase met before the device kept days comes back, and not as one from yesterday", () => {
  const phone = device();
  createPlaceStore(() => phone.storage).meet({ id: a });
  expect(phone.choose()).toEqual({ ids: [a], areFromYesterday: false });
  phone.meet(a);
  expect(phone.metDays.read().get(a)?.days).toBe(2);
  expect(phone.choose().ids).toEqual([]);
});

test("the phrase that Home stands at and one that needs the Pass do not come back", () => {
  const paid = frozenCatalog.phrases.find(({ access }) => access !== "free")?.id ?? "";
  const phone = device();
  for (const id of [paid, a, b]) phone.meet(id);
  phone.sleepOver();
  expect(phone.choose({ next: a }).ids).toEqual([b]);
  expect(phone.choose({ hasPaidAccess: true }).ids).toEqual([paid, a, b]);
});

test("a broken record counts as none, and a blocked storage keeps the days until the app reloads", () => {
  const broken = device();
  broken.storage.setItem(metDaysKey, '[["x",{"days":"two"}]]');
  expect(broken.metDays.read().size).toBe(0);
  broken.meet(a);
  expect(broken.metDays.read().get(a)?.days).toBe(1);

  const blocked = createMetDaysStore(
    () => {
      throw new Error("blocked");
    },
    { now: () => new Date(2026, 0, 5) },
  );
  blocked.note(a, false);
  expect(blocked.read().get(a)).toEqual({ days: 1, last: "2026-01-05" });
});

function device(start = new Date(2026, 0, 5, 9)) {
  const kept = new Map<string, string>();
  const storage = {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
  };
  let now = start;
  const metDays = createMetDaysStore(() => storage, { now: () => now });
  const places = createPlaceStore(() => storage, metDays);
  return {
    storage,
    metDays,
    meet: (id: string) => places.meet({ id }),
    sleepOver() {
      now = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 9);
    },
    choose(asked: Partial<OldPhrasesQuestion> = {}) {
      const { phrases, areFromYesterday } = chooseOldPhrases({
        phrases: frozenCatalog.phrases,
        places: createPlaceStore(() => storage).read(),
        metDays,
        hasPaidAccess: false,
        next: undefined,
        room: 3,
        ...asked,
      });
      return { ids: phrases.map(({ id }) => id), areFromYesterday };
    },
  };
}
