import type { HeldEntry } from "@streetthai/progress";
import { expect, test } from "vitest";
import { shareOfOthers } from "../src/sync/own-progress.ts";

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
