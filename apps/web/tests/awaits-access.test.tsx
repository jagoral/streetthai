import { createRoot } from "react-dom/client";
import { expect, onTestFinished, test } from "vitest";
import { page } from "vitest/browser";
import {
  PAID_ACCESS_WAIT_MS,
  useAwaitsPaidAccess,
  type LastAccess,
} from "../src/billing/last-access.ts";
import { framesPassed } from "./screen-checks.ts";

test("a screen waits two seconds for the access of a Learner who had the Pass, and no longer", async () => {
  const { waits, passTime } = mountWaiting(true);
  await expect.element(page.getByText("waits")).toBeVisible();
  await expect.poll(() => waits).toEqual([PAID_ACCESS_WAIT_MS]);
  expect(PAID_ACCESS_WAIT_MS).toBe(2_000);
  passTime();
  await expect.element(page.getByText("shows")).toBeVisible();
});

test("a screen does not wait for a Learner who had none, or whom the device does not know", async () => {
  for (const hadPass of [false, undefined]) {
    mountWaiting(hadPass);
    await framesPassed();
    expect(page.getByText("waits").query()).toBeNull();
  }
});

/** A screen whose access never becomes known, on a clock that the test moves. */
function mountWaiting(hadPass: boolean | undefined) {
  const time = Promise.withResolvers<void>();
  const waits: number[] = [];
  const last: LastAccess = {
    read: () => (hadPass === undefined ? undefined : { hasPaidAccess: hadPass, passEndedAt: null }),
  };
  const clock = {
    sleep(ms: number) {
      waits.push(ms);
      return time.promise;
    },
  };
  function Screen() {
    return <p>{useAwaitsPaidAccess(undefined, last, clock) ? "waits" : "shows"}</p>;
  }
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  root.render(<Screen />);
  onTestFinished(() => {
    root.unmount();
    container.remove();
  });
  return { waits, passTime: () => time.resolve() };
}
