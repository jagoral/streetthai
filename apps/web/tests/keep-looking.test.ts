import { createWideEventLogger } from "@streetthai/logging";
import { expect, test } from "vitest";
import { keepLooking } from "../src/server/keep-looking.ts";

const start = Date.UTC(2026, 11, 28, 5);
const now = () => new Date(start);

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

function openLooks(answers: readonly (() => Promise<Date | null>)[]) {
  const waits: number[] = [];
  const lines: string[] = [];
  let looks = 0;
  const wake = keepLooking(
    async () => {
      looks += 1;
      return (answers[looks - 1] ?? (async () => null))();
    },
    {
      now,
      setTimer: (_act, waitMs) => {
        waits.push(waitMs);
        return () => {};
      },
      logger: createWideEventLogger({ now, write: (line) => lines.push(line) }),
    },
  );
  return { wake, waits, lines, looks: () => looks };
}

test("the next look comes when the last one said, and at least every hour", async () => {
  const { wake, waits } = openLooks([
    async () => new Date(start + 10 * 60_000),
    async () => new Date(start + 24 * 60 * 60_000),
  ]);
  wake();
  await settle();
  wake();
  await settle();

  expect(waits).toEqual([10 * 60_000, 60 * 60_000]);
});

test("a look that fails is written down and comes again after five minutes", async () => {
  const { wake, waits, lines } = openLooks([
    async () => {
      throw new RangeError("the database is away");
    },
  ]);
  wake();
  await settle();

  expect(waits).toEqual([5 * 60_000]);
  expect(JSON.parse(lines[0] ?? "{}")).toMatchObject({ op: "pass.look", error: true });
});

test("a call during a look starts one more after it, and never two at once", async () => {
  let finish: (() => void) | undefined;
  const { wake, looks } = openLooks([
    () =>
      new Promise((resolve) => {
        finish = () => resolve(null);
      }),
  ]);
  wake();
  wake();
  wake();
  expect(looks()).toBe(1);
  finish?.();
  await settle();

  expect(looks()).toBe(2);
});
