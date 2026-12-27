import {
  emptyAccount,
  exchangeProgress,
  parseProgressAnswer,
  parseProgressRequest,
  type AccountProgress,
  type DeviceAnswer,
  type ProgressRequest,
} from "@streetthai/progress";

/** The server as a device meets it: over JSON, and by its real rules. */
export class ProgressServer {
  account: AccountProgress = emptyAccount;
  /** The text of each request. */
  readonly asked: string[] = [];

  answer(request: ProgressRequest, today: string): DeviceAnswer {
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
