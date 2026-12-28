import { describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import type { CheckoutTotals } from "../src/billing/checkout-totals.ts";
import { daysAfter, learner } from "./billing-harness.ts";
import {
  agree,
  alert,
  buyWords,
  checkout,
  goOn,
  mountDesktopPaywall,
  mountPaywall,
  paysByCard,
  usePaywallPage,
  type PaywallSetup,
} from "./paywall-harness.tsx";
import {
  boxOf,
  expectNoHorizontalOverflow,
  expectReadable,
  expectWordsWhole,
  settle,
} from "./screen-checks.ts";
import { zoomText } from "./zoom-text.ts";

usePaywallPage("streetthai-checkout-popup-test");

const status = checkout.getByRole("status");
const close = checkout.getByRole("button", { name: "Close" });
const words = () => checkout.element().textContent;
/** While there is no alert, `element()` would write an error with the whole page at each look. */
const warning = () => alert.query()?.textContent ?? "";
const vat: CheckoutTotals = {
  total: "$9.99",
  tax: { kind: "known", name: "VAT", amount: "$1.87", beforeTax: "$8.12" },
};

describe("the popup", () => {
  test("says what is paid today and later, for whom, and the tax that Paddle finds", async () => {
    const { paddle } = await openCheckout();
    await expect.poll(words).toContain("From Monday 2 February, 00:00: $9.99 a month.");
    await expect.poll(words).toContain("You pay today $0.00");
    await expect.element(status).toHaveTextContent(`Your account is ${learner.email}.`);
    paddle.emit({ type: "checkout.totals", totals: vat });
    await expect
      .poll(() => status.element().textContent)
      .toMatch(/Includes \$1\.87 VAT\. \$8\.12 before VAT\./);
    paddle.emit({ type: "checkout.totals", totals: { total: "$0.00", tax: { kind: "none" } } });
    await expect.poll(() => status.element().textContent).not.toMatch(/VAT/);
    await expect.poll(words).toContain("You pay today $0.00");
  });

  test("gives Paddle an element in the page, and shapes stand there until the form loads", async () => {
    const { paddle } = await openCheckout({ holdsForm: true });
    const frame = await paddle.opened[0]?.frame;
    expect(frame?.isConnected).toBe(true);
    await expect.poll(() => status.element().textContent).toMatch(/The payment form is loading\./);
    expect(document.querySelector('[data-slot="form-shapes"]')).not.toBeNull();
    expect(frame?.closest("[inert]")).not.toBeNull();

    paddle.emit("checkout.loaded");
    await expect.poll(() => status.element().textContent).not.toMatch(/loading/);
    expect(document.querySelector('[data-slot="form-shapes"]')).toBeNull();
    expect(frame?.closest("[inert]")).toBeNull();
  });

  test("closes after 15 seconds without a form, says so, and hears nothing more", async () => {
    const { paddle, letGo } = await openCheckout({ holdsForm: true });
    letGo();
    await expect
      .element(alert)
      .toHaveTextContent("Could not open checkout. Check your connection and try again.");
    await expect.element(checkout).not.toBeInTheDocument();
    expect(paddle.opened[0]?.signal.aborted).toBe(true);
    paddle.emit("checkout.loaded", "checkout.completed");
    await expect.element(page.getByRole("button", { name: buyWords })).toBeVisible();
  });

  test("keeps the colours it opened with", async () => {
    await openCheckout();
    const popup = checkout.element();
    const before = getComputedStyle(popup).backgroundColor;
    document.documentElement.classList.add("dark");
    expect(getComputedStyle(popup).backgroundColor).toBe(before);
  });
});

describe.each(["phone", "desktop"] as const)("leaving it on a %s", (width) => {
  test("Close and Escape go back to the offer, and a press beside it does not", async () => {
    const { paddle, calls } = await openCheckout({ width });
    await expect.poll(() => checkout.element().contains(document.activeElement)).toBe(true);
    const focused = document.activeElement;
    await userEvent.click(document.elementFromPoint(5, 5) ?? document.body, {
      position: { x: 5, y: 5 },
    });
    await expect.element(checkout).toBeVisible();
    expect(document.activeElement).toBe(focused);
    await userEvent.keyboard("{Escape}");
    await expect.element(checkout).not.toBeInTheDocument();
    const buy = page.getByRole("button", { name: buyWords });
    await expect.element(buy).toHaveFocus();
    await expect.element(alert).not.toBeInTheDocument();

    await buy.click();
    await agree();
    await expect.poll(() => paddle.opened.length).toBe(2);
    await close.click();
    await expect.element(checkout).not.toBeInTheDocument();
    await expect.element(buy).toHaveFocus();
    expect(paddle.opened.map(({ signal }) => signal.aborted)).toEqual([true, true]);
    expect(calls).toEqual([]);
  });

  test("while a payment runs only Close leaves it, and then the server is asked", async () => {
    const { paddle, clock } = await openCheckout({ width });
    paddle.emit(paysByCard);
    await expect.poll(() => status.element().textContent).toMatch(/Paddle is working on it\./);
    await userEvent.keyboard("{Escape}");
    await expect.element(checkout).toBeVisible();

    const letGo = clock.hold();
    await close.click();
    await expect
      .element(page.getByRole("button", { name: "Checking with Paddle..." }))
      .toBeVisible();
    letGo();
    await expect.element(alert).toBeVisible();
    expect(warning()).toContain("We could not see yet whether it worked.");
  });
});

describe("a payment", () => {
  test("that the bank accepts after Close still turns the Pass on", async () => {
    const { server, paddle } = await openCheckout();
    paddle.emit(paysByCard);
    server.freeDaysUntil(daysAfter(7));
    await close.click();
    await expect.element(page.getByText("Your 7 free days have started")).toBeVisible();
  });

  test("is no longer said to run once the Learner is back at the form, but Close still asks", async () => {
    const { paddle } = await openCheckout();
    paddle.emit(paysByCard, "checkout.form_returned");
    await expect.poll(() => status.element().textContent).not.toMatch(/Paddle is working on it\./);
    await close.click();
    await expect.element(alert).toBeVisible();
    expect(warning()).toContain("We could not see yet whether it worked.");
  });

  test("in PayPal's own window is not said to run here, and Close asks the server", async () => {
    const { paddle } = await openCheckout();
    paddle.emit({ type: "checkout.payment_started", inOwnWindow: true });
    await expect.poll(() => status.element().textContent).not.toMatch(/Paddle is working on it\./);
    await close.click();
    await expect.element(alert).toBeVisible();
    expect(warning()).toContain("We could not see yet whether it worked.");
  });

  test("that the Learner stopped leaves nothing to ask about", async () => {
    const { paddle } = await openCheckout();
    paddle.emit(paysByCard, "checkout.payment_stopped");
    await close.click();
    await expect.element(page.getByRole("button", { name: buyWords })).toHaveFocus();
    await expect.element(alert).not.toBeInTheDocument();
  });

  test("cannot have started when Paddle fails before its form", async () => {
    const { paddle } = await openCheckout({ holdsForm: true });
    paddle.emit("checkout.error");
    await expect.poll(warning).toContain("Could not open checkout.");
  });
});

test("the focus goes to the title when the card comes", async () => {
  await openCheckout();
  await expect.element(checkout.getByRole("heading", { level: 2 })).toHaveFocus();
});

test("with large text the card opens at the top, where it says what is paid", async () => {
  await openCheckout({ size: { width: 360, height: 640 }, zoom: 2, signedInAs: learner });
  await expect.element(checkout.getByRole("heading", { level: 2 })).toHaveFocus();
  const popup = checkout.element();
  await settle(popup);
  const room = document.querySelector('[data-slot="checkout"]')?.parentElement;
  expect(room?.scrollHeight).toBeGreaterThan(room?.clientHeight ?? 0);
  expect(room?.scrollTop).toBe(0);
});

describe.each(["light", "dark"] as const)("in %s", (theme) => {
  test.each([
    { size: [360, 640], zoom: 2 },
    { size: [390, 844], zoom: 1 },
    { size: [1280, 800], zoom: 1 },
  ] as const)("at $size and zoom $zoom the agreement fits and reads", async ({ size, zoom }) => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    const [width, height] = size;
    if (width < 1024) await page.viewport(width, height);
    if (zoom !== 1) await zoomText(zoom);
    await (width < 1024
      ? mountPaywall({ signedInAs: learner })
      : mountDesktopPaywall({ signedInAs: learner }, { width, height }));
    await page.getByRole("button", { name: buyWords }).click();
    await goOn.click();
    const popup = checkout.element();
    await settle(popup);
    expectNoHorizontalOverflow(popup);
    expectWordsWhole(popup);
    expectReadable(popup);
    const body = document.querySelector('[data-slot="checkout"]') ?? popup;
    const room = width < 1024 ? (body.parentElement ?? popup) : popup;
    expect(boxOf(room).height).toBeGreaterThan(height * 0.4);
    goOn.element().scrollIntoView({ block: "end" });
    expect(boxOf(goOn.element()).bottom).toBeLessThanOrEqual(height);
  });

  test.each([
    { size: [320, 568], zoom: 1 },
    { size: [360, 780], zoom: 2 },
    { size: [390, 844], zoom: 1 },
    { size: [1024, 600], zoom: 1 },
    { size: [1280, 800], zoom: 1 },
  ] as const)(
    "at $size and zoom $zoom it fits, reads, and Close stays in view",
    async ({ size, zoom }) => {
      document.documentElement.classList.toggle("dark", theme === "dark");
      const [width, height] = size;
      const { paddle } = await openCheckout({
        width: width < 1024 ? "phone" : "desktop",
        size: { width, height },
        zoom,
        signedInAs: { ...learner, email: `${"long".repeat(14)}@example.com` },
      });
      paddle.emit({ type: "checkout.totals", totals: vat });
      const frame = await paddle.opened[0]?.frame;
      const form = document.createElement("div");
      form.style.height = "720px";
      frame?.append(form);
      await expect
        .poll(() => status.element().textContent)
        .toMatch(/Includes \$1\.87 VAT\. \$8\.12 before VAT\./);

      const popup = checkout.element();
      await settle(popup);
      expectNoHorizontalOverflow(popup);
      expectReadable(popup);
      form.scrollIntoView({ block: "end" });
      const button = boxOf(close.element());
      expect(Math.min(button.width, button.height)).toBeGreaterThanOrEqual(44);
      expect(button.top).toBeGreaterThanOrEqual(boxOf(popup).top);
      expect(boxOf(popup).top).toBeGreaterThanOrEqual(0);
      expect(boxOf(form).bottom).toBeLessThanOrEqual(height);
    },
  );
});

interface CheckoutSetup extends PaywallSetup {
  width?: "phone" | "desktop";
  size?: { readonly width: number; readonly height: number };
  zoom?: number;
  /** Paddle's form stays away, and the clock stands still, until the test says so. */
  holdsForm?: boolean;
}

async function openCheckout({
  width = "phone",
  size,
  zoom = 1,
  holdsForm = false,
  ...setup
}: CheckoutSetup = {}) {
  if (width === "phone" && size !== undefined) await page.viewport(size.width, size.height);
  if (zoom !== 1) await zoomText(zoom);
  const buyer = { signedInAs: learner, ...setup };
  const mounted =
    width === "phone" ? await mountPaywall(buyer) : await mountDesktopPaywall(buyer, size);
  mounted.paddle.loadsAtOnce = !holdsForm;
  const letGo = holdsForm ? mounted.clock.hold() : () => {};
  await page.getByRole("button", { name: buyWords }).click();
  await agree();
  await expect.poll(() => mounted.paddle.opened.length).toBe(1);
  return { ...mounted, letGo };
}
