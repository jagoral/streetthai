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

const heard = (id: string, isBuilt = false): DeviceFact => ({
  kind: "phrase",
  id,
  isHeard: true,
  isBuilt,
  isStarted: false,
  openedOn: today,
  turn: 1,
});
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
  record({ kind: constantFrom("choice" as const), id: ids, value: constantFrom("a", "b") }),
);
const steps = array(
  record({
    who: constantFrom(0 as const, 1 as const),
    what: oneof(facts, constantFrom("exchange", "lost answer", "reopen")),
  }),
  { maxLength: 30, size: "max" },
);

describe("two devices of one account", () => {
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
    server.account = { version: 1, entries: held.entries, others: [] };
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
    server.account = { version: 1, entries: held.entries, others: [] };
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

  test("an entry from a newer server is left out alone, and a broken record counts as none", () => {
    const answer = {
      version: 3,
      entries: [
        { kind: "newer", id: "x" },
        { kind: "mark", id: "sounds" },
      ],
      refused: 0,
      isFull: false,
    };

    expect(parseProgressAnswer(JSON.stringify(answer))?.entries).toEqual([
      { kind: "mark", id: "sounds" },
    ]);
    expect(parseProgressAnswer("<html>")).toBeUndefined();
    expect(parseDeviceRecord(null)).toBeUndefined();
    expect(parseDeviceRecord("{}")).toBeUndefined();
  });
});
