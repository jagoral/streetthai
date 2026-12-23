import { expect, test } from "vitest";
import { parseStudioPack, phraseGate, StudioPackError } from "../index.ts";
import { pack, phraseCard } from "./builders.ts";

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

test.each([undefined, "paid"])("a phrase labelled %s fails the content check", (access) => {
  const parse = () => parseStudioPack(pack({ phrases: [phraseCard({ access })] }));
  expect(parse).toThrow(StudioPackError);
  expect(parse).toThrow("phrases.0.access");
});
