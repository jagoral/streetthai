import { array, assert, boolean, constantFrom, integer, oneof, property, record } from "fast-check";
import { describe, expect, test } from "vitest";
import {
  emptyAccount,
  exchangeProgress,
  maxHeldEntries,
  maxSentEntries,
  parseHeldProgress,
  parseProgressRequest,
  type AccountProgress,
  type LineChecks,
  type SentEntry,
} from "../index.ts";

const today = "2026-12-27";

type PhraseEntry = Extract<SentEntry, Record<"kind", "phrase">>;

const phrase = (id: string, marks: Partial<PhraseEntry> = {}) => ({
  kind: "phrase" as const,
  id,
  isHeard: false,
  isBuilt: false,
  isStarted: false,
  openedOn: null,
  turn: 0,
  ...marks,
});

const checks = (id: string, days: Partial<LineChecks>) => ({
  kind: "checks" as const,
  id,
  before: [],
  unsaid: [],
  passed: [],
  unsure: [],
  failed: [],
  ...days,
});

const send = (
  account: AccountProgress,
  entries: readonly unknown[],
  since: number | null = account.version,
) => {
  const request = parseProgressRequest(JSON.stringify({ since, entries }));
  return exchangeProgress(account, request ?? { since, entries: [], unreadable: -1 }, today);
};

const stored = ({ version, entries, others }: AccountProgress): AccountProgress => ({
  version,
  ...parseHeldProgress(JSON.stringify([...entries.values(), ...others.values()])),
});

const ids = constantFrom("one", "two");
const areas = constantFrom("phone", "laptop");
const days = constantFrom("2026-12-25", "2026-12-26", today);
const numbers = integer({ min: 0, max: 3 });

const joinedEntries = oneof(
  record({
    kind: constantFrom("phrase" as const),
    id: ids,
    isHeard: boolean(),
    isBuilt: boolean(),
    isStarted: boolean(),
    openedOn: days,
    turn: numbers,
  }),
  record({
    kind: constantFrom("line" as const),
    id: ids,
    days: array(days, { maxLength: 3 }),
    before: array(record({ area: areas, count: numbers, last: days }), { maxLength: 1 }),
  }),
  record({
    kind: constantFrom("offer" as const),
    day: days,
    area: areas,
    lines: array(ids, { maxLength: 2 }),
    until: ids,
    passed: array(ids, { maxLength: 2 }),
  }),
  record({ kind: constantFrom("mark" as const), id: ids }),
  record({
    kind: constantFrom("checks" as const),
    id: ids,
    before: array(record({ steps: constantFrom(1, 2), day: days }), { maxLength: 2 }),
    unsaid: array(days, { maxLength: 3 }),
    passed: array(days, { maxLength: 3 }),
    unsure: array(days, { maxLength: 3 }),
    failed: array(days, { maxLength: 3 }),
  }),
);
const choices = record({
  kind: constantFrom("choice" as const),
  id: ids,
  value: constantFrom("a", "b"),
  basedOn: numbers,
  area: areas,
  number: numbers,
});

const contents = ({ entries }: AccountProgress) =>
  [...entries].toSorted(([one], [other]) => (one < other ? -1 : 1));

describe("an exchange", () => {
  test("adds what two devices know, and each of them gets all of it", () => {
    const phone = send(emptyAccount, [phrase("hello", { isHeard: true })], null);
    const laptop = send(phone.account, [phrase("hello", { isBuilt: true }), phrase("bye")], null);

    expect(laptop.answer).toEqual({
      version: 2,
      entries: [phrase("hello", { isHeard: true, isBuilt: true }), phrase("bye")],
      others: [],
      refused: 0,
      isFull: false,
    });
  });

  test("answers only what was sent when the device knew the rest", () => {
    const { account } = send(emptyAccount, [phrase("one"), phrase("two")]);

    expect(send(account, [phrase("one", { isHeard: true })]).answer.entries).toEqual([
      phrase("one", { isHeard: true }),
    ]);
    expect(send(account, [], 0).answer.entries).toHaveLength(2);
    expect(send(account, [], 99).answer.entries).toHaveLength(2);
  });

  test("sent twice changes nothing, also after the database held it", () => {
    assert(
      property(
        array(oneof(joinedEntries, choices), { maxLength: 8 }),
        oneof(joinedEntries, choices),
        (before, entry) => {
          const once = stored(send(send(emptyAccount, before).account, [entry]).account);
          expect(send(once, [entry]).account).toBe(once);
        },
      ),
      { seed: 77, numRuns: 1_000 },
    );
  });

  test("sent twice changes nothing when an offer names a phrase twice", () => {
    const passed = ["hello", "hello"];
    const offer = { kind: "offer", day: today, area: "phone", lines: [], until: null, passed };
    const { account } = send(emptyAccount, [offer]);

    expect(send(account, [offer]).account).toBe(account);
  });

  test("keeps what six devices left behind of twenty old phrases each", () => {
    const left = Array.from({ length: 6 }, (_, device) =>
      Array.from({ length: 20 }, (_line, index) => `phrase-${device}-${index}`),
    );
    const offers = left.map((passed, device) => ({
      kind: "offer",
      day: today,
      area: `device-${device}`,
      lines: passed,
      until: null,
      passed,
    }));
    const { account, answer } = send(emptyAccount, offers);

    expect(answer.refused).toBe(0);
    expect(account.entries.get("offer")).toMatchObject({ passed: left.flat().toSorted() });
  });

  test("leads to the same progress in whatever order the devices arrive", () => {
    assert(
      property(
        array(joinedEntries, { maxLength: 6 }),
        array(joinedEntries, { maxLength: 6 }),
        (phone, laptop) => {
          const one = send(send(emptyAccount, phone).account, laptop).account;
          const other = send(send(emptyAccount, laptop).account, phone).account;
          expect(contents(one)).toEqual(contents(other));
        },
      ),
      { seed: 77, numRuns: 1_000 },
    );
  });

  test("puts the checks of one line on two devices together", () => {
    const { account } = send(emptyAccount, [checks("eaten-yet", { passed: ["2026-12-25"] })], null);

    const laptop = send(
      account,
      [
        checks("eaten-yet", {
          before: [{ steps: 1, day: "2026-12-20" }],
          passed: ["2026-12-25", "2026-12-26"],
          failed: [today],
        }),
      ],
      null,
    );

    expect(laptop.answer.entries).toEqual([
      checks("eaten-yet", {
        before: [{ steps: 1, day: "2026-12-20" }],
        passed: ["2026-12-25", "2026-12-26"],
        failed: [today],
      }),
    ]);
  });

  test("keeps the checks that it holds when its own clock falls behind", () => {
    const { account } = send(emptyAccount, [checks("eaten-yet", { passed: [today] })], null);
    const sent = [checks("eaten-yet", { failed: ["2026-12-01"] })];

    const later = exchangeProgress(
      account,
      { since: null, entries: sent, unreadable: 0 },
      "2026-12-01",
    );

    expect(later.answer.entries).toEqual([
      checks("eaten-yet", { passed: [today], failed: ["2026-12-01"] }),
    ]);
  });

  test("never brings a removed save back", () => {
    const save = { kind: "save", id: "s1", phraseId: "hello", savedAt: "2026-12-26T08:00:00.000Z" };
    const removed = send(emptyAccount, [{ ...save, isRemoved: true }]).account;

    expect(send(removed, [{ ...save, isRemoved: false }]).account).toBe(removed);
  });

  test("keeps the choice that somebody else made later", () => {
    const choice = { kind: "choice", id: "polite-word", area: "phone", number: 1 };
    const first = send(emptyAccount, [{ ...choice, value: "ka", basedOn: 0 }]).account;
    const second = send(first, [{ ...choice, value: "krap", basedOn: 1, area: "laptop" }]).account;

    const late = send(second, [{ ...choice, value: "ka", basedOn: 1, area: "tablet" }]);

    expect(late.account).toBe(second);
    expect(late.answer.entries).toMatchObject([{ value: "krap", version: 2 }]);
  });
});

describe("what cannot be right", () => {
  test("a bad entry is refused alone", () => {
    const { answer } = send(emptyAccount, [
      phrase("good"),
      { ...phrase("bad"), isHeard: "yes" },
      { kind: "from a newer app", id: "x" },
      phrase("x".repeat(101)),
      null,
    ]);

    expect(answer.entries).toEqual([phrase("good")]);
    expect(answer.refused).toBe(4);
  });

  test("a day from a wrong clock is dropped, and the marks beside it and every check stay", () => {
    const wrong = "2031-01-01";
    const { answer } = send(emptyAccount, [
      phrase("hello", { isHeard: true, openedOn: wrong }),
      { kind: "line", id: "hello", days: [today, wrong], before: [] },
      checks("hello", {
        before: [{ steps: 2, day: wrong }],
        passed: [today],
        failed: [wrong],
      }),
      { kind: "offer", day: wrong, area: "phone", lines: [], until: null, passed: [] },
    ]);

    expect(answer.entries).toEqual([
      phrase("hello", { isHeard: true }),
      { kind: "line", id: "hello", days: [today], before: [] },
      checks("hello", {
        before: [{ steps: 2, day: wrong }],
        passed: [today],
        failed: [wrong],
      }),
    ]);
    expect(answer.refused).toBe(1);
  });

  test("checks with a day that is none, a step that is none or too many days are refused alone", () => {
    const many = Array.from({ length: 151 }, (_, index) =>
      new Date(Date.UTC(2026, 0, 1 + index)).toISOString().slice(0, 10),
    );
    const { answer } = send(emptyAccount, [
      checks("good", { passed: many.slice(0, 150) }),
      checks("bad", { passed: ["yesterday"] }),
      { ...checks("bad", {}), before: [{ steps: 6, day: today }] },
      checks("bad", { failed: many }),
    ]);

    expect(answer.entries).toEqual([checks("good", { passed: many.slice(50, 150) })]);
    expect(answer.refused).toBe(3);
  });

  test("a request that is none is not read", () => {
    const tooMany = Array.from({ length: maxSentEntries + 1 }, (_, index) => phrase(`${index}`));

    expect(parseProgressRequest("no JSON")).toBeUndefined();
    expect(parseProgressRequest(JSON.stringify({ entries: [] }))).toBeUndefined();
    expect(parseProgressRequest(JSON.stringify({ since: 0, entries: tooMany }))).toBeUndefined();
  });

  test("a full account takes no new entries, but those that it holds still change", () => {
    const names = Array.from({ length: maxHeldEntries }, (_, index) => `phrase-${index}`);
    const full: AccountProgress = {
      version: 1,
      entries: new Map(names.map((name) => [`phrase:${name}`, phrase(name)])),
      others: new Map(),
    };

    const { answer } = send(full, [phrase("new"), phrase("phrase-0", { isHeard: true })]);

    expect(answer).toEqual({
      version: 2,
      entries: [phrase("phrase-0", { isHeard: true })],
      others: [],
      refused: 1,
      isFull: true,
    });
  });

  test("entries that this server cannot read are kept as they are", () => {
    const newer = { kind: "from a newer server", id: "x", more: [1] };
    const held = { version: 3, ...parseHeldProgress(JSON.stringify([newer, phrase("hello")])) };

    const { account } = send(held, [phrase("hello", { isHeard: true })]);

    expect([...account.others.values()]).toEqual([newer]);
  });
});
