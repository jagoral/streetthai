import { describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import type { CheckoutTotals } from "../src/billing/checkout-totals.ts";
import { daysAfter, learner } from "./billing-harness.ts";
import {
  alert,
  buyWords,
  checkout,
  consent,
  mountDesktopPaywall,
  mountPaywall,
  paysByCard,
  usePaywallPage,
  type PaywallSetup,
} from "./paywall-harness.tsx";
import { boxOf, expectNoHorizontalOverflow, expectReadable, settle } from "./screen-checks.ts";
import { zoomText } from "./zoom-text.ts";

usePaywallPage("streetthai-checkout-popup-test");

const status = checkout.getByRole("status");
const close = checkout.getByRole("button", { name: "Close" });
const words = () => checkout.element().textContent;
/** While there is no alert, `element()` would write an error with the whole page at each look. */
const warning = () => alert.query()?.textContent ?? "";
const vat: CheckoutTotals = {
  total: "$19.99",
  tax: { kind: "known", name: "VAT", amount: "$3.74", beforeTax: "$16.25" },
};

describe("the popup", () => {
  test("says what is bought, for whom, and the tax that Paddle finds", async () => {
    const { paddle } = await openCheckout();
    await expect.poll(words).toContain("Ends on 26 April 2026. Never renews.");
    await expect.poll(words).toContain(`Your account is ${learner.email}.`);
    await expect.poll(words).toContain("Total $19.99");
    await expect.element(status).toHaveTextContent("Tax included.");
    paddle.emit({ type: "checkout.totals", totals: vat });
    await expect.element(status).toHaveTextContent("Includes $3.74 VAT. $16.25 before VAT.");
    paddle.emit({ type: "checkout.totals", totals: { total: "$19.99", tax: { kind: "none" } } });
    await expect.element(status).toBeEmptyDOMElement();
  });

  test("says when an extended Pass ends", async () => {
    await openCheckout(
      { serve: (billing) => billing.passUntil(daysAfter(12)) },
      "Extend by 90 days - $19.99",
    );
    await expect.poll(words).toContain("Ends on 8 May 2026. Never renews.");
  });

  test("gives Paddle an element in the page, and shapes stand there until the form loads", async () => {
    const { paddle } = await openCheckout({ holdsForm: true });
    const frame = await paddle.opened[0]?.frame;
    expect(frame?.isConnected).toBe(true);
    await expect.element(status).toHaveTextContent("The payment form is loading.");
    expect(document.querySelector('[data-slot="form-shapes"]')).not.toBeNull();
    expect(frame?.closest("[inert]")).not.toBeNull();

    paddle.emit("checkout.loaded");
    await expect.element(status).toHaveTextContent("Tax included.");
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
    await expect.element(consent).toBeChecked();
    await expect.element(alert).not.toBeInTheDocument();

    await buy.click();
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
    await expect.element(status).toHaveTextContent("Your payment is being processed.");
    await userEvent.keyboard("{Escape}");
    await expect.element(checkout).toBeVisible();

    const letGo = clock.hold();
    await close.click();
    await expect
      .element(page.getByRole("button", { name: "Checking your payment..." }))
      .toBeVisible();
    letGo();
    await expect.poll(warning).toContain("We couldn't confirm your payment.");
    await expect.element(consent).not.toBeChecked();
  });
});

describe("a payment", () => {
  test("that the bank accepts after Close still turns the Pass on", async () => {
    const { server, paddle } = await openCheckout();
    paddle.emit(paysByCard);
    server.passUntil(daysAfter(90));
    await close.click();
    await expect.element(page.getByText("Your 90-Day Thailand Pass is on")).toBeVisible();
  });

  test("is no longer said to run once the Learner is back at the form, but Close still asks", async () => {
    const { paddle } = await openCheckout();
    paddle.emit(paysByCard, "checkout.form_returned");
    await expect.element(status).toHaveTextContent("Tax included.");
    await close.click();
    await expect.poll(warning).toContain("We couldn't confirm your payment.");
  });

  test("in PayPal's own window is not said to run here, and Close asks the server", async () => {
    const { paddle } = await openCheckout();
    paddle.emit({ type: "checkout.payment_started", inOwnWindow: true });
    await expect.element(status).toHaveTextContent("Tax included.");
    await close.click();
    await expect.poll(warning).toContain("We couldn't confirm your payment.");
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
    await expect.element(consent).toBeChecked();
  });
});

describe.each(["light", "dark"] as const)("in %s", (theme) => {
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
      await expect.element(status).toHaveTextContent("Includes $3.74 VAT. $16.25 before VAT.");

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

async function openCheckout(
  { width = "phone", size, zoom = 1, holdsForm = false, ...setup }: CheckoutSetup = {},
  buyLabel = buyWords,
) {
  if (width === "phone" && size !== undefined) await page.viewport(size.width, size.height);
  if (zoom !== 1) await zoomText(zoom);
  const buyer = { signedInAs: learner, ...setup };
  const mounted =
    width === "phone" ? await mountPaywall(buyer) : await mountDesktopPaywall(buyer, size);
  mounted.paddle.loadsAtOnce = !holdsForm;
  await consent.click();
  const letGo = holdsForm ? mounted.clock.hold() : () => {};
  await page.getByRole("button", { name: buyLabel }).click();
  await expect.element(checkout).toBeVisible();
  return { ...mounted, letGo };
}
