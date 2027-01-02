import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { expect, test } from "vitest";
import { createLineMemory } from "../src/features/daily-talk/line-memory.ts";
import { latelyKey } from "../src/features/lines/lately.ts";
import { createLearnerLines } from "../src/features/lines/learner-lines.ts";
import { createMetDaysStore } from "../src/features/old-lines/met-days.ts";
import { createPlaceStore } from "../src/features/topics/places.ts";
import { mapStorage } from "./map-storage.ts";

const content = createContentCatalog("internal", committedLibrary);

const nothing = { byTalk: new Set(), taught: new Set(), learned: [], lately: [] };

class Phone {
  readonly local = new Map<string, string>();
  day = 1;
  isBlocked = false;
  readonly #open = () => {
    if (this.isBlocked) throw new DOMException("no storage", "SecurityError");
    return mapStorage(this.local);
  };
  readonly metDays = createMetDaysStore(this.#open, { now: () => new Date(2027, 0, this.day, 19) });
  readonly places = createPlaceStore(this.#open, this.metDays);
  readonly memory = createLineMemory(this.#open, this.metDays);

  open() {
    const { metDays, places } = this;
    return createLearnerLines({ openStorage: this.#open, metDays, places, content });
  }
}

test("a line is taught from the first time that a talk asks for it, whatever the result, and learned once it was passed on two days", () => {
  const phone = new Phone();
  const lines = phone.open();
  expect(lines.read()).toEqual(nothing);

  phone.memory.record("iced-coffee", "unsure");
  phone.memory.record("not-spicy", "passed");
  lines.refresh();
  expect(lines.read().taught).toEqual(new Set(["iced-coffee", "not-spicy"]));
  expect(lines.read().learned).toEqual([]);

  phone.memory.record("not-spicy", "passed");
  lines.refresh();
  expect(lines.read().learned).toEqual([]);
  phone.day = 2;
  phone.memory.record("not-spicy", "passed");
  phone.memory.record("iced-coffee", "failed");
  lines.refresh();
  expect(lines.read().learned).toEqual(["not-spicy"]);
});

test("a day on which the line also failed does not count as passed", () => {
  const phone = new Phone();
  phone.memory.record("how-much", "passed");
  phone.memory.record("how-much", "failed");
  phone.day = 2;
  phone.memory.record("how-much", "passed");
  expect(phone.open().read().learned).toEqual([]);
});

test("what somebody learned in the app before the talks is learned, and a phrase they only opened is not", () => {
  const phone = new Phone();
  phone.places.open({ id: "hello" });
  phone.places.open({ id: "thank-you" });
  phone.places.meet({ id: "thank-you" });
  phone.places.build({ id: "dont-understand" });
  const { taught, learned } = phone.open().read();
  expect(learned.toSorted()).toEqual(["dont-understand", "thank-you"]);
  expect([...taught].toSorted()).toEqual(["dont-understand", "thank-you"]);
  expect(phone.open().read().byTalk).toEqual(new Set());
});

test("lately has the taught lines of the last 14 days, the one that was used last first", () => {
  const phone = new Phone();
  for (const id of ["how-much", "not-spicy", "check-bill"]) phone.memory.record(id, "passed");
  phone.day = 3;
  phone.memory.record("core-too-sweet", "unsaid");
  const lines = phone.open();
  lines.note("how-much");
  lines.note("check-bill");
  expect(lines.read().lately).toEqual(["check-bill", "how-much", "core-too-sweet", "not-spicy"]);

  phone.day = 15;
  lines.refresh();
  expect(lines.read().lately).toEqual(["check-bill", "how-much", "core-too-sweet"]);
  phone.day = 17;
  lines.refresh();
  expect(lines.read().lately).toEqual([]);
});

test("a line that no talk has taught leaves no trace when it is played, and nobody is told twice", () => {
  const phone = new Phone();
  const lines = phone.open();
  let news = 0;
  lines.subscribe(() => (news += 1));
  lines.note("how-much");
  expect(phone.local.has(latelyKey)).toBe(false);
  lines.refresh();
  expect(news).toBe(0);
  phone.memory.record("how-much", "passed");
  const before = lines.read();
  lines.refresh();
  expect(news).toBe(1);
  expect(lines.read()).not.toBe(before);
  const now = lines.read();
  lines.refresh();
  expect(lines.read()).toBe(now);
});

test("at most 50 lines are kept, and another tab loses none of its own", () => {
  const phone = new Phone();
  const ids = content.phrases.slice(0, 60).map(({ id }) => id);
  for (const id of ids) phone.memory.record(id, "passed");
  const [one, other] = [phone.open(), phone.open()];
  for (const [index, id] of ids.entries()) (index % 2 === 0 ? one : other).note(id);
  const kept: readonly unknown[] = JSON.parse(phone.local.get(latelyKey) ?? "[]");
  expect(kept).toHaveLength(50);
  expect(phone.open().read().lately.slice(0, 3)).toEqual(ids.slice(-3).toReversed());
});

test("a broken note and a line that left the library are passed over", () => {
  const phone = new Phone();
  phone.memory.record("how-much", "passed");
  phone.memory.record("gone-long-ago", "passed");
  phone.local.set(latelyKey, `[["how-much","2027-01-01"],["how-much"],7,["x","soon"]]`);
  const { taught, lately } = phone.open().read();
  expect([...taught]).toEqual(["how-much"]);
  expect(lately).toEqual(["how-much"]);
  phone.local.set(latelyKey, "{");
  expect(phone.open().read().lately).toEqual(["how-much"]);
});

test("without storage the lines are played and shown all the same", () => {
  const phone = new Phone();
  phone.isBlocked = true;
  const lines = phone.open();
  lines.note("how-much");
  expect(lines.read()).toEqual(nothing);
});
