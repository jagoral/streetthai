import { array, assert, constantFrom, property, tuple } from "fast-check";
import { expect, test } from "vitest";
import {
  joinSaves,
  markShown,
  receiveSaves,
  settleSaves,
  toShow,
  type AccountSave,
  type BankPhrase,
  type KnownSave,
} from "@streetthai/progress";

/**
 * Walks two devices of one account through the steps of `specs/tla/SavedSync.tla`, on the real functions, and
 * asks for the same promises once all have exchanged.
 */

const steps = [
  "save",
  "undo",
  "remove",
  "send",
  "apply",
  "receive",
  "put",
  "mark",
  "crash",
] as const;
type Step = (typeof steps)[number];

const phraseId = "hello";

test("no save is lost and no removed one returns, in any order of the steps", () => {
  assert(
    property(
      array(tuple(constantFrom(0, 1), constantFrom(...steps)), { maxLength: 80, size: "max" }),
      (walk) => {
        const account = new Account();
        const devices = [new Device(account), new Device(account)];
        for (const [index, step] of walk) devices[index]?.take(step);
        for (const device of [...devices, ...devices, ...devices]) device.exchange();

        const wanted = account.saves.filter(({ isRemoved }) => !isRemoved);
        for (const device of devices) {
          expect(device.isSaved).toBe(wanted.length > 0);
          expect(settleSaves(device.known, device.bank, () => "new")).toEqual(device.known);
        }
        const kept = wanted.filter(({ id }) => !account.isRemoved(account.tapOf.get(id) ?? 0));
        expect(wanted.length > 0 || account.wanted.size === 0).toBe(true);
        expect(kept.length > 0 || wanted.length === 0 || account.isForgotten).toBe(true);
      },
    ),
    { seed: 20261227, numRuns: 20_000 },
  );
});

/** What the server holds, and what only the test knows: which tap made a save, and which were removed. */
class Account {
  saves: readonly AccountSave[] = [];
  readonly tapOf = new Map<string, number>();
  readonly wanted = new Set<number>();
  /** For each device the taps whose saves were removed there. */
  readonly removedOn: Set<number>[] = [];
  isForgotten = false;
  taps = 0;

  isRemoved(tap: number): boolean {
    return this.removedOn.some((taps) => taps.has(tap));
  }
}

class Device {
  known: readonly KnownSave[] = [];
  bank: readonly BankPhrase[] = [];
  private tap = 0;
  private request: readonly AccountSave[] | undefined;
  private answer: readonly AccountSave[] | undefined;
  private phase: "idle" | "received" | "put" = "idle";
  private isInterrupted = false;
  private readonly removed = new Set<number>();
  private readonly account: Account;

  constructor(account: Account) {
    this.account = account;
    account.removedOn.push(this.removed);
  }

  get isSaved(): boolean {
    return this.document?.isRemoved === false;
  }

  take(step: Step): void {
    if (step === "crash") this.crash();
    else if (step === "apply") this.apply();
    else if (step === "put" && this.phase === "received") this.put();
    else if (step === "mark" && this.phase === "put") this.mark();
    else if (this.phase === "idle") this.takeWhileIdle(step);
  }

  exchange(): void {
    if (this.phase === "received") this.put();
    if (this.phase === "put") this.mark();
    this.request = undefined;
    this.answer = undefined;
    this.send();
    this.apply();
    this.receive();
    this.put();
    this.mark();
  }

  private get document(): BankPhrase | undefined {
    return this.bank[0];
  }

  private takeWhileIdle(step: Step): void {
    if (step === "save" && !this.isSaved) this.save();
    if (step === "undo" && this.document?.isRemoved === true) this.undo(this.document);
    if (step === "remove" && this.document?.isRemoved === false) this.remove(this.document);
    if (step === "send" && this.request === undefined && this.answer === undefined) this.send();
    if (step === "receive" && this.answer !== undefined) this.receive();
  }

  private save(): void {
    this.tap = this.nextTap();
    this.bank = [{ id: phraseId, savedAt: String(this.tap).padStart(4, "0"), isRemoved: false }];
  }

  private undo(document: BankPhrase): void {
    this.bank = [{ ...document, isRemoved: false }];
    if (this.hasNoted(this.tap)) {
      this.tap = this.nextTap();
      return;
    }
    for (const tap of [this.tap, ...this.shownTaps()]) {
      this.removed.delete(tap);
      if (!this.account.isRemoved(tap)) this.account.wanted.add(tap);
    }
  }

  private remove(document: BankPhrase): void {
    this.bank = [{ ...document, isRemoved: true }];
    if (this.isInterrupted && this.known.some(({ state }) => state === "arrived")) {
      this.account.isForgotten = true;
    }
    for (const tap of [this.tap, ...this.shownTaps()]) {
      this.removed.add(tap);
      this.account.wanted.delete(tap);
    }
  }

  private send(): void {
    this.settle(this.known);
    this.request = this.known.map(({ state, ...save }) => ({
      ...save,
      isRemoved: state === "hiding" || state === "ended",
    }));
  }

  private apply(): void {
    if (this.request === undefined) return;
    this.account.saves = joinSaves(this.account.saves, this.request);
    this.answer = this.account.saves;
  }

  private receive(): void {
    this.settle(receiveSaves(this.known, this.answer ?? []));
    this.request = undefined;
    this.answer = undefined;
    this.phase = "received";
  }

  private put(): void {
    const { save, remove } = toShow(this.known, this.bank);
    for (const phrase of save) this.bank = [{ ...phrase, isRemoved: false }];
    if (remove.length > 0) this.bank = this.bank.map((phrase) => ({ ...phrase, isRemoved: true }));
    const shown = this.known.find(
      ({ state, savedAt }) =>
        (state === "arrived" || state === "shown") && savedAt === this.document?.savedAt,
    );
    if (shown !== undefined) this.tap = this.account.tapOf.get(shown.id) ?? 0;
    this.phase = "put";
  }

  private mark(): void {
    this.known = markShown(this.known);
    this.isInterrupted = false;
    this.phase = "idle";
  }

  private crash(): void {
    this.isInterrupted ||= this.phase === "put";
    this.phase = "idle";
    this.request = undefined;
    this.answer = undefined;
  }

  private settle(record: readonly KnownSave[]): void {
    this.known = settleSaves(record, this.bank, () => {
      const id = `save-${this.account.tapOf.size + 1}`;
      this.account.tapOf.set(id, this.tap);
      return id;
    });
  }

  private shownTaps(): readonly number[] {
    const shown = this.known.filter(({ state }) => state === "shown");
    return shown.map(({ id }) => this.account.tapOf.get(id) ?? 0);
  }

  private hasNoted(tap: number): boolean {
    return this.known.some(
      ({ id, state }) => state === "ended" && this.account.tapOf.get(id) === tap,
    );
  }

  private nextTap(): number {
    this.account.taps += 1;
    this.account.wanted.add(this.account.taps);
    return this.account.taps;
  }
}
