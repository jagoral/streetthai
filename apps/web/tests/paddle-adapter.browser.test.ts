import { afterEach, describe, expect, test } from "vitest";
import {
  createBrowserPaddleAdapter,
  type PaddleCheckoutEvent,
  type PaddleCheckoutOpenOptions,
  type PaddleFormSettings,
  type PaddleGlobal,
  type PaddleRawEvent,
} from "../src/billing/paddle-adapter.ts";

const frames: HTMLElement[] = [];

afterEach(() => {
  for (const frame of frames.splice(0)) frame.remove();
});

describe("createBrowserPaddleAdapter", () => {
  test("puts Paddle's one-page form in our element, and maps its events", async () => {
    const { paddle, calls, opened, send } = fakeGlobal();
    const { options, events, leave, frame } = checkout();
    await createBrowserPaddleAdapter({ loadGlobal: async () => paddle }).openCheckout(options);

    expect(calls).toEqual(["sandbox", "initialize test_client_token", "open"]);
    expect(opened[0]).toMatchObject({
      transactionId: "txn_123",
      customer: { email: "maya@example.com" },
      settings: { displayMode: "inline", variant: "one-page", theme: "dark", allowLogout: false },
    });
    expect(document.querySelector(`.${opened[0]?.settings.frameTarget}`)).toBe(frame);

    frame.append(document.createElement("iframe"));
    send({ name: "checkout.loaded" });
    expect(frame.querySelector("iframe")?.title).toBe("Payment form by Paddle");
    send({ name: "checkout.customer.updated", data: money });
    send(started("card"));
    send({ name: "checkout.payment.failed" });
    send(started("paypal"));
    send({ name: "checkout.payment.selected" });
    send({ name: "checkout.payment.dismissed" });
    send({ name: "checkout.completed", data: { transaction_id: "txn_123" } });
    send({ name: "checkout.closed" });
    send({ name: "checkout.error" });

    expect(events).toEqual([
      { type: "checkout.loaded" },
      {
        type: "checkout.totals",
        totals: {
          total: "$19.99",
          tax: { kind: "known", name: "VAT", amount: "$3.74", beforeTax: "$16.25" },
        },
      },
      { type: "checkout.payment_started", inOwnWindow: false },
      { type: "checkout.payment_failed" },
      { type: "checkout.payment_started", inOwnWindow: true },
      { type: "checkout.payment_stopped" },
      { type: "checkout.payment_stopped" },
      { type: "checkout.completed", transactionId: "txn_123" },
      { type: "checkout.closed" },
      { type: "checkout.error" },
    ]);

    leave.abort();
    expect(calls.at(-1)).toBe("close");
  });

  test("a new card for a Pass that runs goes without buyer details, which Paddle refuses there", async () => {
    const { paddle, opened } = fakeGlobal();
    const { options } = checkout();
    await createBrowserPaddleAdapter({ loadGlobal: async () => paddle }).openCheckout({
      ...options,
      customerEmail: null,
    });
    expect(opened[0]).toMatchObject({ transactionId: "txn_123" });
    expect(opened[0]).not.toHaveProperty("customer");
  });

  test("knows from the size of the form that the Learner cancelled the bank's check", async () => {
    const { paddle, send } = fakeGlobal();
    const { options, events } = checkout();
    await createBrowserPaddleAdapter({ loadGlobal: async () => paddle }).openCheckout(options);

    send(size(371), size(610), started("card"));
    events.length = 0;
    send(size(734));
    expect(events).toEqual([]);
    send(size(610));
    expect(events).toEqual([{ type: "checkout.form_returned" }]);
    send(size(610), { name: "checkout.payment.failed" }, size(676), size(610));
    expect(events.slice(1)).toEqual([{ type: "checkout.payment_failed" }]);
  });

  test("stays closed when the Learner leaves while Paddle.js loads", async () => {
    const loading = Promise.withResolvers<PaddleGlobal>();
    const { paddle, calls } = fakeGlobal();
    const { options, leave } = checkout();
    const opening = createBrowserPaddleAdapter({
      loadGlobal: () => loading.promise,
    }).openCheckout(options);

    leave.abort();
    loading.resolve(paddle);
    await opening;
    expect(calls).toEqual([]);
  });
});

interface OpenedForm {
  readonly settings: PaddleFormSettings;
}

const money = {
  currency_code: "USD",
  totals: { subtotal: 16.25, tax: 3.74, total: 19.99 },
  customer: { address: { country_code: "PL", postal_code: "" } },
};

function started(method: string): PaddleRawEvent {
  return {
    name: "checkout.payment.initiated",
    data: { payment: { method_details: { type: method } } },
  };
}

function size(height: number): PaddleRawEvent {
  return { type: "checkout.ping.size", height };
}

function checkout() {
  const events: PaddleCheckoutEvent[] = [];
  const leave = new AbortController();
  const frame = document.createElement("div");
  document.body.append(frame);
  frames.push(frame);
  const options: PaddleCheckoutOpenOptions = {
    config: {
      environment: "sandbox",
      clientToken: "test_client_token",
    },
    transactionId: "txn_123",
    customerEmail: "maya@example.com",
    frame: Promise.resolve(frame),
    theme: "dark",
    onEvent: (event) => events.push(event),
    signal: leave.signal,
  };
  return { options, events, leave, frame };
}

function fakeGlobal() {
  const calls: string[] = [];
  const opened: OpenedForm[] = [];
  let listener: ((event: PaddleRawEvent) => void) | undefined;
  const paddle: PaddleGlobal = {
    Environment: { set: (environment) => calls.push(environment) },
    Initialize: ({ token, eventCallback }) => {
      calls.push(`initialize ${token}`);
      listener = eventCallback;
    },
    Checkout: {
      open: (options) => {
        calls.push("open");
        opened.push(options);
      },
      close: () => calls.push("close"),
    },
  };
  const send = (...events: PaddleRawEvent[]) => {
    for (const event of events) listener?.(event);
  };
  return { paddle, calls, opened, send };
}
