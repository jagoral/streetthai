import { describe, expect, test } from "vitest";
import { page } from "vitest/browser";
import { BillingApiError } from "../src/billing/api-client.ts";
import { daysAfter, type FakeBillingServer } from "./billing-harness.ts";
import {
  boxOf,
  expectNoHorizontalOverflow,
  expectReadable,
  expectTargets,
  expectWordsWhole,
  settle,
} from "./screen-checks.ts";
import { mountSettings, useSettingsPage, type MountedSettings } from "./settings-harness.tsx";
import { zoomText } from "./zoom-text.ts";

const cancel = page.getByRole("button", { name: "Cancel the Thailand Pass" });
const turnOn = page.getByRole("button", { name: "Turn it on again" });
const card = page.getByRole("dialog", { name: /^Use another card/ });
const alert = page.getByRole("alert");
const words = () => page.getByRole("main").element().textContent;

useSettingsPage("streetthai-pass-page-test");

describe("the free days", () => {
  test("name the first payment, the reminder and what a cancel means", async () => {
    await mountPass((server) => server.freeDaysUntil(daysAfter(5)));
    await expect.element(title("Thailand Pass, free trial")).toBeVisible();
    for (const line of [
      "5 free days left",
      "On Saturday 31 January at 00:00, the first $9.99 is taken, and then every month until you cancel.",
      "If you cancel now: you pay nothing, and everything stays open until that day.",
      "We remind you by email on Thursday 29\u00a0January.",
    ]) {
      expect(words()).toContain(line);
    }
    expect(marks()).toEqual({ over: 2, left: 4 });
    expect(page.getByText(/another card/).elements()).toHaveLength(0);
  });

  test("on the last day promise no reminder that has gone out already", async () => {
    await mountPass((server) => server.freeDaysUntil(daysAfter(1)));
    await expect.element(page.getByText("free day left")).toBeVisible();
    expect(words()).not.toContain("We remind you");
  });

  test("one tap cancels them, and one tap turns them on again", async () => {
    await mountPass((server) => server.freeDaysUntil(daysAfter(5)));
    await cancel.click();
    await expect.element(title("Your Thailand Pass is cancelled")).toHaveFocus();
    expect(words()).toContain(
      "You pay nothing. Everything stays open until Saturday 31 January, 00:00.",
    );
    expect(words()).toContain(
      "Nothing is taken now. If you turn it on again, the first $9.99 is taken on Saturday 31 January at 00:00, and then every month until you cancel.",
    );
    expect(cancel.elements()).toHaveLength(0);

    await turnOn.click();
    await expect.element(title("Thailand Pass, free trial")).toHaveFocus();
    await expect
      .element(
        page.getByText(
          "Your Thailand Pass is on again. The first $9.99 is taken on Saturday 31 January at 00:00.",
        ),
      )
      .toBeVisible();
    await expect.element(cancel).toBeVisible();
  });
});

describe("a paid month", () => {
  test("names the next payment, and one tap cancels it", async () => {
    await mountPass((server) => server.passUntil(daysAfter(20)));
    await expect.element(title("Thailand Pass")).toBeVisible();
    expect(words()).toContain("$9.99 a month");
    for (const line of [
      "The next $9.99 is taken on Sunday 15 February at 00:00, and then every month until you cancel.",
      "If you cancel now: no more payments are taken, and everything stays open until that day.",
      "Refunds: we do not promise a refund for a month that you paid for, but your local consumer rights still apply, and you can write to support@streetthai.app.",
    ]) {
      expect(words()).toContain(line);
    }
    await cancel.click();
    await expect.element(title("Your Thailand Pass is cancelled")).toBeVisible();
    expect(words()).toContain(
      "No more payments are taken. Everything stays open until Sunday 15 February, 00:00.",
    );
    expect(words()).toContain(
      "Refunds: we do not promise a refund for a month that you paid for, but your local consumer rights still apply, and you can write to support@streetthai.app.",
    );
    expect(words()).toContain("Nothing is taken now. If you turn it on again, the next $9.99");
  });

  test("another card goes to Paddle without a second Pass, and the page says what comes next", async () => {
    const { paddle, server } = await mountPass((billing) => billing.passUntil(daysAfter(20)));
    await page.getByRole("button", { name: "Use another card" }).click();
    await expect.poll(() => paddle.opened.length).toBe(1);
    expect(paddle.opened[0]).toMatchObject({ transactionId: "txn_card", customerEmail: null });
    await expect.element(card).toBeVisible();
    expect(card.element().textContent).toContain("You pay today $0.00");
    expect(card.element().textContent).toContain("The next $9.99 is taken on Sunday 15 February.");
    paddle.emit("checkout.completed");
    await expect
      .element(
        page.getByText(
          "Paddle has your new card. The next $9.99 is taken from it on Sunday 15 February at 00:00.",
        ),
      )
      .toBeVisible();
    expect(server.started).toEqual([]);
  });

  test("closing the form for the card changes nothing", async () => {
    const { paddle } = await mountPass((server) => server.passUntil(daysAfter(20)));
    await page.getByRole("button", { name: "Use another card" }).click();
    await expect.poll(() => paddle.opened.length).toBe(1);
    await card.getByRole("button", { name: "Close" }).click();
    await expect.element(card).not.toBeInTheDocument();
    await expect.element(cancel).toHaveAttribute("aria-disabled", "false");
    expect(alert.elements()).toHaveLength(0);
  });
});

describe("a refused payment", () => {
  test("says what is closed and what Paddle does, and another card opens everything", async () => {
    const { paddle, server } = await mountPass((billing) => billing.refusedAt(daysAfter(-1)));
    await expect.element(title("The payment did not go through")).toBeVisible();
    for (const line of [
      "On 25 January, $9.99 could not be taken from your card or PayPal. Only the free part is open until it is paid.",
      "If you pay with another card or PayPal: $9.99 is taken now, and everything opens. It pays for the month from 25 January. The next $9.99 is taken on Wednesday 25 February.",
      "If you cancel now: you owe nothing. Your progress and saved phrases stay.",
      "tries your card or PayPal again until about 24 February. A late payment pays for the same month. If no try works, the Thailand Pass ends, and you owe nothing.",
    ]) {
      expect(words()).toContain(line);
    }
    await page.getByRole("button", { name: "Use another card or PayPal" }).click();
    await expect.poll(() => paddle.opened.length).toBe(1);
    await expect.element(card).toBeVisible();
    expect(card.element().textContent).toContain("You pay today $9.99");
    expect(card.element().textContent).toContain(
      "The next $9.99 is taken on Wednesday 25 February.",
    );
    server.passUntil(daysAfter(30));
    paddle.emit("checkout.completed");
    await expect
      .element(page.getByText("The payment of $9.99 went through, and everything is open again."))
      .toBeVisible();
    await expect.element(title("Thailand Pass")).toBeVisible();
    expect(words()).toMatch(/^Thailand PassThe payment of \$9\.99 went through/);
  });

  test("a card that is refused again says so and leaves both ways open", async () => {
    const { paddle } = await mountPass((server) => server.refusedAt(daysAfter(-1)));
    await page.getByRole("button", { name: "Use another card or PayPal" }).click();
    await expect.poll(() => paddle.opened.length).toBe(1);
    paddle.emit("checkout.payment_failed", "checkout.closed");
    await expect
      .element(alert)
      .toHaveTextContent("The new card did not work. You can also use another one.");
    await expect.element(cancel).toBeVisible();
  });

  test("a cancel ends it at once, with nothing owed", async () => {
    await mountPass((server) => server.refusedAt(daysAfter(-1)));
    await cancel.click();
    await expect.element(title("Your Thailand Pass is cancelled")).toHaveFocus();
    expect(words()).toContain(
      "You owe nothing, and no more payments are taken. Paddle does not try your card or PayPal again.",
    );
    expect(turnOn.elements()).toHaveLength(0);
    await expect
      .element(page.getByRole("link", { name: "Get the Thailand Pass - $9.99 a month" }))
      .toHaveAttribute("href", "/plans");
  });
});

test("while a payment is on its way everything stays open, and the page says so", async () => {
  await mountPass((server) => server.passUntil(new Date(daysAfter(0).getTime() - 60_000)));
  await expect
    .element(page.getByText(/^Paddle takes \$9\.99 for the next month now\./))
    .toBeVisible();
  for (const line of [
    "If the payment goes through: the next $9.99 is taken on Wednesday 25 February, and then every month until you cancel.",
    "If it does not go through: everything with a lock closes until it is paid.",
    "If you cancel now: if the payment is taken after you cancel, we give it back without being asked, and only the free part stays open. If it was taken before, it pays for the next month, and everything stays open until Wednesday 25 February.",
  ]) {
    expect(words()).toContain(line);
  }
  await expect.element(cancel).toBeVisible();
});

test("a cancel in the minute of a payment says that a payment after it comes back", async () => {
  await mountPass((server) => {
    server.passUntil(new Date(daysAfter(0).getTime() - 60_000));
    server.change = async () => server.refusedAt(daysAfter(0));
  });
  await cancel.click();
  await expect.element(title("Your Thailand Pass is cancelled")).toBeVisible();
  expect(words()).toContain(
    "You owe nothing. If this payment is still taken, we give it back without being asked.",
  );
});

test("a 90-day Pass from before runs to its end and has nothing to cancel", async () => {
  await mountPass((server) => server.oldPassUntil(daysAfter(62)));
  await expect
    .element(page.getByText("Your Thailand Pass is paid until Sunday 29 March."))
    .toBeVisible();
  expect(words()).toContain("62 days left");
  expect(page.getByRole("button").elements()).toHaveLength(0);
});

test.each([
  { what: "never had one", serve: (server: FakeBillingServer) => server.free() },
  { what: "had one", serve: (server: FakeBillingServer) => server.free(daysAfter(-3)) },
])("an account that $what goes back to Settings", async ({ serve }) => {
  await mountSettings({ path: "/settings/pass", serve });
  await expect.element(title("Settings")).toBeVisible();
});

test("its own address opens it on a device that does not know the Pass yet", async () => {
  await mountSettings({
    path: "/settings/pass",
    serve: (server) => server.passUntil(daysAfter(20)),
  });
  await expect.element(title("Thailand Pass")).toBeVisible();
});

describe("a change that did not work", () => {
  test.each([
    {
      why: "offline",
      error: new BillingApiError("offline", 0, "raw"),
      says: "The Thailand Pass is not cancelled yet. Connect to the internet and try again.",
    },
    {
      why: "Paddle does not answer",
      error: new BillingApiError("service-unavailable", 503, "raw"),
      says: "The Thailand Pass is not cancelled yet. Try again in a moment. If it does not work, write to support@streetthai.app.",
    },
    {
      why: "the session is over",
      error: new BillingApiError("unauthorized", 401, "raw"),
      says: "The Thailand Pass is not cancelled yet. Sign in again first.",
    },
  ])("says that it is not cancelled when $why", async ({ error, says }) => {
    await mountPass((server) => {
      server.passUntil(daysAfter(20));
      server.change = () => Promise.reject(error);
    });
    await cancel.click();
    await expect.element(alert).toHaveTextContent(says);
    await expect.element(title("Thailand Pass")).toBeVisible();
    await expect.element(cancel).toHaveAttribute("aria-disabled", "false");
  });

  test("two taps ask the server once", async () => {
    const answer = Promise.withResolvers<void>();
    let asked = 0;
    await mountPass((server) => {
      server.passUntil(daysAfter(20));
      server.change = () => {
        asked += 1;
        return answer.promise;
      };
    });
    await cancel.click();
    const waiting = page.getByRole("button", { name: "Cancelling..." });
    await expect.element(waiting).toHaveAttribute("aria-disabled", "true");
    await waiting.click({ force: true });
    answer.resolve();
    await expect.element(title("Your Thailand Pass is cancelled")).toBeVisible();
    expect(asked).toBe(1);
  });
});

describe("on a small phone, also under the bars of its browser", () => {
  test.each([
    [320, 460],
    [320, 568],
    [360, 560],
    [390, 664],
    [390, 844],
  ])("at %i x %i no button is cut", async (width, height) => {
    await page.viewport(width, height);
    const { server } = await mountPass((billing) => billing.freeDaysUntil(daysAfter(5)));
    for (const [show, name] of [
      [() => server.freeDaysUntil(daysAfter(5)), "Thailand Pass, free trial"],
      [() => server.passUntil(daysAfter(20)), "Thailand Pass"],
      [() => server.refusedAt(daysAfter(-1)), "The payment did not go through"],
    ] as const) {
      show();
      refresh();
      await expect.element(title(name)).toBeVisible();
      const buttons = document.querySelectorAll('[data-slot="screen-footer"] button');
      expect(buttons.length).toBeGreaterThan(0);
      for (const button of buttons) {
        const { top, bottom } = boxOf(button);
        expect(top).toBeGreaterThan(0);
        expect(bottom).toBeLessThanOrEqual(height);
      }
    }
  });
});

test("with large text the buttons stand at the end of the page, also after it was turned on again", async () => {
  await page.viewport(360, 640);
  await zoomText(2);
  const { server } = await mountPass((billing) => billing.refusedAt(daysAfter(-1)));
  const place = () => getComputedStyle(bar() ?? document.body).position;
  await expect.poll(place).toBe("static");

  server.passUntil(daysAfter(20), true);
  refresh();
  await expect.poll(bar).toBeNull();
  server.refusedAt(daysAfter(-1));
  refresh();
  await expect.poll(bar).not.toBeNull();
  await expect.poll(place).toBe("static");

  server.passUntil(daysAfter(20));
  refresh();
  await expect.element(title("Thailand Pass")).toBeVisible();
  await expect.poll(place).toBe("static");
});

describe.each(["light", "dark"] as const)("in %s", (theme) => {
  test.each([
    { size: [360, 640], zoom: 2 },
    { size: [390, 844], zoom: 1 },
  ] as const)("at $size and zoom $zoom every state fits and reads", async ({ size, zoom }) => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    await page.viewport(size[0], size[1]);
    await zoomText(zoom);
    const { server } = await mountPass((billing) => billing.freeDaysUntil(daysAfter(5)));
    const main = page.getByRole("main").element();
    for (const [show, name] of [
      [() => server.freeDaysUntil(daysAfter(5)), "Thailand Pass, free trial"],
      [() => server.freeDaysUntil(daysAfter(5), true), "Your Thailand Pass is cancelled"],
      [() => server.passUntil(daysAfter(20)), "Thailand Pass"],
      [() => server.refusedAt(daysAfter(-1)), "The payment did not go through"],
    ] as const) {
      show();
      refresh();
      await expect.element(title(name)).toBeVisible();
      await settle(main);
      expectNoHorizontalOverflow(main);
      expectWordsWhole(main);
      expectTargets(main);
      expectReadable(main);
      const last = [...main.querySelectorAll("button")].at(-1);
      last?.scrollIntoView({ block: "end" });
      expect(boxOf(last ?? main).bottom).toBeLessThanOrEqual(size[1]);
    }
  });
});

/** The buttons at the bottom, with the space around them. */
function bar(): Element | null {
  return document.querySelector('[data-slot="screen-footer"]');
}

/** Comes back to the app, which asks the server again. */
function refresh(): void {
  document.dispatchEvent(new Event("visibilitychange"));
}

/** Opens the page of the Pass from its row in Settings. */
async function mountPass(serve: (server: FakeBillingServer) => void): Promise<MountedSettings> {
  const mounted = await mountSettings({ serve });
  await expect.poll(rowOfPass).not.toBeNull();
  rowOfPass()?.click();
  await expect.poll(() => document.querySelector('[data-slot="settings-pass"] h1')).not.toBeNull();
  return mounted;
}

function title(name: string) {
  return page.getByRole("heading", { level: 1, name, exact: true });
}

function rowOfPass(): HTMLElement | null {
  return document.querySelector<HTMLElement>('a[href="/settings/pass"]');
}

function marks(): Record<"over" | "left", number> {
  return { over: countMarks("over"), left: countMarks("left") };
}

function countMarks(kind: string): number {
  return document.querySelectorAll(`[data-slot="free-days"] [data-mark="${kind}"]`).length;
}
