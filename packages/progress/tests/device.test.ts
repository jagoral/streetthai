import { array, assert, boolean, constantFrom, integer, oneof, property, record } from "fast-check";
import { describe, expect, test } from "vitest";
import {
  emptyAccount,
  exchangeProgress,
  isConfirmed,
  maxHeldEntries,
  maxSentBytes,
  maxSentEntries,
  newDeviceRecord,
  nextRequest,
  noteFacts,
  parseDeviceRecord,
  parseHeldProgress,
  parseProgressAnswer,
  parseProgressRequest,
  receiveAnswer,
  writeDeviceRecord,
  type AccountProgress,
  type DeviceFact,
  type DeviceRecord,
  type ProgressRequest,
} from "../index.ts";

const today = "2026-12-27";

const phraseEntry = (id: string, isBuilt = false) => ({
  kind: "phrase" as const,
  id,
  isHeard: true,
  isBuilt,
  isStarted: false,
  openedOn: today,
  turn: 1,
});
const heard = (id: string, isBuilt?: boolean): DeviceFact => phraseEntry(id, isBuilt);
const politeWord = (value: string): DeviceFact => ({ kind: "choice", id: "polite-word", value });

/** The server as the device meets it: over JSON, and by its real rules. */
class Server {
  account: AccountProgress = emptyAccount;

  answer(request: ProgressRequest) {
    const read = parseProgressRequest(JSON.stringify(request));
    if (read === undefined) throw new RangeError("the server cannot read the request");
    const { account, answer } = exchangeProgress(this.account, read, today);
    this.account = account;
    const received = parseProgressAnswer(JSON.stringify(answer));
    if (received === undefined) throw new RangeError("the device cannot read the answer");
    return received;
  }
}

const exchange = (server: Server, device: DeviceRecord) => {
  const request = nextRequest(device);
  return receiveAnswer(device, request.entries, server.answer(request), today);
};

const reopened = (device: DeviceRecord) =>
  parseDeviceRecord(writeDeviceRecord(device)) ?? newDeviceRecord("lost");

const choicesOf = ({ entries }: DeviceRecord | AccountProgress) =>
  [...entries.values()].flatMap((entry) => (entry.kind === "choice" ? entry.value : []));

const ids = constantFrom("one", "two");
const days = constantFrom("2026-12-25", "2026-12-26", today);
const facts = oneof(
  record({
    kind: constantFrom("phrase" as const),
    id: ids,
    isHeard: boolean(),
    isBuilt: boolean(),
    isStarted: boolean(),
    openedOn: days,
    turn: integer({ min: 0, max: 3 }),
  }),
  record({
    kind: constantFrom("line" as const),
    id: ids,
    days: array(days, { maxLength: 3 }),
    before: array(record({ area: ids, count: integer({ min: 0, max: 3 }), last: days }), {
      maxLength: 1,
    }),
  }),
  record({ kind: constantFrom("mark" as const), id: ids }),
  record({
    kind: constantFrom("save" as const),
    id: ids,
    phraseId: constantFrom("hello"),
    savedAt: constantFrom("2026-12-26T08:00:00.000Z"),
    isRemoved: boolean(),
  }),
  record({
    kind: constantFrom("offer" as const),
    day: days,
    area: ids,
    lines: array(ids, { maxLength: 2 }),
    until: ids,
    passed: array(ids, { maxLength: 2 }),
  }),
  record({ kind: constantFrom("choice" as const), id: ids, value: constantFrom("a", "b") }),
);
const steps = array(
  record({
    who: constantFrom(0 as const, 1 as const),
    what: oneof(facts, constantFrom("exchange", "lost answer", "reopen")),
  }),
  { maxLength: 30, size: "max" },
);

/** The same fact with its fields in the opposite order. */
const turned = <Fact extends DeviceFact>(fact: Fact): Fact => ({
  ...Object.fromEntries(Object.entries(fact).toReversed()),
  ...fact,
});

describe("two devices of one account", () => {
  test("a fact that is noted again after a restart is not new, whatever the order of its fields", () => {
    assert(
      property(array(facts, { maxLength: 12, size: "max" }), (noted) => {
        const server = new Server();
        const lasting = noted.filter(({ kind }) => kind !== "choice");
        const first = noteFacts(newDeviceRecord("phone"), lasting.map(turned), today);
        const before = reopened(exchange(server, first));

        expect(noteFacts(before, lasting, today)).toBe(before);
        expect(noteFacts(before, lasting.map(turned), today)).toBe(before);
        const { version } = server.account;
        server.answer(nextRequest(first));
        expect(server.account.version).toBe(version);
      }),
      { seed: 80, numRuns: 1_000 },
    );
  });

  test("end with the same progress, and nothing that one of them noted is missing", () => {
    assert(
      property(steps, (walk) => {
        const server = new Server();
        const devices: [DeviceRecord, DeviceRecord] = [
          newDeviceRecord("phone"),
          newDeviceRecord("laptop"),
        ];
        const noted: string[] = [];
        for (const { who, what } of walk) {
          const device = devices[who];
          if (what === "exchange") devices[who] = exchange(server, device);
          else if (what === "lost answer") server.answer(nextRequest(device));
          else if (what === "reopen") devices[who] = reopened(device);
          else if (typeof what === "object") {
            devices[who] = noteFacts(device, [what], today);
            if (what.kind === "phrase" && what.isHeard) noted.push(what.id);
          }
        }
        for (const who of [0, 1, 0, 1] as const) devices[who] = exchange(server, devices[who]);

        const [phone, laptop] = devices.map(({ entries }) =>
          JSON.stringify([...entries].toSorted(([one], [other]) => (one < other ? -1 : 1))),
        );
        expect(phone).toBe(laptop);
        expect(devices.map(isConfirmed)).toEqual([true, true]);
        const heardNow = [...server.account.entries.values()].flatMap((entry) =>
          entry.kind === "phrase" && entry.isHeard ? entry.id : [],
        );
        expect(heardNow).toEqual(expect.arrayContaining(noted));
      }),
      { seed: 77, numRuns: 2_000 },
    );
  });

  test("what is confirmed is in the account, at every moment", () => {
    assert(
      property(steps, (walk) => {
        const server = new Server();
        let device = newDeviceRecord("phone");
        for (const { who, what } of walk) {
          if (typeof what === "object" && who === 0) device = noteFacts(device, [what], today);
          else if (what === "exchange") device = exchange(server, device);
          else if (what === "lost answer") server.answer(nextRequest(device));
          const names = isConfirmed(device) ? [...device.entries] : [];
          for (const [name, entry] of names) {
            expect(server.account.entries.get(name)).toEqual(entry);
          }
        }
      }),
      { seed: 78, numRuns: 1_000 },
    );
  });
});

/** What a newer version of the app does here: it notes an entry that this version cannot read. */
const notedByNewer = (device: DeviceRecord, entry: Readonly<Record<string, unknown>>) => {
  const { entries, waiting, ...rest } = JSON.parse(writeDeviceRecord(device));
  const name = `${String(entry["kind"])}:${String(entry["id"])}`;
  const others = entries.filter(
    (one: Readonly<Record<string, unknown>>) => one["id"] !== entry["id"],
  );
  return JSON.stringify({ ...rest, entries: [...others, entry], waiting: [...waiting, name] });
};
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
    const server = new Server();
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
    const server = new Server();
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
    const server = new Server();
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
    assert(
      property(steps, array(integer({ min: 0, max: 29 }), { maxLength: 4 }), (walk, moments) => {
        const server = new Server();
        server.account = {
          version: 1,
          entries: new Map(),
          others: new Map<string, unknown>([
            ["star:far", { kind: "star", id: "far" }],
            ["phrase:one", { ...phraseEntry("one"), isLoved: true }],
          ]),
        };
        let device = newDeviceRecord("phone");
        const stars: string[] = [];
        let isOneNoted = false;
        let isOneBuilt = false;
        for (const [at, { what }] of walk.entries()) {
          if (moments.includes(at)) {
            stars.push(`star-${at}`);
            const text = notedByNewer(device, { kind: "star", id: `star-${at}` });
            device = parseDeviceRecord(text) ?? newDeviceRecord("lost");
          }
          if (typeof what === "object") {
            device = noteFacts(device, [what], today);
            if (what.kind === "phrase" && what.id === "one") {
              isOneNoted = true;
              isOneBuilt ||= what.isBuilt;
            }
          } else if (what === "exchange") device = exchange(server, device);
          else if (what === "lost answer") server.answer(nextRequest(device));
          else device = reopened(device);
        }
        device = reopened(exchange(server, exchange(server, device)));

        const { entries, waiting } = JSON.parse(writeDeviceRecord(device));
        for (const id of stars) {
          expect(entries).toContainEqual({ kind: "star", id });
          expect(waiting).toContain(`star:${id}`);
        }
        expect(entries).toContainEqual({ kind: "star", id: "far" });
        expect(isConfirmed(device)).toBe(stars.length === 0 && !isOneNoted);
        const one = device.entries.get("phrase:one") ?? { isBuilt: isOneBuilt };
        expect(one).toMatchObject({ isBuilt: isOneBuilt });
      }),
      { seed: 79, numRuns: 1_000 },
    );
  });
});

describe("one device", () => {
  test("what changes while a request is on its way still waits after the answer", () => {
    const server = new Server();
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
    const server = new Server();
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
    const server = new Server();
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
    expect(isConfirmed(exchange(new Server(), empty))).toBe(true);
  });

  test("entries that a full account refuses go on waiting, behind the others", () => {
    const names = Array.from({ length: maxHeldEntries }, (_, index) => `old-${index}`);
    const server = new Server();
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
    const server = new Server();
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
    const server = new Server();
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
