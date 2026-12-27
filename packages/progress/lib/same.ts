import type { HeldEntry, SentEntry } from "./parse/entries.ts";

/** Whether two entries say the same, in whatever order their fields are. */
export function isSameEntry(one: HeldEntry | SentEntry, other: HeldEntry | SentEntry): boolean {
  return JSON.stringify(one, inOrder) === JSON.stringify(other, inOrder);
}

function inOrder(_: string, value: object | string | number | boolean | null) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return value;
  return Object.fromEntries(
    Object.entries(value).toSorted(([one], [other]) => (one < other ? -1 : 1)),
  );
}
