import { expect, test } from "vitest";
import { createSessionStore } from "../src/billing/session-store.ts";
import type { ExchangeResult, ExchangeWish } from "../src/sync/exchange.ts";
import { exchangeAtMoments } from "../src/sync/exchange-moments.ts";

const ann = { learnerId: "id-of-ann", email: "ann", token: "t" };
const bo = { learnerId: "id-of-bo", email: "bo", token: "u" };

interface Listeners {
  sight?: (isInSight: boolean) => void;
  signal?: () => void;
  tap?: () => void;
}

interface Phone {
  minutes: number;
  waits: boolean;
  /** Until it is over, no exchange gets an answer. */
  stuck?: Promise<void>;
  /** Until it is over, nobody knows whether something waits. */
  looking?: Promise<void>;
}

/** The app with a clock that stands. `waits` says whether something waits, and `results` what comes of the next ones. */
async function start(signedIn = true) {
  const session = createSessionStore();
  if (signedIn) session.write(ann);
  const wishes: ExchangeWish[] = [];
  const results: ExchangeResult[] = [];
  const phone: Phone = { minutes: 0, waits: false };
  const tell: Listeners = {};
  const looks: ExchangeWish[] = [];
  const pauses: number[] = [];
  const ends: (() => void)[] = [];
  await exchangeAtMoments({
    session,
    now: () => phone.minutes * 60_000,
    sleep: (ms) =>
      new Promise((resolve) => {
        pauses.push(ms);
        ends.push(resolve);
      }),
    exchange: async (wish = {}) => {
      looks.push(wish);
      if (wish.onlyIfWaiting === true) await phone.looking;
      if (wish.onlyIfWaiting === true && !phone.waits) return "nothing";
      wishes.push(wish);
      await phone.stuck;
      const result = results.shift() ?? "done";
      if (result === "done") phone.waits = false;
      return result;
    },
    surroundings: {
      onSight: (listener) => (tell.sight = listener),
      onSignal: (listener) => (tell.signal = listener),
      onTap: (listener) => (tell.tap = listener),
    },
  });
  /** Lets the result of an exchange arrive. */
  const then = async (happen: () => void) => {
    happen();
    await new Promise((resolve) => setTimeout(resolve));
    return wishes.length;
  };
  return {
    session,
    looks,
    wishes,
    results,
    phone,
    leave: () => then(() => tell.sight?.(false)),
    comeBack: () => then(() => tell.sight?.(true)),
    signalBack: () => then(() => tell.signal?.()),
    pauses,
    tap: () => then(() => tell.tap?.()),
    /** Ends the pause after the tap with this number. */
    rest: (tap: number) => then(() => ends[tap]?.()),
    write: (next: typeof ann | null) => then(() => session.write(next)),
  };
}

test("a start reads everything, and a start of a guest asks nothing", async () => {
  expect((await start()).wishes).toEqual([{ isWhole: true }]);
  const guest = await start(false);
  await guest.leave();
  await guest.comeBack();
  expect(guest.wishes).toEqual([]);
});

test("a sign-in reads everything, and a new token of the same person does not", async () => {
  const app = await start(false);
  expect(await app.write(ann)).toBe(1);
  expect(app.wishes).toEqual([{ isWhole: true }]);
  expect(await app.write({ ...ann, token: "newer" })).toBe(1);
  expect(await app.write(null)).toBe(1);
  expect(await app.write(bo)).toBe(2);
});

test("what waits is sent when the app goes to the background, also right after a start", async () => {
  const app = await start();
  expect(await app.leave()).toBe(1);
  app.phone.waits = true;
  expect(await app.leave()).toBe(2);
});

test("who comes back gets news, but not twice in ten seconds", async () => {
  const app = await start();
  app.phone.minutes = 0.1;
  expect(await app.comeBack()).toBe(1);
  app.phone.minutes = 0.2;
  expect(await app.comeBack()).toBe(2);
  expect(app.wishes.at(-1)).toEqual({ afterOthers: true });
  app.phone.minutes = 0.3;
  expect(await app.comeBack()).toBe(2);
});

test("who comes back while the app still looks for what waits gets news", async () => {
  const app = await start();
  const { promise, resolve } = Promise.withResolvers<void>();
  app.phone.looking = promise;
  app.phone.minutes = 1;
  await app.leave();
  expect(await app.comeBack()).toBe(2);
  resolve();
  await promise;
  app.phone.minutes = 1.1;
  expect(await app.comeBack()).toBe(2);
});

test("five seconds after the last tap what waits is sent, also right after a start", async () => {
  const app = await start();
  app.phone.waits = true;
  await app.tap();
  await app.tap();
  expect(app.wishes, "somebody may tap once more").toHaveLength(1);
  expect(await app.rest(0), "it was not the last tap").toBe(1);
  expect(await app.rest(1)).toBe(2);
  expect(app.wishes.at(-1)).toEqual({ onlyIfWaiting: true, afterOthers: true });
  expect(app.pauses).toEqual([5_000, 5_000]);
});

test("whoever taps gets news once a minute, also in a window that was never left", async () => {
  const app = await start();
  app.phone.minutes = 0.9;
  expect(await app.tap()).toBe(1);
  app.phone.minutes = 1;
  expect(await app.tap()).toBe(2);
  expect(app.wishes.at(-1)).toEqual({ afterOthers: true });
  app.phone.minutes = 1.9;
  expect(await app.tap()).toBe(2);
});

test("a tap that leaves nothing to send asks the server nothing", async () => {
  const app = await start();
  await app.tap();
  expect(await app.rest(0)).toBe(1);
  expect(app.looks).toHaveLength(2);
});

test("after a slow request the app looks once more, for all that was tapped meanwhile", async () => {
  const app = await start();
  const { promise, resolve } = Promise.withResolvers<void>();
  app.phone.stuck = promise;
  app.phone.waits = true;
  await app.tap();
  expect(await app.rest(0)).toBe(2);
  await app.tap();
  await app.rest(1);
  await app.tap();
  await app.rest(2);
  expect(app.looks, "nothing queues behind the slow request").toHaveLength(2);
  resolve();
  await app.leave();
  expect(app.looks.filter(({ afterOthers }) => afterOthers === true)).toHaveLength(2);
});

test("without a signal the taps of one minute ask for news once", async () => {
  const app = await start();
  app.results.push("offline", "offline", "offline");
  app.phone.minutes = 1;
  for (let tap = 0; tap < 5; tap += 1) await app.tap();
  expect(app.wishes).toHaveLength(2);
  app.phone.minutes = 2;
  expect(await app.tap()).toBe(3);
});

test("within a minute the signal does not ask twice", async () => {
  const app = await start();
  app.phone.minutes = 6;
  expect(await app.signalBack()).toBe(2);
  app.phone.waits = true;
  app.phone.minutes = 6.5;
  expect(await app.signalBack()).toBe(2);
});

test("after a fault of the server it waits one, five and then thirty minutes", async () => {
  const app = await start();
  app.phone.waits = true;
  app.results.push("failed", "failed", "failed", "failed", "done");
  expect(await app.leave()).toBe(2);
  for (const [minutes, asked] of [
    [0.9, 2],
    [1, 3],
    [5.9, 3],
    [6, 4],
    [35.9, 4],
    [36, 5],
    [65.9, 5],
    [66, 6],
  ] as const) {
    app.phone.minutes = minutes;
    expect([minutes, await app.leave()]).toEqual([minutes, asked]);
  }
  app.phone.waits = true;
  expect(await app.leave()).toBe(7);
});

test("without a signal nothing counts as asked, so the signal brings it at once", async () => {
  const app = await start();
  app.phone.waits = true;
  app.results.push("offline");
  await app.leave();
  expect(await app.signalBack()).toBe(3);
  expect(app.phone.waits).toBe(false);
});

test("a request that the server cannot read is not repeated before the next start", async () => {
  const app = await start();
  app.phone.waits = true;
  app.results.push("refused");
  await app.leave();
  app.phone.minutes = 600;
  for (const again of [app.leave, app.comeBack, app.signalBack, app.tap]) await again();
  await app.rest(0);
  expect(app.wishes).toHaveLength(2);
});

test("a sign-in that succeeds after a refused request ends the stop", async () => {
  const app = await start();
  app.phone.waits = true;
  app.results.push("refused");
  await app.leave();
  await app.write(null);
  expect(await app.write(ann)).toBe(3);

  app.phone.waits = true;
  expect(await app.leave()).toBe(4);
});

test("while one return waits for a tab that the browser has stopped, no other one queues behind it", async () => {
  const app = await start();
  const { promise, resolve } = Promise.withResolvers<void>();
  app.phone.stuck = promise;
  app.phone.minutes = 1;
  expect(await app.comeBack()).toBe(2);
  app.phone.minutes = 2;
  expect(await app.comeBack()).toBe(2);

  resolve();
  await promise;
  app.phone.minutes = 3;
  await app.signalBack();
  app.phone.minutes = 4;
  expect(app.wishes.length).toBe(3);
  expect(await app.comeBack()).toBe(4);
});
