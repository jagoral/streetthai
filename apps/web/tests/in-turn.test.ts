import { expect, test } from "vitest";
import { inTurnAcrossTabs } from "../src/lib/in-turn.ts";

test("without locks the work starts at once, and work that fails is not done twice", async () => {
  const inTurn = inTurnAcrossTabs("test", () => {
    throw new DOMException("blocked", "SecurityError");
  });
  let runs = 0;
  const failing = inTurn(() => {
    runs += 1;
    return Promise.reject(new Error("the disk is full"));
  });

  await expect(failing).rejects.toThrow("the disk is full");
  expect(runs).toBe(1);
});
