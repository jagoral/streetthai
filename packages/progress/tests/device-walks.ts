import { array, assert, boolean, constantFrom, integer, oneof, property, record } from "fast-check";
import { expect } from "vitest";
import {
  checkResults,
  emptyAccount,
  exchangeProgress,
  isConfirmed,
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
  type HeldEntry,
  type ProgressRequest,
} from "../index.ts";

export const today = "2026-12-27";

export const phraseEntry = (id: string, isBuilt = false) => ({
  kind: "phrase" as const,
  id,
  isHeard: true,
  isBuilt,
  isStarted: false,
  openedOn: today,
  turn: 1,
});
export const heard = (id: string, isBuilt?: boolean): DeviceFact => phraseEntry(id, isBuilt);

/** The server as the device meets it: over JSON, and by its real rules. */
export class ProgressServer {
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

export const exchange = (server: ProgressServer, device: DeviceRecord) => {
  const request = nextRequest(device);
  return receiveAnswer(device, request.entries, server.answer(request), today);
};

export const reopened = (device: DeviceRecord) =>
  parseDeviceRecord(writeDeviceRecord(device)) ?? newDeviceRecord("lost");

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
    kind: constantFrom("checks" as const),
    id: ids,
    before: array(
      record({ steps: constantFrom(1 as const, 2 as const), day: constantFrom("2026-12-20") }),
      { maxLength: 1 },
    ),
    unsaid: array(days, { maxLength: 1 }),
    passed: array(days, { maxLength: 2 }),
    unsure: array(days, { maxLength: 1 }),
    failed: array(days, { maxLength: 1 }),
  }),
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

/** What a newer version of the app does here: it notes an entry that this version cannot read. */
export const notedByNewer = (device: DeviceRecord, entry: Readonly<Record<string, unknown>>) => {
  const { entries, waiting, ...rest } = JSON.parse(writeDeviceRecord(device));
  const name = `${String(entry["kind"])}:${String(entry["id"])}`;
  const others = entries.filter(
    (one: Readonly<Record<string, unknown>>) => one["id"] !== entry["id"],
  );
  return JSON.stringify({ ...rest, entries: [...others, entry], waiting: [...waiting, name] });
};

/** A fact that is noted again after a restart is not new, whatever the order of its fields. */
export function noteTwice(numRuns: number): void {
  assert(
    property(array(facts, { maxLength: 12, size: "max" }), (noted) => {
      const server = new ProgressServer();
      const lasting = noted.filter(({ kind }) => kind !== "choice");
      const first = noteFacts(newDeviceRecord("phone"), lasting.map(turned), today);
      const before = reopened(exchange(server, first));

      expect(noteFacts(before, lasting, today)).toBe(before);
      expect(noteFacts(before, lasting.map(turned), today)).toBe(before);
      const { version } = server.account;
      server.answer(nextRequest(first));
      expect(server.account.version).toBe(version);
    }),
    { seed: 80, numRuns },
  );
}

const checksIn = (entry: DeviceFact | HeldEntry): readonly string[] =>
  entry.kind === "checks"
    ? checkResults.flatMap((result) => entry[result].map((day) => `${entry.id} ${result} ${day}`))
    : [];

/** Two devices end with the same progress, and nothing that one of them noted is missing. */
export function endAlike(numRuns: number): void {
  assert(
    property(steps, (walk) => {
      const server = new ProgressServer();
      const devices: [DeviceRecord, DeviceRecord] = [
        newDeviceRecord("phone"),
        newDeviceRecord("laptop"),
      ];
      const noted: string[] = [];
      const made: string[] = [];
      for (const { who, what } of walk) {
        const device = devices[who];
        if (what === "exchange") devices[who] = exchange(server, device);
        else if (what === "lost answer") server.answer(nextRequest(device));
        else if (what === "reopen") devices[who] = reopened(device);
        else if (typeof what === "object") {
          devices[who] = noteFacts(device, [what], today);
          if (what.kind === "phrase" && what.isHeard) noted.push(what.id);
          made.push(...checksIn(what));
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
      const checksNow = [...server.account.entries.values()].flatMap(checksIn);
      expect(checksNow.toSorted()).toEqual([...new Set(made)].toSorted());
    }),
    { seed: 77, numRuns },
  );
}

/** What is confirmed is in the account, at every moment. */
export function confirmOnlyStored(numRuns: number): void {
  assert(
    property(steps, (walk) => {
      const server = new ProgressServer();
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
    { seed: 78, numRuns },
  );
}

/** Whatever a newer version noted is never lost while older ones write. */
export function keepWhatNewerNoted(numRuns: number): void {
  assert(
    property(steps, array(integer({ min: 0, max: 29 }), { maxLength: 4 }), (walk, moments) => {
      const server = new ProgressServer();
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
    { seed: 79, numRuns },
  );
}
