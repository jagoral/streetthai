import type { DeviceAnswer, ProgressRequest } from "@streetthai/progress";
import { array, assert, asyncProperty, constantFrom, record } from "fast-check";
import { expect } from "vitest";
import { createSessionStore, endSession } from "../src/billing/session-store.ts";
import { politeWordKey } from "../src/db/learner-voice-store.ts";
import { createArea, ownerKey } from "../src/lib/area.ts";
import type { AreaLocks } from "../src/sync/area-hold.ts";
import type { AskAccount } from "../src/sync/ask-account.ts";
import { createExchange, type ExchangeWish } from "../src/sync/exchange.ts";
import { mapStorage } from "./map-storage.ts";
import type { ProgressServer } from "./progress-server.ts";
import { today, withDevices, type Device } from "./saved-walks.ts";

export const ann = { learnerId: "id-of-ann", email: "ann", token: "token-of-ann" };

/** What becomes of the next request on its way. */
export type Weather = "fine" | "lost request" | "lost answer" | "fault" | "late";

/** The line between the devices and the account. A late request reaches the server only with `deliver`. */
export class Line {
  weather: Weather = "fine";
  readonly late: ProgressRequest[] = [];
  readonly server: ProgressServer;
  /** The most requests of one device that were ever on their way at once. */
  most = 0;

  constructor(server: ProgressServer) {
    this.server = server;
  }

  deliver(): void {
    for (const request of this.late.splice(0)) this.server.answer(request, today);
  }

  /** How one device asks. */
  from(): AskAccount {
    let onTheWay = 0;
    return async (_, request) => {
      const { weather } = this;
      this.weather = "fine";
      onTheWay += 1;
      this.most = Math.max(this.most, onTheWay);
      await moment();
      let answer: DeviceAnswer | undefined;
      if (weather === "late") this.late.push(request);
      else if (weather !== "lost request") answer = this.server.answer(request, today);
      await moment();
      onTheWay -= 1;
      if (weather === "fault") return { kind: "failed" };
      return weather === "fine" && answer !== undefined
        ? { kind: "answer", answer }
        : { kind: "offline" };
    };
  }
}

/** Long enough for another tab to note and ask, when nothing holds it back. */
function moment(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 1));
}

/** The locks of one browser, as far as the app asks for them. */
export function fakeLocks(): AreaLocks {
  const held = new Map<string, Promise<unknown>>();
  async function request(name: string, ...rest: readonly unknown[]): Promise<unknown> {
    const work = rest.at(-1);
    if (typeof work !== "function") throw new TypeError("no work");
    const options = rest.length > 1 ? rest[0] : undefined;
    const isImpatient = JSON.stringify(options)?.includes('"ifAvailable":true') === true;
    if (isImpatient && held.has(name)) return work(null);
    while (held.has(name)) await held.get(name);
    const turn = Promise.withResolvers<void>();
    held.set(name, turn.promise);
    try {
      return await work({ name, mode: "exclusive" });
    } finally {
      held.delete(name);
      turn.resolve();
    }
  }
  return { request };
}

/** The exchange of one tab on this device, with the session of Ann. */
export function tabOf(device: Device, locks: AreaLocks, ask: AskAccount) {
  const area = createArea(() => mapStorage(device.local));
  device.local.set(ownerKey, ann.learnerId);
  const session = createSessionStore(mapStorage(device.local));
  session.write(ann);
  const news: string[] = [];
  const exchange = createExchange({
    isAllTheirs: async () => true,
    endSession: (token) =>
      endSession(session, token, async (end) => void (await device.area.note(undefined, end))),
    area,
    session,
    record: device.area,
    ask,
    openLocks: () => locks,
    onNews: () => news.push("news"),
  });
  return { session, news, exchange };
}

function wordOn({ local }: Device): string | undefined {
  return local.get(politeWordKey)?.replace("*", "");
}

/**
 * Two devices of one account with two tabs each. Requests and answers get lost, come late, or meet a fault. Both end
 * alike, nothing that was saved is lost, and a device never has two requests on their way.
 */
export async function walkTwoDevicesWithTabs(numRuns: number, seed = 91): Promise<void> {
  const step = record({
    who: constantFrom(0 as const, 1 as const),
    what: constantFrom(
      "save",
      "remove",
      "undo",
      "open",
      "word",
      "exchange",
      "both tabs",
      "sign out and in",
      "deliver",
    ),
    id: constantFrom("how-much", "pay-cash"),
    weather: constantFrom<Weather>("fine", "fine", "lost request", "lost answer", "fault", "late"),
    wish: constantFrom<ExchangeWish>({}, { isWhole: true }, { onlyIfWaiting: true }),
  });
  await assert(
    asyncProperty(array(step, { maxLength: 16, size: "max" }), async (steps) => {
      await withDevices(async (phone, laptop, server) => {
        const line = new Line(server);
        const places = [phone, laptop].map((device) => {
          const locks = fakeLocks();
          const ask = line.from();
          return { device, tabs: [tabOf(device, locks, ask), tabOf(device, locks, ask)] as const };
        });
        const savedEver = new Set<string>();
        const removed = new Set<string>();
        const opened = new Set<string>();
        for (const { who, what, id, weather, wish } of steps) {
          const place = places[who];
          if (place === undefined) continue;
          const { device, tabs } = place;
          const [one, other] = tabs;
          line.weather = "fine";
          if (what === "exchange") {
            line.weather = weather;
            await one.exchange(wish);
          } else if (what === "both tabs") {
            line.weather = weather;
            await Promise.all([one.exchange(wish), other.exchange({ ...wish, afterOthers: true })]);
          } else if (what === "sign out and in") {
            const leaving = one.exchange({ onlyIfWaiting: true });
            one.session.write(null);
            await leaving;
            expect(await one.exchange()).toBe("nobody");
            one.session.write(ann);
          } else if (what === "deliver") line.deliver();
          else if (what === "open") {
            device.places.open({ id });
            opened.add(id);
          } else if (what === "word") {
            device.local.set(politeWordKey, id === "pay-cash" ? "ka" : "krap");
          } else {
            if (what === "save") savedEver.add(id);
            if (what === "remove") removed.add(id);
            await device.act(what, id);
          }
        }
        line.weather = "fine";
        const settle = async () => {
          for (const { tabs } of [...places, ...places]) {
            expect(await tabs[0].exchange()).toBe("done");
          }
        };
        await settle();
        line.deliver();
        await settle();

        expect(phone.ids().toSorted()).toEqual(laptop.ids().toSorted());
        const kept = [...savedEver].filter((id) => !removed.has(id));
        expect(phone.ids()).toEqual(expect.arrayContaining(kept));
        for (const { device } of places) {
          device.places.refresh();
          expect(device.places.read().opened.toSorted()).toEqual([...opened].toSorted());
        }
        expect(wordOn(phone)).toBe(wordOn(laptop));
        expect([phone.isConfirmed, laptop.isConfirmed]).toEqual([true, true]);
        expect(line.most).toBeLessThanOrEqual(1);
      });
    }),
    { seed, numRuns },
  );
}
