import {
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
  type DeviceRecord,
} from "@streetthai/progress";
import { array, assert, constantFrom, property, record } from "fast-check";
import { expect, test } from "vitest";
import { politeWordKey } from "../src/db/learner-voice-store.ts";
import { talkedKey } from "../src/features/conversation/conversation-store.ts";
import { createMetDaysStore, metDaysKey } from "../src/features/old-lines/met-days.ts";
import { createSoundsMark } from "../src/features/sounds/sounds-mark.ts";
import { createPlaceStore, placesKey } from "../src/features/topics/places.ts";
import { readFacts, writeStores } from "../src/sync/area-stores.ts";
import { mapStorage } from "./map-storage.ts";

class Server {
  account: AccountProgress = emptyAccount;
  readonly asked: string[] = [];

  answer(request: ReturnType<typeof nextRequest>, today: string) {
    const text = JSON.stringify(request);
    this.asked.push(text);
    const read = parseProgressRequest(text);
    if (read === undefined || read.unreadable > 0) throw new RangeError(`not readable: ${text}`);
    const { account, answer } = exchangeProgress(this.account, read, today);
    this.account = account;
    const received = parseProgressAnswer(JSON.stringify(answer));
    if (received === undefined) throw new RangeError("no answer");
    return received;
  }
}

/** One area with the real stores of the app. */
class Device {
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
    return { metDays, places, sounds: createSoundsMark(openStorage) };
  }

  note(): DeviceRecord {
    const kept = this.record;
    return noteFacts(kept, readFacts(this.storage, kept, this.today), this.today);
  }

  exchange(server: Server, meanwhile = () => {}) {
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
    const { metDays, places, sounds } = this.app();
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
      sounds: sounds.isSet(),
      talked: this.local.has(talkedKey),
      word: this.local.get(politeWordKey)?.replace("*", ""),
    };
  }
}

const today = "2026-12-25";
const retired = "no-ice";
const current = "less-ice";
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
      "sounds",
      "talk",
      "krap",
      "ka",
      "offer",
      "sleep",
      "exchange",
      "exchange",
    ),
    id: ids,
  }),
  { maxLength: 40, size: "max" },
);

/** Only a phrase that was heard comes back. */
const onlyWithOld: ReadonlySet<string> = new Set(["miss", "remember", "offer"]);

function act(device: Device, what: string, id: string) {
  const { metDays, places, sounds } = device.app();
  const acts: Readonly<Record<string, () => void>> = {
    open: () => places.open({ id }),
    meet: () => places.meet({ id }),
    build: () => places.build({ id }),
    start: () => places.start({ id }),
    miss: () => metDays.miss(id, true),
    remember: () => metDays.repeat(id),
    sounds: () => sounds.set(),
    talk: () => device.storage.setItem(talkedKey, "lines"),
    krap: () => device.storage.setItem(politeWordKey, "krap"),
    ka: () => device.storage.setItem(politeWordKey, "ka*"),
    offer: () =>
      metDays.keepOffer({ day: metDays.today(), lines: [id], passed: [], until: "hello" }),
    sleep: () => device.sleep(),
  };
  const { opened, unheard = [] } = places.read();
  const isOld = opened.includes(id) && !unheard.includes(id);
  if (isOld || !onlyWithOld.has(what)) acts[what]?.();
}

test("two devices with the real stores end alike, and lose nothing that one of them learned", () => {
  assert(
    property(steps, (walk) => {
      const server = new Server();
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
    { seed: 77, numRuns: 1_000 },
  );
});

test("the country and the work of the Learner never leave the device, and stay there", () => {
  const device = new Device("phone");
  const server = new Server();
  const { metDays } = device.app();
  for (const id of ["hello", "from-canada", "im-a-nurse", "work-online"]) metDays.meet(id);
  metDays.miss("from-canada", true);
  metDays.keepOffer({ day: today, lines: ["from-canada", "hello"], passed: ["im-a-nurse"] });

  device.exchange(server);

  const asked = server.asked.join();
  for (const id of ["from-canada", "im-a-nurse", "work-online"]) expect(asked).not.toContain(id);
  expect(asked).toContain("line");
  const after = device.app().metDays;
  expect([...after.read().keys()]).toEqual(["hello", "from-canada", "im-a-nurse", "work-online"]);
  expect([...after.missed()]).toEqual(["from-canada"]);
  expect(after.offer()).toMatchObject({ lines: ["from-canada", "hello"], passed: ["im-a-nurse"] });
});

test("a job that is an ordinary phrase travels once it was heard on its own page", () => {
  const device = new Device("phone");
  const server = new Server();
  device.app().places.open({ id: "work-online" });
  device.app().places.meet({ id: "work-online" });

  device.exchange(server);

  expect(server.account.entries.has("line:work-online")).toBe(true);
});

test("a store that the browser has lost comes back, and removes nothing", () => {
  const device = new Device("phone");
  const server = new Server();
  act(device, "open", "hello");
  act(device, "meet", "hello");
  act(device, "miss", "hello");
  device.exchange(server);
  const before = device.view();
  device.local.delete(placesKey);
  device.local.delete(metDaysKey);

  device.exchange(server);

  expect(device.view()).toEqual(before);
});

test("an old phrase that was remembered on one device is no longer missed on the other", () => {
  const [phone, laptop] = [new Device("phone"), new Device("laptop")];
  const server = new Server();
  for (const what of ["open", "meet", "miss"]) act(phone, what, "hello");
  phone.exchange(server);
  laptop.exchange(server);
  expect(laptop.view().missed).toEqual(["hello"]);

  act(laptop, "remember", "hello");
  laptop.exchange(server);
  phone.exchange(server);

  expect([phone.view().missed, laptop.view().missed]).toEqual([[], []]);
});

test("a polite word from the account waits for the database, as one that was just chosen", () => {
  const [phone, laptop] = [new Device("phone"), new Device("laptop")];
  const server = new Server();
  act(phone, "ka", "");
  phone.exchange(server);
  laptop.exchange(server);

  expect(laptop.local.get(politeWordKey)).toBe("ka*");
});

test("what is tapped while a request is on its way is kept and sent next", () => {
  const device = new Device("phone");
  const server = new Server();
  act(device, "open", "hello");

  device.exchange(server, () => {
    act(device, "meet", "hello");
    act(device, "open", "thank-you");
  });

  expect(device.view()).toMatchObject({ recent: ["hello", "thank-you"], unheard: ["thank-you"] });
  expect(isConfirmed(device.record)).toBe(false);
  device.exchange(server);
  expect(server.account.entries.get("phrase:hello")).toMatchObject({ isHeard: true });
  expect(isConfirmed(device.record)).toBe(true);
});

test("days on two devices are counted together, and those from before the record once", () => {
  const [phone, laptop] = [new Device("phone"), new Device("laptop")];
  const server = new Server();
  for (const day of [1, 2, 3]) {
    act(phone, "meet", "hello");
    if (day < 3) phone.sleep();
  }
  phone.exchange(server);
  for (const _ of [1, 2, 3]) laptop.sleep();
  act(laptop, "meet", "hello");
  laptop.exchange(server);
  phone.sleep();
  phone.exchange(server);

  expect(phone.app().metDays.read().get("hello")).toEqual({ days: 4, last: "2026-12-28" });
  expect(laptop.app().metDays.read().get("hello")).toEqual({ days: 4, last: "2026-12-28" });
});

test("a retired id counts for the phrase that took its place, and stays as it was kept", () => {
  const device = new Device("phone");
  const server = new Server();
  device.local.set(placesKey, JSON.stringify({ opened: [retired], recent: [retired] }));

  device.exchange(server);

  expect(server.account.entries.has(`phrase:${current}`)).toBe(true);
  expect(device.app().places.read().opened).toEqual([retired]);
});
