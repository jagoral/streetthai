import type { HeldEntry, SentEntry } from "./parse/entries.ts";

/** Whether two entries say the same, in whatever order their fields are. */
export function isSameEntry(one: HeldEntry | SentEntry, other: HeldEntry | SentEntry): boolean {
  return isSame(one, other);
}

type Value = string | number | boolean | null | readonly Value[] | Fields;

interface Fields {
  readonly [name: string]: Value;
}

function isSame(one: Value, other: Value | undefined): boolean {
  if (one === other) return true;
  if (typeof one !== "object" || typeof other !== "object") return false;
  if (one === null || other === null) return false;
  if (isList(one)) {
    return (
      isList(other) &&
      one.length === other.length &&
      one.every((value, index) => isSame(value, other[index]))
    );
  }
  if (isList(other)) return false;
  const fields = Object.entries(one);
  return (
    fields.length === Object.keys(other).length &&
    fields.every(([name, value]) => isSame(value, other[name]))
  );
}

function isList(value: readonly Value[] | Fields): value is readonly Value[] {
  return Array.isArray(value);
}
