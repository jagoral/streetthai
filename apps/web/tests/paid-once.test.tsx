import { describe, expect, test } from "vitest";
import { page } from "vitest/browser";
import { holdPayment, isPaying } from "../src/lib/payment-hold.ts";
import { daysAfter, learner, openTestConnection } from "./billing-harness.ts";
import {
  agree,
  alert,
  buyWords,
  checkout,
  memoryNotes,
  mountPaywall,
  paysByCard,
  usePaywallPage,
  type MountedPaywall,
  type PaywallSetup,
} from "./paywall-harness.tsx";

const dbName = "streetthai-paid-once-test";
usePaywallPage(dbName);

const buy = page.getByRole("button", { name: buyWords });
const unclear =
  "We could not see yet whether it worked. Look at Settings again in a few minutes before you try once more. If nothing has changed there, write to us.";

describe("a tab that is lost after the payment, while Paddle's message is late", () => {
  test("does not lead to a second payment, however often somebody tries", async () => {
    const device = oneDevice();
    const lost = await pay(device);
    lost.clock.hold();
    lost.paddle.emit(paysByCard, "checkout.completed");
    lost.leave();

    for (const _ of ["at once", "once more"]) {
      const { paddle, leave } = await order(device);
      await expect
        .element(page.getByText("This takes a little longer", { exact: true }))
        .toBeVisible();
      await expect.element(page.getByText(/you don't need to do this again/)).toBeVisible();
      expect(paddle.opened).toHaveLength(0);
      leave();
    }
  });

  test("turns the Pass on when the message comes during the wait", async () => {
    const device = oneDevice();
    const lost = await pay(device);
    lost.clock.hold();
    lost.paddle.emit(paysByCard, "checkout.completed");
    lost.leave();

    const { server, clock, paddle } = await mountPaywall({ ...device, signedInAs: learner });
    const letGo = clock.hold();
    await tapBuy();
    await expect
      .element(page.getByRole("button", { name: "Starting your free days..." }))
      .toBeVisible();
    server.freeDaysUntil(daysAfter(7));
    letGo();
    await expect.element(page.getByText("Your 7 free days have started")).toBeVisible();
    expect(paddle.opened).toHaveLength(0);
  });

  test("holds back only the account that paid", async () => {
    const device = oneDevice();
    const lost = await pay(device);
    lost.paddle.emit(paysByCard);
    lost.leave();
    const other = { ...learner, learnerId: "learner-2", email: "ben@example.com" };
    const { paddle } = await order({ ...device, signedInAs: other });
    await agree();
    await expect.poll(() => paddle.opened.length).toBe(1);
  });
});

test("a tab that is lost while the payment runs leads to a check first, and only then to a new try", async () => {
  const device = oneDevice();
  const lost = await pay(device);
  lost.paddle.emit(paysByCard);
  lost.leave();

  const { paddle } = await order(device);
  await expect.element(alert).toHaveTextContent(unclear);
  expect(paddle.opened).toHaveLength(0);

  await tapBuy();
  await agree();
  await expect.poll(() => paddle.opened.length).toBe(1);
});

test.each(["checkout.payment_failed", "checkout.payment_stopped"] as const)(
  "after %s nothing holds back the next try",
  async (event) => {
    const device = oneDevice();
    const lost = await pay(device);
    lost.paddle.emit(paysByCard, event);
    lost.leave();
    const { paddle } = await order(device);
    await agree();
    await expect.poll(() => paddle.opened.length).toBe(1);
  },
);

test("while a payment is open in another tab, a second one does not open", async () => {
  const end = holdPayment();
  const { paddle } = await order();
  await expect
    .element(alert)
    .toHaveTextContent(
      "A payment is open in another tab. Finish it or close it first, and then try again here.",
    );
  expect(paddle.opened).toHaveLength(0);
  end();
  await expect.poll(() => isPaying()).toBe(false);
  await buy.click();
  await expect.element(checkout).toBeVisible();
  await agree();
  await expect.poll(() => paddle.opened.length).toBe(1);
  expect(await isPaying(), "other tabs can see it").toBe(true);
});

/** What stays when a tab is gone. */
function oneDevice(): Pick<PaywallSetup, "payments" | "connection"> {
  return { payments: memoryNotes(), connection: openTestConnection(dbName) };
}

/** Opens Paddle's form, in a tab that the test then loses. */
async function pay(setup: PaywallSetup): Promise<MountedPaywall> {
  const mounted = await order(setup);
  await agree();
  await expect.poll(() => mounted.paddle.opened.length).toBe(1);
  return mounted;
}

async function order(setup: PaywallSetup = {}): Promise<MountedPaywall> {
  const mounted = await mountPaywall({ signedInAs: learner, ...setup });
  await tapBuy();
  return mounted;
}

async function tapBuy(): Promise<void> {
  await buy.click();
}
