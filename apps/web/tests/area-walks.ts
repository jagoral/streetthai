import {
  checkResults,
  isConfirmed,
  newDeviceRecord,
  nextRequest,
  noteFacts,
  parseDeviceRecord,
  parseProgressAnswer,
  receiveAnswer,
  writeDeviceRecord,
  type DeviceRecord,
} from "@streetthai/progress";
import { array, assert, constantFrom, property, record } from "fast-check";
import { expect } from "vitest";
import { politeWordKey } from "../src/db/learner-voice-store.ts";
import { createMissedStore } from "../src/features/answer-drill/missed-store.ts";
import { keptLines, lineChecksKey } from "../src/features/daily-talk/kept-lines.ts";
import { createLineMemory } from "../src/features/daily-talk/line-memory.ts";
import { createTalksDone } from "../src/features/daily-talk/talks-done.ts";
import { talkedKey } from "../src/features/conversation/conversation-store.ts";
import { createMetDaysStore } from "../src/features/old-lines/met-days.ts";
import { createSoundsMark } from "../src/features/sounds/sounds-mark.ts";
import { createPlaceStore } from "../src/features/topics/places.ts";
import { readFacts, writeStores } from "../src/sync/area-stores.ts";
import { mapStorage } from "./map-storage.ts";
import { asNewerReads, asOlderReads, withoutTalks } from "./older-version.ts";
import { ProgressServer } from "./progress-server.ts";

export const today = "2026-12-25";

/** One area with the real stores of the app. */
export class Device {
  readonly local = new Map<string, string>();
  readonly storage = mapStorage(this.local);
  #record: string;
  #day = 25;

  constructor(name: string) {
    this.#record = writeDeviceRecord(newDeviceRecord(name));
  }

  get today() {
    return `2026-12-${String(this.#day).padStart(2, "0")}`;
  }

  get record(): DeviceRecord {
    return parseDeviceRecord(this.#record) ?? newDeviceRecord("lost");
  }

  sleep() {
    this.#day += 1;
  }

  setClockBack(days: number) {
    this.#day -= days;
  }

  /** The stores as a start of the app opens them. */
  app() {
    const openStorage = () => this.storage;
    const now = () => new Date(2026, 11, this.#day, 12);
    const metDays = createMetDaysStore(openStorage, { now });
    const places = createPlaceStore(openStorage, metDays);
    const answers = createMissedStore(openStorage);
    const lines = createLineMemory(openStorage, metDays);
    const talks = createTalksDone(openStorage);
    return { answers, lines, metDays, places, sounds: createSoundsMark(openStorage), talks };
  }

  note(): DeviceRecord {
    const kept = this.record;
    return noteFacts(kept, readFacts(this.storage, kept, this.today), this.today);
  }

  exchange(server: ProgressServer, meanwhile = () => {}) {
    const noted = this.note();
    const request = nextRequest(noted);
    this.#record = writeDeviceRecord(noted);
    const answer = server.answer(request, this.today);
    meanwhile();
    const next = receiveAnswer(this.note(), request.entries, answer, this.today);
    writeStores(this.storage, next, this.today);
    this.#record = writeDeviceRecord(next);
  }

  exchangeInTabFromBeforeChecks(server: ProgressServer) {
    const storage = withoutTalks(this.storage);
    const kept = parseDeviceRecord(asOlderReads(this.#record)) ?? newDeviceRecord("lost");
    const noted = noteFacts(kept, readFacts(storage, kept, this.today), this.today);
    const request = nextRequest(noted);
    const answer = parseProgressAnswer(asOlderReads(server.answerText(request, this.today)));
    if (answer === undefined) throw new RangeError("no answer");
    const next = receiveAnswer(noted, request.entries, answer, this.today);
    writeStores(storage, next, this.today);
    this.#record = asNewerReads(writeDeviceRecord(next));
  }

  checks(): readonly string[] {
    return [...keptLines(this.storage.getItem(lineChecksKey))]
      .flatMap(([id, line]) =>
        checkResults.flatMap((result) => line[result].map((day) => `${id} ${result} ${day}`)),
      )
      .toSorted();
  }

  view() {
    const { answers, lines, metDays, places, sounds, talks } = this.app();
    const known = lines.read();
    const { opened, unheard = [], recent, built = [], started = [] } = places.read();
    return {
      opened: opened.toSorted(),
      unheard: unheard.toSorted(),
      recent,
      built: built.toSorted(),
      started: started.toSorted(),
      lines: [...metDays.read().keys()].toSorted(),
      missed: [...metDays.missed()].toSorted(),
      offer: metDays.offer(),
      answers: answers
        .read()
        .map((answer) => answer.join())
        .toSorted(),
      sounds: sounds.isSet(),
      talked: this.local.has(talkedKey),
      checks: this.checks(),
      known: allIds.map((id) => known.knownLine(id)),
      due: known.due(),
      nextEvening: talks.nextEvening(),
      talksHeld: [...talks.talksHeld()].toSorted(),
      word: this.local.get(politeWordKey)?.replace("*", ""),
    };
  }
}

const allIds = ["hello", "thank-you", "how-much", "not-spicy"] as const;
const ids = constantFrom(...allIds);
const steps = array(
  record({
    who: constantFrom(0 as const, 1 as const),
    what: constantFrom(
      "pass",
      "pass",
      "not talk here",
      "be unsure",
      "fail",
      "finish the evening",
      "finish a talk",
      "open",
      "meet",
      "build",
      "start",
      "miss",
      "remember",
      "mishear",
      "understand",
      "sounds",
      "talk",
      "krap",
      "ka",
      "offer",
      "empty offer",
      "move the end",
      "move the end",
      "sleep",
      "exchange",
      "exchange",
    ),
    id: ids,
  }),
  { maxLength: 40, size: "max" },
);

/** With the sign that stands between the two parts of its name. */
const meaning = "At 9:30, please.";

/** Only a phrase that was heard comes back. */
const onlyWithOld: ReadonlySet<string> = new Set(["miss", "remember", "offer"]);

export function act(device: Device, what: string, id: string) {
  const { answers, lines, metDays, places, sounds, talks } = device.app();
  const acts: Readonly<Record<string, () => void>> = {
    pass: () => lines.record(id, "passed"),
    "not talk here": () => lines.record(id, "unsaid"),
    "be unsure": () => lines.record(id, "unsure"),
    fail: () => lines.record(id, "failed"),
    "finish the evening": () => talks.finishEvening(talks.nextEvening()),
    "finish a talk": () => talks.finishTalk(id),
    open: () => places.open({ id }),
    meet: () => places.meet({ id }),
    build: () => places.build({ id }),
    start: () => places.start({ id }),
    miss: () => metDays.miss(id, true),
    remember: () => metDays.repeat(id),
    mishear: () => answers.record(id, meaning, false),
    understand: () => answers.record(id, meaning, true),
    sounds: () => sounds.set(),
    talk: () => device.storage.setItem(talkedKey, "lines"),
    krap: () => device.storage.setItem(politeWordKey, "krap"),
    ka: () => device.storage.setItem(politeWordKey, "ka*"),
    offer: () =>
      metDays.keepOffer({ day: metDays.today(), lines: [id], passed: [], until: "hello" }),
    "empty offer": () =>
      metDays.keepOffer({ day: metDays.today(), lines: [], passed: [], until: "thank-you" }),
    "move the end": () => {
      if (metDays.offer()?.until !== id) metDays.moveEnd(id);
    },
    sleep: () => device.sleep(),
  };
  const { opened, unheard = [] } = places.read();
  const isOld = opened.includes(id) && !unheard.includes(id);
  if (isOld || !onlyWithOld.has(what)) acts[what]?.();
}

/** Two devices with the real stores end alike, and lose nothing that one of them learned. */
export function walkTwoAreas(numRuns: number, seed = 77): void {
  assert(
    property(steps, (walk) => {
      const server = new ProgressServer();
      const devices = [new Device("phone"), new Device("laptop")] as const;
      const heard = new Set<string>();
      const made = new Set<string>();
      let evenings = 1;
      for (const { who, what, id } of walk) {
        if (what === "exchange") devices[who].exchange(server);
        else if (what !== "sleep" || devices[who].today <= devices[who === 0 ? 1 : 0].today)
          act(devices[who], what, id);
        if (what === "meet") heard.add(id);
        for (const check of devices[who].checks()) made.add(check);
        evenings = Math.max(evenings, devices[who].view().nextEvening);
      }
      const last = devices
        .map((device) => device.today)
        .toSorted()
        .at(-1);
      for (const device of devices) while (device.today !== last) device.sleep();
      for (const who of [0, 1, 0, 1] as const) devices[who].exchange(server);

      const [phone, laptop] = devices.map((device) => device.view());
      expect(phone).toEqual(laptop);
      const isNew = new Set(phone?.unheard);
      expect(phone?.opened.filter((id) => !isNew.has(id))).toEqual([...heard].toSorted());
      expect(phone?.checks).toEqual([...made].toSorted());
      expect(phone?.nextEvening).toBe(evenings);
      expect(devices.map(({ record: kept }) => isConfirmed(kept))).toEqual([true, true]);

      const { version } = server.account;
      const before = devices.map(({ local }) => [...local]);
      for (const device of devices) device.exchange(server);
      expect(server.account.version).toBe(version);
      expect(devices.map(({ local }) => [...local])).toEqual(before);
    }),
    { seed, numRuns },
  );
}

export function walkBesideOlderVersions(numRuns: number, seed = 78): void {
  const step = record({
    who: constantFrom(0 as const, 1 as const),
    what: constantFrom(
      "pass",
      "not talk here",
      "fail",
      "finish the evening",
      "finish a talk",
      "meet",
      "exchange",
      "exchange",
      "exchange in the older tab",
      "exchange in the older tab",
      "older server",
      "newer server",
    ),
    id: ids,
  });
  assert(
    property(array(step, { maxLength: 30, size: "max" }), (walk) => {
      const server = new ProgressServer();
      const devices = [new Device("phone"), new Device("laptop")] as const;
      const made = new Set<string>();
      let evenings = 1;
      for (const { who, what, id } of walk) {
        const device = devices[who];
        if (what === "exchange") device.exchange(server);
        else if (what === "exchange in the older tab") device.exchangeInTabFromBeforeChecks(server);
        else if (what.endsWith("server")) server.isFromBeforeChecks = what === "older server";
        else act(device, what, id);
        for (const check of device.checks()) made.add(check);
        evenings = Math.max(evenings, device.view().nextEvening);
      }
      server.isFromBeforeChecks = false;
      for (const who of [0, 1, 0, 1] as const) devices[who].exchange(server);

      const [phone, laptop] = devices.map((device) => device.view());
      expect(phone).toEqual(laptop);
      expect(phone?.checks).toEqual([...made].toSorted());
      expect(phone?.nextEvening).toBe(evenings);
      expect(devices.map(({ record: kept }) => isConfirmed(kept))).toEqual([true, true]);
    }),
    { seed, numRuns },
  );
}

export function walkThreeDevicesWithWrongClocks(numRuns: number, seed: number): void {
  const step = record({
    who: constantFrom(0 as const, 1 as const, 2 as const),
    what: constantFrom(
      "pass",
      "not talk here",
      "be unsure",
      "fail",
      "meet",
      "meet",
      "meet",
      "sleep",
      "sleep",
      "exchange",
      "clock ahead",
      "clock behind",
    ),
    id: ids,
  });
  const nights = 15;
  assert(
    property(array(step, { maxLength: 60, size: "max" }), (walk) => {
      const server = new ProgressServer();
      const devices = [new Device("phone"), new Device("laptop"), new Device("tablet")] as const;
      const rightClock = new Device("nobody");
      for (const device of [...devices, rightClock]) device.setClockBack(20);
      const made = new Set<string>();
      let slept = 0;
      for (const { who, what, id } of walk) {
        const device = devices[who];
        if (what === "sleep" && slept < nights) {
          slept += 1;
          for (const one of [...devices, rightClock]) one.sleep();
        } else if (what === "clock ahead" && device.today <= rightClock.today) {
          for (let day = 0; day < 3; day += 1) device.sleep();
        } else if (what === "clock behind" && device.today >= rightClock.today) {
          device.setClockBack(3);
        } else if (what === "exchange") {
          server.ownToday = rightClock.today;
          device.exchange(server);
        } else if (!what.startsWith("clock") && what !== "sleep") act(device, what, id);
        for (const check of device.checks()) made.add(check);
      }
      for (let day = 0; day < 4; day += 1) rightClock.sleep();
      server.ownToday = rightClock.today;
      for (const device of devices) {
        while (device.today < rightClock.today) device.sleep();
        while (device.today > rightClock.today) device.setClockBack(1);
      }
      for (let round = 0; round < 4; round += 1)
        for (const device of devices) device.exchange(server);

      const isChecked = (id: string) => [...made].some((check) => check.startsWith(`${id} `));
      const checkedLines = (device: Device) => {
        const known = device.app().lines.read();
        return allIds.filter(isChecked).map((id) => known.knownLine(id));
      };
      for (const device of devices) {
        expect(device.checks()).toEqual([...made].toSorted());
        expect(checkedLines(device)).toEqual(checkedLines(devices[0]));
        expect(isConfirmed(device.record)).toBe(true);
      }
    }),
    { seed, numRuns },
  );
}
