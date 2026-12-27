import { expect, test } from "vitest";
import { inTurnAcrossTabs } from "../src/lib/in-turn.ts";

test("two tabs work one after the other, also when the first one fails", async () => {
  const one = inTurnAcrossTabs("in-turn-test");
  const other = inTurnAcrossTabs("in-turn-test");
  const { promise: hold, reject: fail } = Promise.withResolvers<void>();
  const { promise: hasStarted, resolve: start } = Promise.withResolvers<void>();
  const steps: string[] = [];

  const first = one(() => {
    steps.push("first starts");
    start();
    return hold;
  });
  const second = other(async () => void steps.push("second"));
  await hasStarted;
  steps.push("first fails");
  fail(new Error("the disk is full"));

  await expect(first).rejects.toThrow("the disk is full");
  await second;
  expect(steps).toEqual(["first starts", "first fails", "second"]);
});
