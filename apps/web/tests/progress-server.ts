import {
  emptyAccount,
  exchangeProgress,
  parseProgressAnswer,
  parseProgressRequest,
  type AccountProgress,
  type DeviceAnswer,
  type ProgressRequest,
} from "@streetthai/progress";
import { asNewerReads, asOlderReads, heldAs } from "./older-version.ts";

/** The server as a device meets it: over JSON, and by its real rules. */
export class ProgressServer {
  account: AccountProgress = emptyAccount;
  /** The text of each request. */
  readonly asked: string[] = [];
  isFromBeforeChecks = false;
  ownToday: string | undefined;

  answer(request: ProgressRequest, today: string): DeviceAnswer {
    const received = parseProgressAnswer(this.answerText(request, today));
    if (received === undefined) throw new RangeError("no answer");
    return received;
  }

  answerText(request: ProgressRequest, todayOfDevice: string): string {
    const today = this.ownToday ?? todayOfDevice;
    const text = JSON.stringify(request);
    this.asked.push(text);
    if (this.isFromBeforeChecks) return asNewerReads(this.#join(asOlderReads(text), today));
    return this.#join(text, today);
  }

  #join(text: string, today: string): string {
    const read = parseProgressRequest(text);
    if (read === undefined || (read.unreadable > 0 && !this.isFromBeforeChecks))
      throw new RangeError(`not readable: ${text}`);
    const held = this.isFromBeforeChecks ? heldAs(this.account, asOlderReads) : this.account;
    const { account, answer } = exchangeProgress(held, read, today);
    this.account = this.isFromBeforeChecks ? heldAs(account, asNewerReads) : account;
    return JSON.stringify(answer);
  }
}
