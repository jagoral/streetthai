import { isConfirmed } from "@streetthai/progress";
import type { SessionStore } from "../billing/session-store.ts";
import { ownerKey, type Area } from "../lib/area.ts";
import type { AreaLocks } from "./area-hold.ts";
import { AreaLeftError, type AreaRecord } from "./area-record.ts";
import type { AskAccount, Reply } from "./ask-account.ts";

export interface ExchangeOptions {
  readonly area: Area;
  readonly session: Pick<SessionStore, "read">;
  readonly record: Pick<AreaRecord, "note" | "receive">;
  /** Whether everything here is known to be of whoever is signed in. */
  readonly isAllTheirs: () => Promise<boolean>;
  /** Ends the session with this token, which the server does not know any more. */
  readonly endSession: (token: string) => Promise<void>;
  readonly ask: AskAccount;
  readonly openLocks: () => AreaLocks;
  /** Called after each answer that the area shows. */
  readonly onNews: () => void;
}

export interface ExchangeWish {
  /** Reads everything that the account holds, so that storage which a browser dropped in part fills again. */
  readonly isWhole?: boolean;
  /** Sends only when something waits, and does not ask for news alone. */
  readonly onlyIfWaiting?: boolean;
  /** Waits until another tab has finished, and does not leave it to that tab. */
  readonly afterOthers?: boolean;
  /** The last one before a sign-out. When the session has ended, the sign-out does what follows, and nobody is asked. */
  readonly isGoodbye?: boolean;
}

export type ExchangeResult =
  | "done"
  /** Nothing waited. */
  | "nothing"
  /** Another tab exchanges for this area already. */
  | "busy"
  /** Nobody is signed in, or the area is not theirs, or they must first say whether all of it is. */
  | "nobody"
  | Exclude<Reply["kind"], "answer">;

/** So many requests at most in one go. An account holds 5,000 entries, and a request 500. */
export const mostRequests = 11;

/**
 * Exchanges the progress of the area of this tab with the account that it belongs to: ADR-0008, "Progress follows the
 * account". It is `Send`, `Apply` and `Receive` of `specs/tla/SavedSync.tla` and `specs/tla/AccountAreas.tla`. The lock
 * keeps the promise of the first one that a device has one request on its way. It is not the lock that taps take, so
 * no tap waits for the network. When it stops anywhere, everything that waits stays noted.
 */
export function createExchange(
  options: ExchangeOptions,
): (wish?: ExchangeWish) => Promise<ExchangeResult> {
  const { area, session, record, isAllTheirs, endSession, ask, openLocks, onNews } = options;

  const isAreaOf = (learnerId: string) => area.openStorage().getItem(ownerKey) === learnerId;

  async function exchange({
    isWhole,
    onlyIfWaiting,
    isGoodbye,
  }: ExchangeWish): Promise<ExchangeResult> {
    let left = Infinity;
    for (let count = 0; count < mostRequests; count += 1) {
      const signedIn = session.read();
      if (signedIn === null || !isAreaOf(signedIn.learnerId)) return "nobody";
      if (!(await isAllTheirs())) return "nobody";
      const isStillHere = () =>
        isAreaOf(signedIn.learnerId) && session.read()?.token === signedIn.token;
      const noted = await record.note(isStillHere);
      if (onlyIfWaiting === true && noted.entries.length === 0)
        return count === 0 ? "nothing" : "done";
      const request = isWhole === true && count === 0 ? { ...noted, since: null } : noted;
      const reply = await ask(signedIn.token, request);
      if (reply.kind === "ended" && isGoodbye !== true) await endSession(signedIn.token);
      if (reply.kind !== "answer") return reply.kind;
      const after = await record.receive(request, reply.answer, isStillHere);
      onNews();
      if (isConfirmed(after) || after.waiting.length >= left) return "done";
      left = after.waiting.length;
    }
    return "done";
  }

  return async (wish = {}) => {
    let result: ExchangeResult = "busy";
    await openLocks().request(
      `streetthai.exchange:${area.prefix()}`,
      wish.afterOthers === true ? {} : { ifAvailable: true },
      async (lock) => {
        if (lock !== null) result = await exchange(wish).catch(nobodyWhenLeft);
      },
    );
    return result;
  };
}

function nobodyWhenLeft(error: Error): ExchangeResult {
  if (error instanceof AreaLeftError) return "nobody";
  throw error;
}
