import { array, assert, boolean, constantFrom, property, record } from "fast-check";
import { describe, expect, test } from "vitest";
import {
  exchangeProgress,
  isConfirmed,
  knownSaves,
  markSavesShown,
  markShown,
  maxHeldEntries,
  maxSentBytes,
  maxSentEntries,
  newDeviceRecord,
  nextRequest,
  noteFacts,
  noteSaves,
  parseDeviceRecord,
  parseHeldProgress,
  parseProgressAnswer,
  parseProgressRequest,
  receiveAnswer,
  receiveSaves,
  savesToShow,
  settleSaves,
  toShow,
  writeDeviceRecord,
  type AccountProgress,
  type AccountSave,
  type BankPhrase,
  type DeviceFact,
  type DeviceRecord,
  type KnownSave,
} from "../index.ts";
import {
  confirmOnlyStored,
  endAlike,
  exchange,
  heard,
  keepWhatNewerNoted,
  notedByNewer,
  noteTwice,
  phraseEntry,
  ProgressServer,
  reopened,
  today,
} from "./device-walks.ts";

const politeWord = (value: string): DeviceFact => ({ kind: "choice", id: "polite-word", value });
const choicesOf = ({ entries }: DeviceRecord | AccountProgress) =>
  [...entries.values()].flatMap((entry) => (entry.kind === "choice" ? entry.value : []));

describe("two devices of one account", () => {
  test("a fact that is noted again after a restart is not new, whatever the order of its fields", () => {
    expect(() => noteTwice(100)).not.toThrow();
  });

  test("end with the same progress, and nothing that one of them noted is missing", () => {
    expect(() => endAlike(200)).not.toThrow();
  });

  test("what is confirmed is in the account, at every moment", () => {
    expect(() => confirmOnlyStored(200)).not.toThrow();
  });
});

const star = { kind: "star", id: "hello" };
const newerPhrase = { ...heard("hello"), isLoved: true };

const answerWith = (entry: unknown) => {
  const answer = parseProgressAnswer(
    JSON.stringify({ version: 7, entries: [entry], others: [], refused: 0, isFull: false }),
  );
  if (answer === undefined) throw new RangeError("no answer");
  return answer;
};

describe("an older version of the app beside a newer one", () => {
  test.each([
    ["a new kind", star],
    ["a new field of a kind that it knows", newerPhrase],
  ])("%s that waits stays in the record, and the area is not confirmed", (_, entry) => {
    const server = new ProgressServer();
    const text = notedByNewer(newDeviceRecord("phone"), entry);
    const older = parseDeviceRecord(text) ?? newDeviceRecord("lost");

    const after = exchange(server, noteFacts(older, [heard("hello"), heard("bye")], today));

    expect(isConfirmed(after)).toBe(false);
    expect(JSON.parse(writeDeviceRecord(after)).entries).toContainEqual(entry);
    expect(server.account.entries.has("phrase:bye")).toBe(true);
  });

  test.each([
    ["a new kind", star],
    ["a new field of a kind that it knows", newerPhrase],
  ])("%s that the server answers is kept for the version that can read it", (_, entry) => {
    const device = receiveAnswer(newDeviceRecord("phone"), [], answerWith(entry), today);

    expect(JSON.parse(writeDeviceRecord(reopened(device))).entries).toEqual([entry]);
    expect(isConfirmed(device)).toBe(true);
  });

  test("what is noted beside an entry that it cannot read makes the area unconfirmed", () => {
    const device = receiveAnswer(newDeviceRecord("phone"), [], answerWith(newerPhrase), today);

    const after = noteFacts(device, [heard("hello", true)], today);

    expect(isConfirmed(device)).toBe(true);
    expect(isConfirmed(after)).toBe(false);
    expect(noteFacts(after, [heard("hello", true)], today)).toBe(after);
  });

  test("an answer never replaces what waits here, whichever of the two it cannot read", () => {
    const text = notedByNewer(newDeviceRecord("phone"), newerPhrase);
    const unread = parseDeviceRecord(text) ?? newDeviceRecord("lost");
    const read = noteFacts(newDeviceRecord("phone"), [heard("hello", true)], today);

    const one = receiveAnswer(unread, [], answerWith(phraseEntry("hello")), today);
    const other = receiveAnswer(read, [], answerWith(newerPhrase), today);

    expect([...one.others.values()]).toEqual([newerPhrase]);
    expect(one.entries.size).toBe(0);
    expect(other.entries.get("phrase:hello")).toMatchObject({ isBuilt: true });
    expect([one, other].map(isConfirmed)).toEqual([false, false]);
  });

  test("an entry that a rolled-back server refuses goes on waiting, although it names what it holds", () => {
    const server = new ProgressServer();
    server.account = {
      version: 1,
      entries: new Map(),
      others: new Map([["phrase:hello", newerPhrase]]),
    };
    const device = noteFacts(newDeviceRecord("phone"), [heard("hello", true)], today);

    const after = exchange(server, exchange(server, device));

    expect(isConfirmed(after)).toBe(false);
    expect(after.waiting).toEqual(["phrase:hello"]);
    expect(after.entries.get("phrase:hello")).toMatchObject({ isBuilt: true });
  });

  test("it also waits in an app that can read what the server cannot", () => {
    const device = noteFacts(newDeviceRecord("phone"), [heard("hello", true)], today);
    const { entries } = nextRequest(device);
    const answer = parseProgressAnswer(
      JSON.stringify({
        version: 1,
        entries: [],
        others: [phraseEntry("hello")],
        refused: 1,
        isFull: false,
      }),
    );
    if (answer === undefined) throw new RangeError("no answer");

    const after = receiveAnswer(device, entries, answer, today);

    expect(after.waiting).toEqual(["phrase:hello"]);
    expect(after.entries.get("phrase:hello")).toMatchObject({ isBuilt: true });
  });

  test("what a newer server took no longer waits, also when this version cannot read the result", () => {
    const device = noteFacts(newDeviceRecord("phone"), [heard("hello")], today);

    const after = receiveAnswer(
      device,
      nextRequest(device).entries,
      answerWith(newerPhrase),
      today,
    );

    expect(isConfirmed(after)).toBe(true);
    expect([...after.others.values()]).toEqual([newerPhrase]);
  });

  test("a new field that an older server does not know is refused and waits", () => {
    const server = new ProgressServer();
    const request = parseProgressRequest(JSON.stringify({ since: null, entries: [newerPhrase] }));

    expect(request?.unreadable).toBe(1);
    expect(server.account.entries.size).toBe(0);
  });

  test("an older server does not write beside an entry that it cannot read", () => {
    const { account, answer } = exchangeProgress(
      { version: 1, ...parseHeldProgress(JSON.stringify([newerPhrase])) },
      { since: 1, entries: [{ kind: "mark", id: "sounds" }, phraseEntry("hello")], unreadable: 0 },
      today,
    );

    expect([...account.others.values()]).toEqual([newerPhrase]);
    expect([...account.entries.keys()]).toEqual(["mark:sounds"]);
    expect(answer.refused).toBe(1);
  });

  test("whatever a newer version noted is never lost while older ones write", () => {
    expect(() => keepWhatNewerNoted(100)).not.toThrow();
  });
});

describe("one device", () => {
  test("what changes while a request is on its way still waits after the answer", () => {
    const server = new ProgressServer();
    const before = noteFacts(newDeviceRecord("phone"), [politeWord("ka")], today);
    const request = nextRequest(before);
    const answer = server.answer(request);
    const changed = noteFacts(before, [politeWord("krap")], today);

    const after = receiveAnswer(changed, request.entries, answer, today);

    expect(isConfirmed(after)).toBe(false);
    expect(choicesOf(after)).toEqual(["krap"]);
    expect(choicesOf(exchange(server, after))).toEqual(["krap"]);
    expect(choicesOf(server.account)).toEqual(["krap"]);
  });

  test("a mark that becomes true while a request is on its way is not lost with the answer", () => {
    const server = new ProgressServer();
    const before = noteFacts(newDeviceRecord("phone"), [heard("hello")], today);
    const request = nextRequest(before);
    const answer = server.answer(request);

    const after = receiveAnswer(
      noteFacts(before, [heard("hello", true)], today),
      request.entries,
      answer,
      today,
    );

    expect(exchange(server, after).entries.get("phrase:hello")).toMatchObject({ isBuilt: true });
    expect(server.account.entries.get("phrase:hello")).toMatchObject({ isBuilt: true });
  });

  test("the choice in the account wins over the one that was made here without it", () => {
    const server = new ProgressServer();
    exchange(server, noteFacts(newDeviceRecord("laptop"), [politeWord("ka")], today));

    const phone = exchange(
      server,
      noteFacts(newDeviceRecord("phone"), [politeWord("krap")], today),
    );

    expect(choicesOf(phone)).toEqual(["ka"]);
  });

  test("what the stores no longer hold is not removed, and what they still hold is not new", () => {
    const device = noteFacts(newDeviceRecord("phone"), [heard("hello")], today);

    expect(noteFacts(device, [], today)).toBe(device);
    expect(noteFacts(device, [heard("hello")], today)).toBe(device);
  });

  test("before the first answer nothing counts as confirmed, not even an empty record", () => {
    const empty = newDeviceRecord("phone");

    expect(isConfirmed(empty)).toBe(false);
    expect(isConfirmed(exchange(new ProgressServer(), empty))).toBe(true);
  });

  test("entries that a full account refuses go on waiting, behind the others", () => {
    const names = Array.from({ length: maxHeldEntries }, (_, index) => `old-${index}`);
    const server = new ProgressServer();
    const held = noteFacts(
      newDeviceRecord("other"),
      names.map((name) => heard(name)),
      today,
    );
    server.account = { version: 1, entries: held.entries, others: new Map() };
    const device = noteFacts(newDeviceRecord("phone"), [heard("new"), heard("old-1")], today);

    const after = exchange(server, device);

    expect(after.waiting).toEqual(["phrase:new"]);
    expect(after.entries.has("phrase:new")).toBe(true);
  });

  test("a request full of refused entries does not hold up the next one", () => {
    const names = Array.from({ length: maxHeldEntries }, (_, index) => `old-${index}`);
    const server = new ProgressServer();
    const held = noteFacts(
      newDeviceRecord("other"),
      names.map((name) => heard(name)),
      today,
    );
    server.account = { version: 1, entries: held.entries, others: new Map() };
    const refused = Array.from({ length: maxSentEntries }, (_, index) => heard(`new-${index}`));
    const device = noteFacts(newDeviceRecord("phone"), [...refused, heard("old-1", true)], today);

    const after = exchange(server, exchange(server, device));

    expect(after.waiting).not.toContain("phrase:old-1");
    expect(server.account.entries.get("phrase:old-1")).toMatchObject({ isBuilt: true });
  });

  test("a request stays within what the server takes, and the rest follows", () => {
    const many = Array.from({ length: maxSentEntries + 20 }, (_, index) => `phrase-${index}`);
    const long = Array.from({ length: 400 }, (_, index) => heard(`${"ก".repeat(90)}${index}`));
    const server = new ProgressServer();
    let device = noteFacts(
      newDeviceRecord("phone"),
      [...many.map((name) => heard(name)), ...long],
      today,
    );
    let rounds = 0;
    while (!isConfirmed(device) && rounds < 10) {
      const text = JSON.stringify(nextRequest(device).entries);
      expect(encodeURIComponent(text).replaceAll(/%[0-9A-F]{2}/g, "x").length).toBeLessThanOrEqual(
        maxSentBytes + 2,
      );
      device = exchange(server, device);
      rounds += 1;
    }

    expect(server.account.entries.size).toBe(many.length + long.length);
  });

  test("a broken answer and a broken record count as none", () => {
    expect(parseProgressAnswer("<html>")).toBeUndefined();
    expect(parseDeviceRecord(null)).toBeUndefined();
    expect(parseDeviceRecord("{}")).toBeUndefined();
  });
});

const onceEach = <One extends Readonly<Record<"id", string>>>(list: readonly One[]) => [
  ...new Map(list.map((one) => [one.id, one])).values(),
];
const counter = () => {
  let last = 0;
  return () => `new-${(last += 1)}`;
};
const answerWithSaves = (saves: readonly AccountSave[]) => {
  const entries = saves.map((save) => ({ kind: "save", ...save }));
  const answer = { version: 1, entries, others: [], refused: 0, isFull: false };
  const read = parseProgressAnswer(JSON.stringify(answer));
  if (read === undefined) throw new RangeError("the device cannot read the answer");
  return read;
};

describe("the saves in the record", () => {
  const ids = constantFrom("one", "two");
  const times = constantFrom("2026-12-25T08:00:00.000Z", "2026-12-26T08:00:00.000Z");
  const phrases = constantFrom("hello", "thanks");
  const banks = array(record({ id: phrases, savedAt: times, isRemoved: boolean() }), {
    maxLength: 2,
  });
  const answers = array(
    record({ id: ids, phraseId: phrases, savedAt: times, isRemoved: boolean() }),
    { maxLength: 3 },
  );
  const look = record({ bank: banks, answer: answers, isMarked: boolean() });
  test("go through the same states as the rules that the model speaks of, also over a restart", () => {
    assert(
      property(array(look, { maxLength: 6 }), (looks) => {
        const [idOfRule, idOfRecord] = [counter(), counter()];
        const placeOf = new Map<string, AccountSave>();
        let known: readonly KnownSave[] = [];
        let device = newDeviceRecord("phone");
        for (const { bank: read, answer: said, isMarked } of looks) {
          const bank: readonly BankPhrase[] = onceEach(read);
          const saves = onceEach(said).map((save) => {
            const first = placeOf.get(save.id) ?? save;
            placeOf.set(save.id, first);
            return { ...first, isRemoved: save.isRemoved };
          });
          known = receiveSaves(settleSaves(known, bank, idOfRule), saves);
          device = reopened(
            receiveAnswer(
              noteSaves(device, bank, idOfRecord, today),
              [],
              answerWithSaves(saves),
              today,
            ),
          );
          expect(knownSaves(device)).toEqual(known);
          expect(savesToShow(device, bank)).toEqual(toShow(known, bank));
          if (!isMarked) continue;
          known = markShown(known);
          device = reopened(markSavesShown(device));
          expect(knownSaves(device)).toEqual(known);
        }
      }),
      { seed: 79, numRuns: 300 },
    );
  });

  test("a save and its removal wait until the account has them, and what is known waits no more", () => {
    const server = new ProgressServer();
    const saved = { id: "hello", savedAt: "2026-12-26T08:00:00.000Z", isRemoved: false };
    const newId = counter();
    const first = noteSaves(newDeviceRecord("phone"), [saved], newId, today);
    expect(isConfirmed(first)).toBe(false);
    const after = markSavesShown(exchange(server, first));
    expect(isConfirmed(after)).toBe(true);
    expect(noteSaves(after, [saved], newId, today)).toEqual(after);

    const removed = noteSaves(after, [{ ...saved, isRemoved: true }], newId, today);
    expect(isConfirmed(removed)).toBe(false);
    exchange(server, removed);
    expect(server.account.entries.get("save:new-1")).toMatchObject({ isRemoved: true });
  });
});
