import { expect, test } from "vitest";
import { day0, FakeClock } from "./billing-harness.ts";

test("a sleep that begins late still goes with the hold that was let go for it, and the next one is held", async () => {
  const { clock, passed, sleep } = openClock();
  const release = clock.hold();
  release();
  clock.hold();

  expect(await sleep(2000)).toBe("awake");
  expect(await sleep(140)).toBe("asleep");
  expect(passed()).toBe(2000);
});

test("a second hold does not take a late sleep from the first one", async () => {
  const { clock, passed, sleep } = openClock();
  const releaseFirst = clock.hold();
  const releaseSecond = clock.hold();

  const first = clock.sleep(2000);
  releaseFirst();
  await first;
  expect(await sleep(140)).toBe("asleep");
  expect(passed()).toBe(2000);
  releaseSecond();
  expect(await sleep(1)).toBe("awake");
  expect(passed()).toBe(2141);
});

function openClock() {
  const clock = new FakeClock();
  return {
    clock,
    passed: () => clock.now().getTime() - day0.getTime(),
    sleep: (ms: number) =>
      Promise.race([clock.sleep(ms).then(() => "awake"), aTask().then(() => "asleep")]),
  };
}

function aTask(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve));
}
