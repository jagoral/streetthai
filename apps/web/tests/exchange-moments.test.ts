import { expect, test } from "vitest";
import { createSessionStore } from "../src/billing/session-store.ts";
import type { ExchangeResult, ExchangeWish } from "../src/sync/exchange.ts";
import { exchangeAtMoments } from "../src/sync/exchange-moments.ts";

const ann = { learnerId: "id-of-ann", email: "ann", token: "t" };
const bo = { learnerId: "id-of-bo", email: "bo", token: "u" };

interface Listeners {
  sight?: (isInSight: boolean) => void;
  signal?: () => void;
  arrive?: () => void;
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
  await exchangeAtMoments({
    session,
    now: () => phone.minutes * 60_000,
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
      onArrival: (listener) => (tell.arrive = listener),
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
    arrive: () => then(() => tell.arrive?.()),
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

test("another page sends what waits when the last exchange is over five minutes old", async () => {
  const app = await start();
  app.phone.waits = true;
  app.phone.minutes = 4;
  expect(await app.arrive()).toBe(1);
  app.phone.minutes = 5;
  expect(await app.arrive()).toBe(2);
  app.phone.waits = true;
  expect(await app.arrive()).toBe(2);
});

test("with nothing to send, not every page looks for it", async () => {
  const app = await start();
  app.phone.minutes = 6;
  for (const minutes of [6, 7, 10.9]) {
    app.phone.minutes = minutes;
    await app.arrive();
  }
  expect(app.looks).toHaveLength(2);
  app.phone.minutes = 11;
  await app.arrive();
  expect(app.looks).toHaveLength(3);
  expect(app.wishes).toHaveLength(1);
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
  for (const again of [app.leave, app.comeBack, app.signalBack, app.arrive]) await again();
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
