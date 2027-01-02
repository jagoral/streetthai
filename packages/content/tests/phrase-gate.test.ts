import { expect, test } from "vitest";
import { phraseGate } from "../index.ts";

test.each([
  { access: "free", paid: undefined, gate: "open" },
  { access: "free", paid: false, gate: "open" },
  { access: "free", paid: true, gate: "open" },
  { access: "pass", paid: undefined, gate: "unknown" },
  { access: "pass", paid: false, gate: "locked" },
  { access: "pass", paid: true, gate: "open" },
] as const)("a $access phrase with paid access $paid is $gate", ({ access, paid, gate }) => {
  const entitlement = paid === undefined ? undefined : { hasPaidAccess: paid };
  expect(phraseGate({ access }, entitlement)).toBe(gate);
});

test("rule 4: a phrase that a talk has taught is open without the Pass, where a screen asks for that", () => {
  const nothingPaid = { hasPaidAccess: false };
  expect(phraseGate({ access: "pass" }, nothingPaid, true)).toBe("open");
  expect(phraseGate({ access: "pass" }, undefined, true)).toBe("open");
  expect(phraseGate({ access: "pass" }, nothingPaid, false)).toBe("locked");
});
