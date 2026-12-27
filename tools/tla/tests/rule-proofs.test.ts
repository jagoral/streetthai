import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import {
  isBroken,
  modelProofs,
  RuleProofError,
  rulesIn,
  withBounds,
  withoutRule,
} from "../rule-proofs.ts";

const config = `CONSTANTS
  MAX_SAVES = 2
  WITHOUT = {}

INVARIANTS
  TypeOK
  NoneIsLost

CHECK_DEADLOCK FALSE
`;

describe("rule proofs", () => {
  test.each(Object.entries(modelProofs))("%s has one proof for each rule", (model, { rules }) => {
    const spec = readFileSync(join(import.meta.dirname, `../../../specs/tla/${model}.tla`), "utf8");
    expect(rules.map(({ rule }) => rule).toSorted()).toEqual(rulesIn(spec).toSorted());
  });

  test("takes out one rule and asks only for its promise", () => {
    const proof = { rule: "undo is a new save", breaks: "NoneIsLost", bounds: { MAX_SAVES: 3 } };
    expect(withoutRule(config, proof)).toBe(`CONSTANTS
  MAX_SAVES = 3
  WITHOUT = {"undo is a new save"}

INVARIANTS
  NoneIsLost

CHECK_DEADLOCK FALSE
`);
  });

  test("refuses a promise or a bound that the configuration does not have", () => {
    expect(() => withoutRule(config, { rule: "a", breaks: "Other" })).toThrow(RuleProofError);
    expect(() => withBounds(config, { MAX_TAPS: 1 })).toThrow(RuleProofError);
  });

  test("an error in the model is no proof", () => {
    const broken = "Error: Invariant NoneIsLost is violated.";
    expect(isBroken(12, broken, "NoneIsLost")).toBe(true);
    expect(isBroken(12, broken, "NoneReturns")).toBe(false);
    expect(
      isBroken(75, "Error: CHOOSE x \\in S: P, but no element satisfied P", "NoneIsLost"),
    ).toBe(false);
    expect(isBroken(0, "Model checking completed. No error has been found.", "NoneIsLost")).toBe(
      false,
    );
  });
});
