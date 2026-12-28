import type { SessionStore } from "../billing/session-store.ts";
import type { ExchangeResult, ExchangeWish } from "./exchange.ts";

/** What tells of the moments at which progress may be exchanged. */
export interface Surroundings {
  /** The app went to the background, or somebody came back to it, also to a window that was in sight all the time. */
  readonly onSight: (tell: (isInSight: boolean) => void) => void;
  /** The phone has a connection again. */
  readonly onSignal: (tell: () => void) => void;
  /** Another page of the app stands. */
  readonly onArrival: (tell: () => void) => void;
}

export interface ExchangeMomentsOptions {
  readonly exchange: (wish?: ExchangeWish) => Promise<ExchangeResult>;
  readonly session: Pick<SessionStore, "read" | "subscribe">;
  readonly surroundings: Surroundings;
  readonly now: () => number;
}

const minute = 60_000;

/** Between two exchanges, but for a start, a sign-in, a return, and what waits when the app goes to the background. */
const shortestPause = minute;
/** Somebody who comes back may have learned on another device a moment ago. */
const pauseBeforeReturn = 10_000;
/** So long the pages of an app that stays open do without an exchange. */
const newsAfter = 5 * minute;
/** After the first, the second and every later fault of the server. */
const pausesAfterFaults = [minute, 5 * minute, 30 * minute];

/**
 * Exchanges the progress now, and then at the moments of ADR-0008: when the app goes to the background and something
 * waits, when it or the signal comes back, when another page stands, and after a sign-in. There is no timer.
 */
export async function exchangeAtMoments(options: ExchangeMomentsOptions): Promise<void> {
  const { exchange, session, surroundings, now } = options;
  let triedAt = -Infinity;
  let newsAt = -Infinity;
  let lookedAt = -Infinity;
  let faults = 0;
  let isRefused = false;
  let isReturning = false;
  let learnerId = session.read()?.learnerId;

  async function run(wish: ExchangeWish): Promise<void> {
    if (session.read() === null) return;
    const isLook = wish.onlyIfWaiting === true;
    const before = triedAt;
    if (!isLook) triedAt = now();
    const result = await exchange(wish).catch((): ExchangeResult => "failed");
    if (isLook && result !== "nothing" && result !== "busy" && result !== "nobody") triedAt = now();
    if (result === "done") {
      newsAt = now();
      faults = 0;
      isRefused = false;
    } else if (result === "failed") {
      faults += 1;
    } else if (result === "refused") {
      isRefused = true;
    } else if (result === "offline") {
      triedAt = -Infinity;
    } else if (!isLook) {
      triedAt = before;
    }
  }

  function mayRun(pause = shortestPause): boolean {
    const pauseNow = faults === 0 ? pause : (pausesAfterFaults[faults - 1] ?? 30 * minute);
    return !isRefused && now() - triedAt >= pauseNow;
  }

  const isNewsDue = () => now() - newsAt >= newsAfter;

  surroundings.onSight((isInSight) => {
    if (!isInSight && mayRun(0)) void run({ onlyIfWaiting: true });
    if (!isInSight || isReturning || !mayRun(pauseBeforeReturn)) return;
    isReturning = true;
    void run({ afterOthers: true }).finally(() => (isReturning = false));
  });
  surroundings.onSignal(() => {
    if (mayRun()) void run({});
  });
  surroundings.onArrival(() => {
    if (!mayRun() || !isNewsDue() || now() - lookedAt < newsAfter) return;
    lookedAt = now();
    void run({ onlyIfWaiting: true });
  });
  session.subscribe(() => {
    const before = learnerId;
    learnerId = session.read()?.learnerId;
    if (learnerId !== undefined && learnerId !== before) void run({ isWhole: true });
  });
  await run({ isWhole: true });
}
