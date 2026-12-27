import { describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { phraseCard } from "./ball-ride-harness.tsx";
import { daysAfter, learner } from "./billing-harness.ts";
import { FakeRideMotion } from "./fake-ride-motion.ts";
import {
  alert,
  buyWords,
  checkout,
  consent,
  mountDesktopPaywall,
  paysByCard,
  usePaywallPage,
  type MountedDesktopPaywall,
  type PaywallSetup,
} from "./paywall-harness.tsx";
import { expectReadable, settle } from "./screen-checks.ts";

const locked = phraseCard("split-bill");
const lockedTopic = "Paying and shopping, 8 phrases, locked, open";
const buyButton = page.getByRole("button", { name: buyWords });

usePaywallPage("streetthai-paywall-desktop-test");

describe("the offer of a locked phrase", () => {
  test("stands beside the Topics with the one of the phrase open, and arrows walk on", async () => {
    const { router, calls } = await mountDesktopPaywall({ phrase: locked });
    await expect.element(row(lockedTopic)).toBeVisible();
    await expect.element(title("90-Day Thailand Pass")).toBeVisible();
    const words = page.getByRole("main").element().textContent;
    for (const line of [
      "$19.99 once, tax included. Never renews.",
      "In Thai, you learn to",
      "Ask the way, guide a taxi driver and rent a scooter",
      "There are 70 short scenes from everyday life. With one a day, you finish in 70 days.",
      "34 more phrases, in a male and a female voice. Both are AI voices for now.",
      "Replies you may hear back to 34 of them",
      "Some of these phrases come back for practice, as the free ones do.",
      "20 more sets of words, and 5 more sentences to build",
      "Always free: 15 phrases with their replies, 7 sets of words, 3 sentences to build, 6 dishes, “Listen to prices”, “Listen to answers” with the free phrases, “How to read the sounds” and the first conversation.",
      "After 90 days: everything under “You get” locks. Nothing else changes, and you can extend before it ends or get a new one later.",
      "Charged once by Paddle. Shows on your statement as PADDLE.NET* STREETTHAI.",
    ]) {
      expect(words).toContain(line);
    }
    await consent.click();
    focus(row(lockedTopic).element());

    await userEvent.keyboard("{ArrowDown}");
    await expect.element(page.getByText("the Topic getting-around")).toBeVisible();
    expect(router.history.length).toBe(1);
    expect(calls).toEqual([]);
  });

  test("a screen reader hears that the Pass page opened, and what for", async () => {
    await mountDesktopPaywall({ phrase: locked });
    await expect
      .poll(() => document.querySelector('[data-slot="said-on-arrival"]')?.textContent)
      .toBe(`90-Day Thailand Pass. ${locked.meaning}`);
  });

  test("shows no offer and no lock until the server has answered", async () => {
    const answer = Promise.withResolvers<void>();
    await mountDesktopPaywall({
      phrase: locked,
      signedInAs: learner,
      holdsAnswer: answer.promise,
    });
    await expect.element(title(locked.meaning)).toBeVisible();
    expect(buyButton.elements()).toHaveLength(0);
    expect(document.querySelector('a[aria-label*="locked"]')).toBeNull();
    answer.resolve();
    await expect.element(buyButton).toBeVisible();
  });

  test("the list rests while a payment runs", async () => {
    const { paddle, clock, router } = await openCheckout({ phrase: locked });
    clock.hold();
    paddle.emit("checkout.completed");
    await expect
      .element(page.getByRole("button", { name: "Activating your pass..." }))
      .toBeVisible();
    await expect.element(checkout).not.toBeInTheDocument();
    await userEvent.keyboard("{ArrowDown}");
    await row("First days, 15 phrases").click();
    expect(router.state.location.href).toBe("/plans?phrase=split-bill");
  });

  test("the list works again after the checkout was closed", async () => {
    await openCheckout({ phrase: locked });
    await checkout.getByRole("button", { name: "Close" }).click();
    await expect.element(buyButton).toBeVisible();
    await row("First days, 15 phrases").click();
    await expect.element(page.getByText("the Topic first-days")).toBeVisible();
  });

  test("wakes up: a silent ball gives each word back, and only then the locks go", async () => {
    const motion = new FakeRideMotion();
    const { server, paddle, calls } = await openCheckout({ phrase: locked, motion });
    server.passUntil(daysAfter(90));
    paddle.emit("checkout.completed");

    await expect.element(title("Your 90-Day Thailand Pass is on")).toHaveFocus();
    await expect
      .element(
        page.getByText(
          "90 days left - until 26 Apr. Your pass does not renew. Paddle emails your receipt.",
        ),
      )
      .toBeVisible();
    await expect.element(row(lockedTopic)).toBeVisible();
    await expect.poll(() => wordOpacities()).toEqual(["0", "0", "0", "0", "0"]);

    for (let frame = 0; frame < 55; frame += 1) motion.advance(20);
    await expect.poll(() => wordOpacities()[0]).toBe("1");
    expect(wordOpacities().at(-1)).toBe("0");

    for (let frame = 0; frame < 200; frame += 1) motion.advance(20);
    await expect.poll(() => document.querySelector('[data-awake="true"]')).not.toBeNull();
    expect(wordOpacities()).toEqual(["1", "1", "1", "1", "1"]);
    await expect.element(row("Paying and shopping, 8 phrases, open")).toBeVisible();
    expect(document.querySelector('a[aria-label*="locked"]')).toBeNull();
    await page.getByRole("button", { name: "Done" }).click();
    expect(calls).toEqual(["phrase"]);
  });

  test("with reduced motion the phrase is awake at once", async () => {
    const { server, paddle } = await openCheckout({
      phrase: locked,
      motion: new FakeRideMotion(true),
    });
    server.passUntil(daysAfter(90));
    paddle.emit("checkout.completed");
    await expect.element(row("Paying and shopping, 8 phrases, open")).toBeVisible();
    expect(wordOpacities()).toEqual(["1", "1", "1", "1", "1"]);
  });
});

describe("the offer of a locked Topic", () => {
  const topic = "shopping";

  test("has the Topic on top beside the Topics, and Back, Escape and its row go back", async () => {
    const { calls } = await mountDesktopPaywall({ topic });
    await expect.element(row(lockedTopic)).toBeVisible();
    const stage = document.querySelector("[data-ride-scroller]");
    await expect.element(buyButton).toBeVisible();
    expect(stage?.textContent).toContain("With the Thailand PassPaying and shopping");
    await expect
      .poll(() => document.querySelectorAll('[data-slot="locked-tune"] path').length)
      .toBeGreaterThan(1);
    await page.getByRole("button", { name: "Back" }).click();
    await userEvent.keyboard("{Escape}");
    await row(lockedTopic).click();
    expect(calls).toEqual(["close", "close", "close"]);
  });

  test("all three wait while a payment runs, and a new Pass has one button that opens the Topic", async () => {
    const { server, paddle, clock, calls } = await openCheckout({ topic });
    const letGo = clock.hold();
    paddle.emit("checkout.completed");
    await expect.element(checkout).not.toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    await page.getByRole("button", { name: "Back" }).click({ force: true });
    await row(lockedTopic).click();
    expect(calls).toEqual([]);

    server.passUntil(daysAfter(90));
    letGo();
    await expect.element(title("Your 90-Day Thailand Pass is on")).toHaveFocus();
    await expect.element(row("Paying and shopping, 8 phrases, open")).toBeVisible();
    await page.getByRole("button", { name: "Open Paying and shopping" }).click();
    expect(calls).toEqual(["topic"]);
  });

  test("a Learner who turns out to have a Pass goes on to the Topic", async () => {
    const { calls } = await mountDesktopPaywall({
      topic,
      signedInAs: learner,
      serve: (billing) => billing.passUntil(daysAfter(12)),
    });
    await expect.poll(() => calls).toEqual(["topic"]);
    expect(buyButton.elements()).toHaveLength(0);
  });
});

describe("paying", () => {
  test("after a payment that nobody can confirm the box is empty and the button quiet", async () => {
    const { paddle } = await openCheckout({ phrase: locked });
    const filled = colourOf(
      document.querySelector('[data-slot="pay-card"] button') ?? document.body,
    );
    paddle.emit("checkout.error", "checkout.closed");

    await expect
      .element(alert)
      .toHaveTextContent(
        "We couldn't confirm your payment. Check your email for a Paddle receipt before trying again. If you have one, contact us.",
      );
    await expect.element(consent).not.toBeChecked();
    await expect.poll(() => colourOf(buyButton.element())).not.toBe(filled);
    await buyButton.click();
    await expect.element(consent).toHaveAccessibleDescription("Tick the box above to continue");
    expect(paddle.opened).toHaveLength(1);

    await consent.click();
    await expect.poll(() => colourOf(buyButton.element())).toBe(filled);
  });

  test("a declined card keeps the tick, says nothing was charged and offers to try again", async () => {
    const { paddle } = await openCheckout({ phrase: locked });
    paddle.emit(paysByCard, "checkout.payment_failed", "checkout.closed");
    await expect
      .element(alert)
      .toHaveTextContent(
        "Payment didn't go through. You weren't charged.You can also use another card.",
      );
    await expect.element(page.getByRole("button", { name: "Try again - $19.99" })).toHaveFocus();
    await expect.element(consent).toBeChecked();
  });

  test("a paid Pass that is slow to turn on says so in a dialog and leads to Settings", async () => {
    const { paddle, clock, calls } = await openCheckout({ phrase: locked });
    const letGo = clock.hold();
    paddle.emit("checkout.completed");
    await expect
      .element(page.getByRole("status").filter({ hasText: "Payment received." }))
      .toBeVisible();
    letGo();
    const dialog = page.getByRole("dialog", { name: "Payment received" });
    await expect.element(dialog.getByText(/you don't need to buy again/)).toBeVisible();
    await dialog.getByRole("button", { name: "OK" }).click();
    expect(calls).toEqual(["settings"]);
  });
});

describe("beside the Settings list", () => {
  test("the offer shows 90 days as outlines, and a new Pass fills them", async () => {
    const mounted = await mountDesktopPaywall({ signedInAs: learner });
    const { server, paddle, calls } = mounted;
    await expect.element(row("Free, See the Thailand Pass, open")).toBeVisible();
    expect(marks()).toEqual({ left: 0, added: 9 });
    await buy(mounted);
    server.passUntil(daysAfter(90));
    paddle.emit("checkout.completed");

    await expect.element(title("Your 90-Day Thailand Pass is on")).toHaveFocus();
    await expect.element(row("Thailand Pass, 90 days left - until 26 Apr, open")).toBeVisible();
    expect(marks().left).toBe(9);
    await page.getByRole("button", { name: "Done" }).click();
    expect(calls).toEqual(["pass"]);
  });

  test("an active Pass shows the days ahead and says when it would end, and Done goes back", async () => {
    const mounted = await mountDesktopPaywall({
      signedInAs: learner,
      serve: (billing) => billing.passUntil(daysAfter(12)),
    });
    const { server, paddle, calls } = mounted;
    await expect.element(title("Extend your Pass")).toBeVisible();
    await expect
      .element(page.getByText("102 days left after you extend. Will end 8 May."))
      .toBeInTheDocument();
    expect(marks()).toEqual({ left: 2, added: 9 });
    await buy(mounted, "Extend by 90 days - $19.99");
    server.passUntil(daysAfter(102));
    paddle.emit("checkout.completed");
    await expect.element(title("Pass extended")).toHaveFocus();
    expect(marks().left).toBe(11);
    await page.getByRole("button", { name: "Done" }).click();
    expect(calls).toEqual(["close"]);
  });

  test("a Pass that cannot be longer has a plain line where the offer stood", async () => {
    await mountDesktopPaywall({
      signedInAs: learner,
      serve: (billing) => billing.passUntil(daysAfter(290)),
    });
    await expect.element(page.getByText("365-day maximum reached")).toBeVisible();
    await expect.element(page.getByText("Until 12 Nov")).toBeVisible();
    expect(page.getByRole("main").element().textContent).not.toContain("$");
  });

  test("after a Pass ended it says when, and when a new one would end", async () => {
    await mountDesktopPaywall({
      signedInAs: learner,
      serve: (billing) => billing.free(daysAfter(-20)),
    });
    await expect.element(page.getByText("Your Thailand Pass ended on 6 Jan")).toBeVisible();
    await expect
      .element(page.getByText("Get a new one today and it ends on 26 Apr."))
      .toBeVisible();
  });

  test("an active Subscription is not for sale", async () => {
    const { calls } = await mountDesktopPaywall({
      signedInAs: learner,
      serve: (billing) => billing.subscriptionUntil(daysAfter(30)),
    });
    await expect.element(title("Your Subscription is active")).toBeVisible();
    expect(buyButton.elements()).toHaveLength(0);
    await page.getByRole("button", { name: "Back to Settings" }).click();
    expect(calls).toEqual(["settings"]);
  });
});

describe.each(["light", "dark"] as const)("in %s", (theme) => {
  describe.each([
    [1024, 768],
    [1280, 660],
    [1280, 800],
    [1920, 1080],
  ])("at %ix%i", (width, height) => {
    test.each([
      { what: "the longest phrase", phrase: phraseCard("order-holy-basil"), days: 0 },
      { what: "a Topic", topic: "home", days: 0 },
      { what: "the longest extension", phrase: undefined, days: 275 },
    ])("$what fits and reads", async ({ phrase, topic, days }) => {
      document.documentElement.classList.toggle("dark", theme === "dark");
      await mountDesktopPaywall(
        {
          phrase,
          topic,
          signedInAs: learner,
          serve: (billing) => {
            if (days > 0) billing.passUntil(daysAfter(days));
          },
        },
        { width, height },
      );
      await expect.element(consent).toBeVisible();
      const stage = document.querySelector("[data-ride-scroller]");
      if (stage === null) throw new Error("no stage");
      await settle(stage);
      await expect
        .poll(() => stage.scrollWidth - stage.clientWidth, { interval: 4 })
        .toBeLessThanOrEqual(0);
      expectReadable(stage);
    });
  });
});

async function openCheckout(setup: PaywallSetup = {}): Promise<MountedDesktopPaywall> {
  const mounted = await mountDesktopPaywall({ signedInAs: learner, ...setup });
  await buy(mounted);
  return mounted;
}

async function buy({ paddle }: MountedDesktopPaywall, words = buyWords): Promise<void> {
  await consent.click();
  await page.getByRole("button", { name: words }).click();
  await expect.poll(() => paddle.opened.length).toBe(1);
}

function row(name: string) {
  return page.getByRole("link", { name, exact: true });
}

function title(name: string) {
  return page.getByRole("heading", { level: 2, name, exact: true });
}

function focus(element: Element): void {
  if (element instanceof HTMLElement) element.focus();
}

function wordOpacities(): string[] {
  return [...document.querySelectorAll('[data-slot="tone-syllable-text"]')].map(
    (word) => getComputedStyle(word).opacity,
  );
}

function colourOf(element: Element): string {
  return getComputedStyle(element).backgroundColor;
}

function marks(): Record<"left" | "added", number> {
  return { left: countMarks("left"), added: countMarks("added") };
}

function countMarks(kind: string): number {
  return document.querySelectorAll(`[data-slot="day-line"] [data-mark="${kind}"]`).length;
}
