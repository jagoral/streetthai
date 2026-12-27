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
import { confirmOnlyStored, endAlike, keepWhatNewerNoted, noteTwice } from "./device-walks.ts";

/**
 * Walks two devices of one account through the steps of `specs/tla/SavedSync.tla`, on the real functions, and
 * asks for the same promises once all have exchanged.
 */

const steps = [
  "save",
  "undo",
  "remove",
  "carryOut",
  "send",
  "apply",
  "receive",
  "put",
  "mark",
  "crash",
  "loseBank",
] as const;
type Step = (typeof steps)[number];

const phraseId = "hello";

test.each([
  ["a fact that is noted again is not new", noteTwice],
  ["two devices end with the same progress, and nothing is missing", endAlike],
  ["what is confirmed is in the account, at every moment", confirmOnlyStored],
  ["what a newer version noted is never lost while older ones write", keepWhatNewerNoted],
])("%s", (_, walk) => {
  expect(() => walk(3_000)).not.toThrow();
});

test("no save is lost and no removed one returns, in any order of the steps", () => {
  assert(
    property(
      array(tuple(constantFrom(0, 1), constantFrom(...steps)), { maxLength: 80, size: "max" }),
      expectPromises,
    ),
    { seed: 20261227, numRuns: 20_000 },
  );
});

const exchange = "send apply receive put mark";

/** Walks that TLC found, too rare for the random ones. `0` is the phone and `1` the laptop. */
test.each([
  [
    "the app goes away while it shows a save that another device then removes",
    [
      [0, `save carryOut ${exchange}`],
      [1, "send apply receive put crash"],
      [0, `remove carryOut ${exchange}`],
      [1, exchange],
    ],
  ],
  [
    "an Undo on both devices, which gives two saves one time",
    [
      [0, `save carryOut ${exchange}`],
      [1, exchange],
      [0, `remove carryOut ${exchange} undo carryOut send apply`],
      [1, "remove carryOut send apply receive undo put carryOut"],
      [1, "send apply receive remove put carryOut"],
    ],
  ],
] satisfies [string, [number, string][]][])("%s", (_, turns) => {
  const walk = turns.flatMap(([device, taken]) =>
    taken.split(" ").map((step): [number, Step] => {
      const known = steps.find((one) => one === step);
      if (known === undefined) throw new Error(`No step "${step}".`);
      return [device, known];
    }),
  );
  expect(() => expectPromises(walk)).not.toThrow();
});

function expectPromises(walk: readonly (readonly [number, Step])[]): void {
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
}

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

/** A tap on Save that is noted and not carried out yet, and the taps whose saves the Learner saw then. */
interface WaitingTap {
  step: "save" | "undo" | "remove";
  saw: readonly number[];
}

class Device {
  known: readonly KnownSave[] = [];
  bank: readonly BankPhrase[] = [];
  private tap = 0;
  private request: readonly AccountSave[] | undefined;
  private answer: readonly AccountSave[] | undefined;
  private phase: "idle" | "received" | "put" = "idle";
  private isInterrupted = false;
  private waiting: WaitingTap | undefined;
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
    else if (step === "save" || step === "undo" || step === "remove") this.noteTap(step);
    else if (step === "put" && this.phase === "received") this.putOrStop();
    else if (step === "mark" && this.phase === "put") this.mark();
    else if (this.phase === "idle") this.takeWhileIdle(step);
  }

  exchange(): void {
    if (this.phase === "received") this.putOrStop();
    if (this.phase === "put") this.mark();
    this.carryOut();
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
    if (step === "carryOut") this.carryOut();
    if (this.waiting !== undefined) return;
    if (step === "send" && this.request === undefined && this.answer === undefined) this.send();
    if (step === "receive" && this.answer !== undefined) this.receive();
    if (step === "loseBank") this.loseBank();
  }

  /** Remembers what the Learner saw. While an exchange runs, the tap waits. */
  private noteTap(step: WaitingTap["step"]): void {
    if (this.waiting !== undefined || (step === "remove") !== this.isSaved) return;
    if (step === "undo" && this.document === undefined) return;
    const isShown = ({ state }: KnownSave) =>
      state === "shown" || (this.phase === "put" && state === "arrived");
    const shown = this.known.filter(isShown).map(({ id }) => this.account.tapOf.get(id) ?? 0);
    this.waiting = { step, saw: [this.tap, ...shown] };
  }

  private carryOut(): void {
    const tap = this.waiting;
    this.waiting = undefined;
    if (tap?.step === "save" && !this.isSaved) this.save();
    if (tap?.step === "undo" && this.document?.isRemoved === true) this.undo(this.document);
    if (tap?.step === "remove") this.remove(tap.saw);
  }

  private putOrStop(): void {
    if (this.waiting === undefined) this.put();
    else this.phase = "idle";
  }

  /** The browser drops the database, once the record knows all that was in it. */
  private loseBank(): void {
    const isSettled = settleSaves(this.known, this.bank, () => "new").every(
      (save, index) => save === this.known[index],
    );
    if (isSettled) this.bank = [];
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

  private remove(saw: readonly number[]): void {
    this.bank = this.bank.map((phrase) => ({ ...phrase, isRemoved: true }));
    if (this.isInterrupted && this.known.some(({ state }) => state === "arrived")) {
      this.account.isForgotten = true;
    }
    for (const tap of saw) {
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
    this.settle(this.known);
    this.known = receiveSaves(this.known, this.answer ?? []);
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
