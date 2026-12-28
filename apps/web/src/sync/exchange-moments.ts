import type { SessionStore } from "../billing/session-store.ts";
import type { ExchangeResult, ExchangeWish } from "./exchange.ts";

/** What tells of the moments at which progress may be exchanged. */
export interface Surroundings {
  /** The app went to the background, or somebody came back to it, also to a window that was in sight all the time. */
  readonly onSight: (tell: (isInSight: boolean) => void) => void;
  /** The phone has a connection again. */
  readonly onSignal: (tell: () => void) => void;
  /** Somebody has tapped or has let go of a key, anywhere in the app. */
  readonly onTap: (tell: () => void) => void;
}

export interface ExchangeMomentsOptions {
  readonly exchange: (wish?: ExchangeWish) => Promise<ExchangeResult>;
  readonly session: Pick<SessionStore, "read" | "subscribe">;
  readonly surroundings: Surroundings;
  readonly now: () => number;
  readonly sleep: (ms: number) => Promise<void>;
}

const minute = 60_000;

/** Between two exchanges, but for a start, a sign-in, a return, and what waits after a tap or in the background. */
const shortestPause = minute;
/** Somebody who comes back may have learned on another device a moment ago. */
const pauseBeforeReturn = 10_000;
/** So long after the last tap what waits is sent. A laptop that stays open beside the phone never goes to the background. */
const restAfterTaps = 5_000;
/** After the first, the second and every later fault of the server. */
const pausesAfterFaults = [minute, 5 * minute, 30 * minute];

/**
 * Exchanges the progress now, and then at the moments of ADR-0008: when the app goes to the background or nobody
 * has tapped for five seconds, and something waits, when it or the signal comes back, and after a sign-in.
 */
export async function exchangeAtMoments(options: ExchangeMomentsOptions): Promise<void> {
  const { exchange, session, surroundings, now, sleep } = options;
  let triedAt = -Infinity;
  let faults = 0;
  let isRefused = false;
  let isReturning = false;
  let isSending = false;
  let taps = 0;
  let learnerId = session.read()?.learnerId;

  async function run(wish: ExchangeWish): Promise<void> {
    if (session.read() === null) return;
    const isLook = wish.onlyIfWaiting === true;
    const before = triedAt;
    if (!isLook) triedAt = now();
    const result = await exchange(wish).catch((): ExchangeResult => "failed");
    if (isLook && result !== "nothing" && result !== "busy" && result !== "nobody") triedAt = now();
    if (result === "done") {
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

  surroundings.onSight((isInSight) => {
    if (!isInSight && mayRun(0)) void run({ onlyIfWaiting: true });
    if (!isInSight || isReturning || !mayRun(pauseBeforeReturn)) return;
    isReturning = true;
    void run({ afterOthers: true }).finally(() => (isReturning = false));
  });
  surroundings.onSignal(() => {
    if (mayRun()) void run({});
  });
  surroundings.onTap(async () => {
    taps += 1;
    const last = taps;
    await sleep(restAfterTaps);
    if (last !== taps || isSending || !mayRun(0)) return;
    isSending = true;
    await run({ onlyIfWaiting: true, afterOthers: true });
    isSending = false;
  });
  session.subscribe(() => {
    const before = learnerId;
    learnerId = session.read()?.learnerId;
    if (learnerId !== undefined && learnerId !== before) void run({ isWhole: true });
  });
  await run({ isWhole: true });
}
