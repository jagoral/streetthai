/** What proves that a model can fail: without `rule`, TLC must find the promise `breaks` broken. */
export interface RuleProof {
  readonly rule: string;
  readonly breaks: string;
  readonly bounds?: Bounds;
}

/** Constants of a model that differ from its `.cfg`, by name. */
export type Bounds = Readonly<Record<string, number | string>>;

/** One model: the bounds within which it must hold, and one proof for each of its rules. */
export interface ModelProofs {
  readonly holdsWithin: readonly Bounds[];
  /** Bounds that take minutes, for CI. `check-rules.ts --wide` checks only these. */
  readonly holdsWidely: readonly Bounds[];
  /**
   * Invariants named `Never...` that the full set of rules must break. They show that the good endings can be
   * reached, because a model in which nothing arrives would keep every promise.
   */
  readonly reaches: readonly string[];
  readonly rules: readonly RuleProof[];
}

const everyResult = '{"unsaid", "passed", "unsure", "failed"}';

/** The proofs by the name of the model in `specs/tla/`. */
export const modelProofs: Readonly<Record<string, ModelProofs>> = {
  SavedNotes: {
    holdsWithin: [{}],
    holdsWidely: [],
    reaches: [],
    rules: [{ rule: "a refusal that nobody was told of keeps the note", breaks: "ShownIsThere" }],
  },
  SavedSync: {
    holdsWithin: [{}, { MAX_CRASHES: 0, MAX_LOST_BANKS: 1 }],
    holdsWidely: [
      { MAX_CRASHES: 0, MAX_LOST_RECORDS: 1 },
      { MAX_CRASHES: 0, MAX_SAVES: 3 },
    ],
    reaches: ["NeverEndsSaved", "NeverEndsRemoved"],
    rules: [
      { rule: "undo is a new save", breaks: "NoneIsLost" },
      { rule: "a removal ends only what was shown", breaks: "NoneIsLost" },
      { rule: "a removal ends every save that was shown", breaks: "NoneReturns" },
      { rule: "missing is not removed", breaks: "NoneIsLost", bounds: { MAX_LOST_BANKS: 1 } },
      { rule: "the Memory Bank is written before the record says so", breaks: "NoneReturns" },
      { rule: "taps wait for the exchange", breaks: "NoneIsLost" },
      { rule: "a tap that waits goes before the exchange", breaks: "NoneIsLost" },
      { rule: "only what was on the screen counts as shown", breaks: "NoneIsLost" },
    ],
  },
  LineChecks: {
    holdsWithin: [
      {},
      { RESULTS: everyResult, MAX_CHECKS: 2, MAX_LOST_ANSWERS: 1 },
      { LAST_DAY: 2, MAX_CHECKS: 2, MAX_LOST_STORES: 1, MAX_ROLLBACKS: 1, MAX_OLD_TABS: 1 },
    ],
    holdsWidely: [
      { RESULTS: everyResult },
      { MAX_LOST_ANSWERS: 1 },
      { LAST_DAY: 3, MAX_CHECKS: 2, MAX_LOST_STORES: 1, MAX_ROLLBACKS: 1, MAX_OLD_TABS: 1 },
    ],
    reaches: ["NeverEndsHigh", "NeverEndsAfterAFail"],
    rules: [
      { rule: "the days of both sides are put together", breaks: "NoCheckIsLost" },
      { rule: "the worst check of a day counts", breaks: "AsOnOneDevice" },
      { rule: "a return that is not due moves nothing up", breaks: "OneStepADay" },
      { rule: "a first check finds a new line", breaks: "AsOnOneDevice" },
      {
        rule: "a line that could not be said is no mistake",
        breaks: "AsOnOneDevice",
        bounds: { RESULTS: everyResult, MAX_CHECKS: 2 },
      },
      {
        rule: "what the store no longer holds is not removed",
        breaks: "NoCheckIsLost",
        bounds: { LAST_DAY: 2, MAX_CHECKS: 2, MAX_LOST_STORES: 1 },
      },
      {
        rule: "a check that is made while a request is on its way goes on waiting",
        breaks: "ConfirmedIsStored",
      },
      {
        rule: "what a server cannot read goes on waiting",
        breaks: "ConfirmedIsStored",
        bounds: { LAST_DAY: 2, MAX_CHECKS: 2, MAX_ROLLBACKS: 1 },
      },
      {
        rule: "a server keeps what it cannot read",
        breaks: "ConfirmedIsStored",
        bounds: { LAST_DAY: 2, MAX_CHECKS: 2, MAX_ROLLBACKS: 1 },
      },
      {
        rule: "an older app keeps what it cannot read",
        breaks: "NoCheckIsLost",
        bounds: { LAST_DAY: 2, MAX_CHECKS: 2, MAX_LOST_STORES: 1, MAX_OLD_TABS: 1 },
      },
    ],
  },
  AccountAreas: {
    holdsWithin: [
      {},
      { MAX_FACTS: 1, MAX_SIGN_INS: 3 },
      { MAX_OLD_WRITES: 1, MAX_LOST_KEYS: 0, MAX_CRASHES: 0 },
      { OLD_RELEASE: 1, MAX_LOST_KEYS: 0, MAX_CRASHES: 0 },
    ],
    holdsWidely: ["{}", "{1}", "{2}", "{1, 2}"].map((GUEST_LEARNS) => ({
      MAX_SIGN_INS: 3,
      MAX_REMOVALS: 0,
      GUEST_LEARNS,
    })),
    reaches: ["NeverBothServed", "NeverJoinsAfterYes"],
    rules: [
      { rule: "each area has its own names", breaks: "OnlyTheirOwn" },
      { rule: "the owner is written before the session", breaks: "OnlyTheirOwn" },
      { rule: "signing in reads the owner again under the lock", breaks: "OnlyTheirOwn" },
      { rule: "signing out opens an empty area", breaks: "StartsEmpty" },
      { rule: "a tab that stayed open during a loss writes nothing", breaks: "OnlyTheirOwn" },
      { rule: "after a loss the databases of later areas are looked for", breaks: "NothingIsLost" },
      { rule: "an area is deleted only when all of it was sent", breaks: "NothingIsLost" },
      { rule: "an area is deleted only when no tab holds it", breaks: "NothingIsLost" },
      { rule: "only an area with an owner can be removed", breaks: "OnlyTheirOwnIsGivenUp" },
      { rule: "a removed area is never opened again", breaks: "NothingIsLost" },
      {
        rule: "what was learned while nobody was signed in is asked about",
        breaks: "OnlyTheirOwn",
      },
      {
        rule: "what may be of somebody is offered to nobody else",
        breaks: "OnlyTheirOwnIsOffered",
        bounds: { MAX_OLD_WRITES: 1, MAX_LOST_KEYS: 0, MAX_CRASHES: 0 },
      },
      {
        rule: "an answer counts only while the sign-in that asked lasts",
        breaks: "OnlyTheirOwnIsOffered",
      },
      {
        rule: "an area that was left after a session had ended is looked into",
        breaks: "AllGetsHome",
      },
      {
        rule: "what the owner had learned is noted when their session ends",
        breaks: "OnlyTheirOwnIsOffered",
      },
      {
        rule: "an area of which something could not be noted is offered only to its owner",
        breaks: "OnlyTheirOwnIsOffered",
        bounds: { OLD_RELEASE: 1, MAX_LOST_KEYS: 0, MAX_CRASHES: 0 },
      },
      {
        rule: "what an account has learned is hidden once its session has ended",
        breaks: "HiddenWithoutSignIn",
      },
    ],
  },
  PassMonthly: {
    holdsWithin: [{}],
    holdsWidely: [{ MAX_TIME: 6, MAX_CHANGES: 9 }],
    reaches: ["NeverTwoMonths", "NeverGivenBack", "NeverOnAgain"],
    rules: [
      { rule: "the newest message wins", breaks: "TheRowNeverGoesBack" },
      { rule: "a refused payment opens nothing", breaks: "OpenIsPaid" },
      { rule: "a cancel is written down before Paddle is asked", breaks: "NothingAfterACancel" },
      { rule: "a payment after a cancel goes back", breaks: "NothingAfterACancel" },
      { rule: "a payment goes back before its subscription ends", breaks: "NothingAfterACancel" },
      { rule: "the row is brought up to date before a subscription ends", breaks: "OpenIsPaid" },
      { rule: "a cancel that Paddle refused is asked again", breaks: "CancelInTimeTakesNothing" },
      { rule: "one subscription for one account", breaks: "OnePaymentForEachMonth" },
      { rule: "free days are given once", breaks: "FreeDaysOnce" },
      { rule: "a deleted account pays nothing", breaks: "NothingAfterADeletion" },
      { rule: "the server looks at Paddle by itself", breaks: "PaidIsOpen" },
      { rule: "an unknown account is not a deleted one", breaks: "NobodyIsEndedByMistake" },
      { rule: "only one place ends subscriptions", breaks: "NobodyIsEndedByMistake" },
      {
        rule: "one hour more while the payment is on its way",
        breaks: "NoLockInThePaymentHour",
      },
    ],
  },
};

/**
 * Which checks belong to the part that `--part 2/4` names. It counts on over all lists that it is given, so that each check
 * is in exactly one part. Without `--part` that is all of them.
 */
export function partOf(args: readonly string[]): <T>(checks: readonly T[]) => readonly T[] {
  const at = args.indexOf("--part");
  const [, part, parts] = /^(\d+)\/(\d+)$/.exec(at < 0 ? "1/1" : (args[at + 1] ?? "")) ?? [];
  const [own, all] = [Number(part), Number(parts)];
  if (!(own >= 1 && own <= all)) throw new RuleProofError("--part needs a number such as 2/4.");
  let count = 0;
  return (checks) => checks.filter(() => count++ % all === own - 1);
}

/** The rules that a model names in its set `Rules`. */
export function rulesIn(spec: string): readonly string[] {
  const set = /^Rules == \{([^}]*)\}/m.exec(spec)?.[1];
  if (set === undefined) throw new RuleProofError("The model has no set `Rules`.");
  return [...set.matchAll(/"([^"]+)"/g)].flatMap(([, rule]) => rule ?? []);
}

/** The same configuration with other bounds. A constant that it does not have is an error. */
export function withBounds(config: string, bounds: Bounds): string {
  return Object.entries(bounds).reduce(
    (text, [name, value]) =>
      replaceOnce(text, new RegExp(`^  ${name} = .*$`, "m"), `  ${name} = ${value}`),
    config,
  );
}

/** The configuration that takes out one rule and asks only for the promise that the rule keeps. */
export function withoutRule(config: string, { rule, breaks, bounds = {} }: RuleProof): string {
  const promised = /^INVARIANTS\n((?: {2}\w+\n)+)/m.exec(config)?.[1]?.trim().split(/\s+/) ?? [];
  if (!promised.includes(breaks)) {
    throw new RuleProofError(`The configuration does not promise ${breaks}.`);
  }
  const taken = replaceOnce(
    withBounds(config, bounds),
    /^ {2}WITHOUT = \{\}$/m,
    `  WITHOUT = {"${rule}"}`,
  );
  return onlyInvariant(taken, breaks);
}

/** The configuration that asks for one invariant and no other. */
export function onlyInvariant(config: string, name: string): string {
  return replaceOnce(config, /^INVARIANTS\n(?: {2}\w+\n)+/m, `INVARIANTS\n  ${name}\n`);
}

/**
 * Whether TLC found the promise broken. An error in the model itself also ends TLC with a failure, and
 * proves nothing.
 */
export function isBroken(exitCode: number, output: string, promise: string): boolean {
  return exitCode === violated && output.includes(`Invariant ${promise} is violated`);
}

/** A model, its configuration and its proofs do not fit together. */
export class RuleProofError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RuleProofError";
  }
}

/** The exit code of TLC for a broken invariant. */
const violated = 12;

function replaceOnce(text: string, pattern: RegExp, replacement: string): string {
  if (!pattern.test(text)) {
    throw new RuleProofError(`The configuration has no line like ${String(pattern)}.`);
  }
  return text.replace(pattern, () => replacement);
}
