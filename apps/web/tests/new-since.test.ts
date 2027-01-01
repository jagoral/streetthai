import type { HeldEntry } from "@streetthai/progress";
import { expect, test } from "vitest";
import { isMoreThan, newSince, shareOfOthers } from "../src/sync/new-since.ts";

const opened = {
  kind: "phrase",
  id: "hello",
  isHeard: true,
  isBuilt: false,
  isStarted: false,
  openedOn: "2026-12-01",
  turn: 1,
} as const;
const line: Extract<HeldEntry, { kind: "line" }> = {
  kind: "line",
  id: "hello",
  days: ["2026-12-01"],
  before: [{ area: "a", count: 3, last: "2026-11-30" }],
};
const save = {
  kind: "save",
  id: "s1",
  phraseId: "hello",
  savedAt: "2026-12-01T09:00:00.000Z",
  isRemoved: false,
} as const;
const choice = (id: string, value: string) =>
  ({ kind: "choice", id, value, area: "a", number: 1, version: 0 }) as const;

const named = (...entries: readonly HeldEntry[]) =>
  new Map(
    entries.map((entry) => [`${entry.kind}:${"id" in entry ? entry.id : ""}`, entry] as const),
  );

test("whoever learned meanwhile gets what is theirs, and nothing of the owner", () => {
  const kept = named(opened, line, save, choice("misheard:hello:Hello", "yes"));
  const now = named(
    { ...opened, isBuilt: true, openedOn: "2026-12-27", turn: 2 },
    { ...line, days: [...line.days, "2026-12-27"] },
    { ...save, isRemoved: true },
    { ...save, id: "s2", phraseId: "bye" },
    choice("misheard:hello:Hello", "no"),
    choice("misheard:bye:Bye", "yes"),
    choice("polite-word", "ka"),
  );
  expect([...shareOfOthers(kept, now).values()]).toEqual([
    { ...opened, isHeard: false, isBuilt: true, openedOn: "2026-12-27", turn: 2 },
    { ...line, days: ["2026-12-27"], before: [] },
    { ...save, id: "s2", phraseId: "bye" },
    choice("misheard:bye:Bye", "yes"),
  ]);
});

test("what is the same as before is not shared", () => {
  expect(shareOfOthers(named(opened, line, save), named(opened, line, save)).size).toBe(0);
});

const checks = (id: string, days: Partial<Extract<HeldEntry, Record<"kind", "checks">>>) => ({
  kind: "checks" as const,
  id,
  before: [],
  unsaid: [],
  passed: [],
  unsure: [],
  failed: [],
  ...days,
});
const ofOwner = checks("hello", {
  before: [{ steps: 1, day: "2026-11-30" }],
  passed: ["2026-12-01", "2026-12-04"],
  failed: ["2026-12-12"],
});

test("whoever was checked meanwhile gets their own checks, and none of the owner", () => {
  const now = named(
    { ...ofOwner, passed: [...ofOwner.passed, "2026-12-27"] },
    checks("bye", { unsure: ["2026-12-27"] }),
    checks("bye#2", { unsaid: ["2026-12-27"] }),
    { kind: "mark", id: "evening:1" },
  );

  expect([...shareOfOthers(named(ofOwner), now).values()]).toEqual([
    checks("hello", { passed: ["2026-12-27"] }),
    checks("bye", { unsure: ["2026-12-27"] }),
    checks("bye#2", { unsaid: ["2026-12-27"] }),
    { kind: "mark", id: "evening:1" },
  ]);
  expect(newSince(named(ofOwner), now)).toEqual({
    opened: 2,
    saved: 0,
    phrases: ["hello", "bye"],
  });
});

test("another line that is checked while the question is open is more than was shown", () => {
  const shown = newSince(undefined, named(checks("hello", { passed: ["2026-12-27"] })));
  const later = named(
    checks("hello", { passed: ["2026-12-27"] }),
    checks("bye", { passed: ["2026-12-27"] }),
  );

  expect(shown && isMoreThan(shown, newSince(undefined, later))).toBe(true);
});

test("nobody is asked about a line of the owner of which only the days before its first check are new", () => {
  const before = [...ofOwner.before, { steps: 2 as const, day: "2026-11-20" }];

  expect(newSince(named(ofOwner), named({ ...ofOwner, before }))).toBeUndefined();
  expect(shareOfOthers(named(ofOwner), named({ ...ofOwner, before })).size).toBe(0);
});
