import { describe, expect, test } from "vitest";
import { page } from "vitest/browser";
import { holdPayment, isPaying } from "../src/lib/payment-hold.ts";
import {
  daysAfter,
  learner,
  openTestConnection,
  type FakeBillingServer,
} from "./billing-harness.ts";
import {
  alert,
  buyWords,
  checkout,
  consent,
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
  "We couldn't confirm your payment. Check your email for a Paddle receipt before trying again. If you have one, contact us.";

describe("a tab that is lost after the payment, while Paddle's message is late", () => {
  test("does not lead to a second payment, however often somebody tries", async () => {
    const device = oneDevice();
    const lost = await pay(device);
    lost.clock.hold();
    lost.paddle.emit(paysByCard, "checkout.completed");
    lost.leave();

    for (const _ of ["at once", "once more"]) {
      const { paddle, leave } = await order(device);
      await expect.element(page.getByText("Payment received", { exact: true })).toBeVisible();
      await expect.element(page.getByText(/you don't need to buy again/)).toBeVisible();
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
      .element(page.getByRole("button", { name: "Activating your pass..." }))
      .toBeVisible();
    server.passUntil(daysAfter(90));
    letGo();
    await expect.element(page.getByText("Your 90-Day Thailand Pass is on")).toBeVisible();
    expect(paddle.opened).toHaveLength(0);
  });

  test("holds back only the account that paid", async () => {
    const device = oneDevice();
    const lost = await pay(device);
    lost.paddle.emit(paysByCard);
    lost.leave();
    const other = { ...learner, learnerId: "learner-2", email: "ben@example.com" };
    const { paddle } = await order({ ...device, signedInAs: other });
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
  await expect.element(consent).not.toBeChecked();

  await tapBuy();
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
    await expect.poll(() => paddle.opened.length).toBe(1);
  },
);

test("an extension that has not arrived holds back a second one", async () => {
  const device = oneDevice();
  const extend = { ...device, serve: until(30) };
  const lost = await mountPaywall({ ...extend, signedInAs: learner });
  await tapExtend();
  await expect.poll(() => lost.paddle.opened.length).toBe(1);
  lost.clock.hold();
  lost.paddle.emit(paysByCard, "checkout.completed");
  lost.leave();

  const late = await mountPaywall({ ...extend, signedInAs: learner });
  await tapExtend();
  await expect.element(page.getByText("Payment received", { exact: true })).toBeVisible();
  expect(late.paddle.opened).toHaveLength(0);
  late.leave();

  const arrived = await mountPaywall({ ...device, serve: until(120), signedInAs: learner });
  await tapExtend();
  await expect.poll(() => arrived.paddle.opened.length).toBe(1);
});

test("while a payment is open in another tab, a second one does not open", async () => {
  const end = holdPayment();
  const { paddle } = await order();
  await expect
    .element(alert)
    .toHaveTextContent(
      "A payment is open in another tab. Finish it or close it first, and then buy here.",
    );
  expect(paddle.opened).toHaveLength(0);
  end();
  await expect.poll(() => isPaying()).toBe(false);
  await buy.click();
  await expect.element(checkout).toBeVisible();
  expect(paddle.opened).toHaveLength(1);
  expect(await isPaying(), "other tabs can see it").toBe(true);
});

function until(days: number): (server: FakeBillingServer) => void {
  return (server) => server.passUntil(daysAfter(days));
}

/** What stays when a tab is gone. */
function oneDevice(): Pick<PaywallSetup, "payments" | "connection"> {
  return { payments: memoryNotes(), connection: openTestConnection(dbName) };
}

/** Opens Paddle's form, in a tab that the test then loses. */
async function pay(setup: PaywallSetup): Promise<MountedPaywall> {
  const mounted = await order(setup);
  await expect.poll(() => mounted.paddle.opened.length).toBe(1);
  return mounted;
}

async function order(setup: PaywallSetup = {}): Promise<MountedPaywall> {
  const mounted = await mountPaywall({ signedInAs: learner, ...setup });
  await tapBuy();
  return mounted;
}

async function tapBuy(): Promise<void> {
  await consent.click();
  await buy.click();
}

async function tapExtend(): Promise<void> {
  await consent.click();
  await page.getByRole("button", { name: "Extend by 90 days - $19.99" }).click();
}
