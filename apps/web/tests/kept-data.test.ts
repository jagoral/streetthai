import { describe, expect, test } from "vitest";
import { parseKeptAccess } from "../src/billing/last-access.parse.ts";
import { createSessionStore } from "../src/billing/session-store.ts";
import { parseMissed } from "../src/features/answer-drill/missed-store.parse.ts";
import { noChoices } from "../src/features/conversation/conversation-places.ts";
import { createConversationStore } from "../src/features/conversation/conversation-store.ts";
import { parseMetDays } from "../src/features/old-lines/met-days.parse.ts";
import { parsePlaces } from "../src/features/topics/places.parse.ts";

const time = "2026-12-26T06:00:00.000Z";

interface KeptData {
  readonly name: string;
  readonly read: (kept: string) => object | null | undefined;
  /** What the device keeps today, and what the app reads from it. */
  readonly kept: object;
  readonly result: object;
  /** What the app goes on with when it can read nothing. */
  readonly nothing: object | null | undefined;
  /** What an older version kept, before the app had the other fields. */
  readonly older?: { readonly kept: object; readonly result: object };
  /** Every way in which one field can be wrong, so that nothing of the whole counts. */
  readonly refused: readonly object[];
}

const session = { learnerId: "learner-1", email: "alex@example.com", token: "token-1" };
const access = { learnerId: "learner-1", paidUntil: time, endedAt: null };
const choices = { name: "Alex", country: "poland", ownCountry: "", occupation: "online" };
const places = {
  opened: ["hello"],
  recent: ["hello"],
  unheard: ["thanks"],
  built: ["water"],
  started: ["first-words"],
};
const day = "2026-12-26";
const met = { last: day, before: "2026-12-25", lines: [["hello", { days: 2, last: day }]] };

const everything: readonly KeptData[] = [
  {
    name: "the session",
    read: (kept) => createSessionStore(storageWith(kept)).read(),
    kept: session,
    result: session,
    nothing: null,
    refused: [
      { ...session, token: "" },
      { ...session, learnerId: 7 },
      { learnerId: "learner-1", email: "alex@example.com" },
    ],
  },
  {
    name: "the last access",
    read: parseKeptAccess,
    kept: access,
    result: access,
    nothing: undefined,
    refused: [
      { ...access, paidUntil: "2026-12-26" },
      { ...access, paidUntil: "2026-13-26T06:00:00.000Z" },
      { ...access, endedAt: 0 },
      { learnerId: "learner-1", paidUntil: time },
    ],
  },
  {
    name: "the choices of the first conversation",
    read: (kept) => createConversationStore(() => storageWith(kept)).read(),
    kept: choices,
    result: choices,
    nothing: noChoices,
    older: { kept: { name: "Alex" }, result: { ...noChoices, name: "Alex" } },
    refused: [
      { ...choices, name: null },
      { ...choices, country: 7 },
      { ...choices, occupation: [] },
    ],
  },
  {
    name: "the opened phrases",
    read: parsePlaces,
    kept: places,
    result: places,
    nothing: undefined,
    older: {
      kept: { opened: ["hello"], recent: [], unheard: 7 },
      result: { opened: ["hello"], recent: [] },
    },
    refused: [{ ...places, opened: ["hello", 7] }, { ...places, recent: null }, { opened: [] }],
  },
  {
    name: "the days of old lines",
    read: parseMetDays,
    kept: met,
    result: { ...met, lines: new Map([["hello", { days: 2, last: day }]]) },
    nothing: undefined,
    older: { kept: { last: day, lines: [] }, result: { last: day, lines: new Map() } },
    refused: [
      { ...met, last: "26.12.2026" },
      { ...met, lines: [["hello", { days: 0, last: day }]] },
      { ...met, lines: [["hello", { days: 1.5, last: day }]] },
      { ...met, lines: [["hello"]] },
    ],
  },
  {
    name: "the missed answers",
    read: parseMissed,
    kept: [["hello", "thanks"]],
    result: [["hello", "thanks"]],
    nothing: undefined,
    refused: [[["hello"]], [["hello", 7]], [["hello", "thanks", "water"]], { hello: "thanks" }],
  },
];

describe.each(everything)("$name", ({ read, kept, result, nothing, older, refused }) => {
  test("reads what the device keeps, also from an older version", () => {
    const known = [{ kept, result }, ...(older === undefined ? [] : [older])];
    expect(known.map((one) => read(JSON.stringify(one.kept)))).toEqual(
      known.map((one) => one.result),
    );
  });

  test("leaves out a field that a newer version added", () => {
    const newer = Array.isArray(kept) ? kept : { ...kept, fromNewerVersion: 1 };
    expect(read(JSON.stringify(newer))).toStrictEqual(result);
  });

  test("counts as nothing when a field is wrong or missing", () => {
    expect(refused.map((wrong) => read(JSON.stringify(wrong)))).toEqual(refused.map(() => nothing));
  });

  test("counts as nothing when only a part of it was written", () => {
    const whole = JSON.stringify(kept);
    const parts = Array.from({ length: whole.length }, (_, end) => whole.slice(0, end));
    expect(parts.filter((part) => read(part) !== nothing)).toEqual([]);
  });
});

function storageWith(kept: string) {
  return { getItem: () => kept, setItem: () => {}, removeItem: () => {} };
}
