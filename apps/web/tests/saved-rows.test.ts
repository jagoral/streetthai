import { retiredPhrases } from "@streetthai/content";
import { expect, test } from "vitest";
import type { PhraseListItem } from "../src/features/phrases/phrase-rows.ts";
import { readListSearch } from "../src/features/saved/list-search.parse.ts";
import { listSearch, simpleSearch } from "../src/features/saved/list-search.ts";
import { openRowBeside, savedRows } from "../src/features/saved/saved-rows.ts";
import { withPhrases } from "../src/features/saved/saved-store.ts";

const items: readonly PhraseListItem[] = [
  { id: "how-much", meaning: "How much is this?", access: "free" },
  { id: "pay-cash", meaning: "I'll pay in cash.", access: "free" },
  { id: "less-spicy", meaning: "A bit less spicy, please.", access: "pass" },
];
const free = { hasPaidAccess: false, passEndedAt: null };

test("a retired phrase shows as its replacement, once, and keeps everything that was stored", () => {
  const saved = [stored("pay-cash", 3), stored("price", 2), stored("how-much", 1)];
  const rows = savedRows(saved, items, (id) => (id === "price" ? "how-much" : id));
  expect(rows.map(({ id }) => id)).toEqual(["pay-cash", "how-much"]);
  expect(rows[1]?.stored).toEqual([stored("price", 2), stored("how-much", 1)]);
});

test("somebody who saved one of the phrases that were cut finds the nearest one", () => {
  const cut = [
    "medium-spicy",
    "no-ice",
    "go-harder",
    "card-minimum",
    "pay-with-qr",
    "leave-me-alone",
  ];
  const near = [
    "less-spicy",
    "less-ice",
    "one-more-round",
    "pay-by-card",
    "pay-by-scan",
    "dont-know-this-person",
  ];
  expect([...retiredPhrases.keys()]).toEqual(expect.arrayContaining(cut));
  const all = near.map((id) => ({ id, meaning: id, access: "free" }) as const);
  const rows = savedRows(
    cut.map((id, index) => stored(id, 9 - index)),
    all,
  );
  expect(rows.map(({ id }) => id)).toEqual(near);
  expect(rows.map(({ stored: [first] }) => first?.id)).toEqual(cut);
});

test("a phrase that this version does not know is left out", () => {
  const rows = savedRows([stored("from-the-future", 2), stored("how-much", 1)], items);
  expect(rows.map(({ id }) => id)).toEqual(["how-much"]);
});

test("the neighbours pass over locked phrases, stop at an unknown one, and end at both ends", () => {
  const rows = savedRows(
    [stored("how-much", 3), stored("less-spicy", 2), stored("pay-cash", 1)],
    items,
  );
  expect(openRowBeside(rows, "how-much", 1, free)?.id).toBe("pay-cash");
  expect(openRowBeside(rows, "pay-cash", -1, free)?.id).toBe("how-much");
  expect(openRowBeside(rows, "how-much", 1, undefined)).toBeUndefined();
  expect(openRowBeside(rows, "how-much", -1, free)).toBeUndefined();
  expect(openRowBeside(rows, "pay-cash", 1, free)).toBeUndefined();
  expect(openRowBeside(rows, "not-saved", 1, free)?.id).toBe("how-much");
  expect(openRowBeside(rows, "not-saved", -1, free)).toBeUndefined();
});

test("a phrase goes back to the place that its time gives it", () => {
  const list = [stored("pay-cash", 3), stored("how-much", 1)];
  const middle = stored("less-spicy", 2);
  expect(withPhrases(list, [middle]).map(({ id }) => id)).toEqual([
    "pay-cash",
    "less-spicy",
    "how-much",
  ]);
  expect(withPhrases(list, [stored("how-much", 9)])).toBe(list);
});

test("an address names only a list that the app has", () => {
  expect(readListSearch({ list: "saved" })).toEqual({ list: "saved" });
  expect(readListSearch({ list: "topics" })).toEqual({});
  expect(listSearch(undefined)).toEqual({});
});

test("an address keeps the simple phrase beside the list that it came from", () => {
  const search = { list: "saved", set: "numbers", simple: "how-much" };
  expect(readListSearch(search)).toEqual(search);
  expect(readListSearch({ simple: "" })).toEqual({});
  expect(readListSearch({ simple: 4 })).toEqual({});
  expect(simpleSearch({ id: "how-much", search: { list: "saved" } })).toEqual({
    list: "saved",
    simple: "how-much",
  });
  expect(simpleSearch(undefined)).toEqual({});
});

function stored(id: string, minute: number) {
  return { id, savedAt: new Date(Date.UTC(2026, 11, 24, 12, minute)).toISOString() };
}
