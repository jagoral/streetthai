import {
  isConfirmed,
  newDeviceRecord,
  nextRequest,
  noteFacts,
  parseDeviceRecord,
  receiveAnswer,
  writeDeviceRecord,
  type DeviceRecord,
} from "@streetthai/progress";
import { array, assert, constantFrom, property, record } from "fast-check";
import { expect } from "vitest";
import { politeWordKey } from "../src/db/learner-voice-store.ts";
import { createMissedStore } from "../src/features/answer-drill/missed-store.ts";
import { talkedKey } from "../src/features/conversation/conversation-store.ts";
import { createMetDaysStore } from "../src/features/old-lines/met-days.ts";
import { createSoundsMark } from "../src/features/sounds/sounds-mark.ts";
import { createPlaceStore } from "../src/features/topics/places.ts";
import { readFacts, writeStores } from "../src/sync/area-stores.ts";
import { mapStorage } from "./map-storage.ts";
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
    return `2026-12-${this.#day}`;
  }

  get record(): DeviceRecord {
    return parseDeviceRecord(this.#record) ?? newDeviceRecord("lost");
  }

  sleep() {
    this.#day += 1;
  }

  /** The stores as a start of the app opens them. */
  app() {
    const openStorage = () => this.storage;
    const now = () => new Date(2026, 11, this.#day, 12);
    const metDays = createMetDaysStore(openStorage, { now });
    const places = createPlaceStore(openStorage, metDays);
    const answers = createMissedStore(openStorage);
    return { answers, metDays, places, sounds: createSoundsMark(openStorage) };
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

  view() {
    const { answers, metDays, places, sounds } = this.app();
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
      word: this.local.get(politeWordKey)?.replace("*", ""),
    };
  }
}

const ids = constantFrom("hello", "thank-you", "how-much", "not-spicy");
const steps = array(
  record({
    who: constantFrom(0 as const, 1 as const),
    what: constantFrom(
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
  const { answers, metDays, places, sounds } = device.app();
  const acts: Readonly<Record<string, () => void>> = {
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
      for (const { who, what, id } of walk) {
        if (what === "exchange") devices[who].exchange(server);
        else if (what !== "sleep" || devices[who].today <= devices[who === 0 ? 1 : 0].today)
          act(devices[who], what, id);
        if (what === "meet") heard.add(id);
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
