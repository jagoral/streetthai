import { describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { phraseCard } from "./ball-ride-harness.tsx";
import { daysAfter, learner } from "./billing-harness.ts";
import {
  agree,
  againWords,
  alert,
  buyWords,
  checkout,
  consent,
  mountDesktopPaywall,
  paysByCard,
  pressToCard,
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
    await expect.element(title("Thailand Pass")).toBeVisible();
    const words = page.getByRole("main").element().textContent;
    for (const line of [
      "$9.99 a month, tax included",
      "TodayYou pay $0",
      "Monday 2 FebruaryYou pay $9.99",
      "You can cancel any time in Settings, with one tap.",
      "In Thai, you learn to",
      "Ask the way, guide a taxi driver and rent a scooter",
      "34 more phrases, in a male and a female voice. Both are AI voices for now.",
      "Replies you may hear back to 34 of them",
      "Some of these phrases come back for practice, as the free ones do.",
      "20 more sets of words, and 5 more sentences to build",
      "Always free: 15 phrases with their replies, 7 sets of words, 3 sentences to build, 6 dishes, “Listen to prices”, “Listen to answers” with the free phrases, “How to read the sounds” and the first conversation.",
      "Payments are taken by Paddle and show on your statement as PADDLE.NET* STREETTHAI.",
      "You sign in and give a card or PayPal. You pay $0 today.",
    ]) {
      expect(words).toContain(line);
    }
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
      .toBe(`Thailand Pass. ${locked.meaning}`);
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
      .element(page.getByRole("button", { name: "Starting your free days..." }))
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

  test("the news opens the phrase, and the locks in the list are gone", async () => {
    const { server, paddle, calls } = await openCheckout({ phrase: locked });
    server.freeDaysUntil(daysAfter(7));
    paddle.emit("checkout.completed");
    const news = page.getByRole("dialog", { name: "Your 7 free days have started" });
    await expect.element(news.getByRole("heading", { level: 2 })).toHaveFocus();
    await expect.element(news.getByRole("button", { name: "Open the phrase" })).toBeVisible();
    await expect.poll(() => document.querySelector('a[aria-label*="locked"]')).toBeNull();
    await userEvent.keyboard("{Escape}");
    expect(calls).toEqual(["phrase"]);
  });
});

describe("the offer of a locked Topic", () => {
  const topic = "shopping";

  test("has the Topic on top beside the Topics, and Back, Escape and its row go back", async () => {
    const { calls } = await mountDesktopPaywall({ topic });
    await expect.element(row(lockedTopic)).toBeVisible();
    const stage = document.querySelector("[data-ride-scroller]");
    await expect.element(buyButton).toBeVisible();
    expect(stage?.textContent).toContain("Paying and shoppingWith the Thailand Pass");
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

    server.freeDaysUntil(daysAfter(7));
    letGo();
    await expect
      .element(page.getByRole("dialog", { name: "Your 7 free days have started" }))
      .toBeVisible();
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

describe("a checkout that did not end in a Pass", () => {
  test("when nobody knows whether it worked, the offer says so and the next try asks for a new tick", async () => {
    const { paddle } = await openCheckout({ phrase: locked });
    paddle.emit("checkout.error", "checkout.closed");
    await expect.element(alert).toBeVisible();
    expect(alert.element().textContent).toMatch(/We could not see yet whether it worked\./);
    await buyButton.click();
    await expect.element(consent).not.toBeChecked();
    expect(paddle.opened).toHaveLength(1);
  });

  test("a declined card says that nothing was taken, and the focus is on the button", async () => {
    const { paddle } = await openCheckout({ phrase: locked });
    paddle.emit(paysByCard, "checkout.payment_failed", "checkout.closed");
    await expect
      .element(alert)
      .toHaveTextContent(
        "The card did not work, and nothing was taken.You can also use another card, or PayPal.",
      );
    await expect.element(buyButton).toHaveFocus();
  });

  test("a start that is slow says so in a dialog and leads to Settings", async () => {
    const { paddle, clock, calls } = await openCheckout({ phrase: locked });
    const letGo = clock.hold();
    paddle.emit("checkout.completed");
    await expect
      .element(page.getByRole("status").filter({ hasText: "Starting your free days..." }))
      .toBeInTheDocument();
    letGo();
    const dialog = page.getByRole("dialog", { name: "This takes a little longer" });
    await dialog.getByRole("button", { name: "Go to Settings" }).click();
    expect(calls).toEqual(["pass"]);
  });
});

describe("beside the Settings list", () => {
  test("the offer shows the free days, and after the start the row knows them", async () => {
    const mounted = await mountDesktopPaywall({ signedInAs: learner });
    const { server, paddle, calls } = mounted;
    await expect.element(row("Free, See the Thailand Pass, open")).toBeVisible();
    expect(document.querySelectorAll('[data-slot="free-days"] [data-mark="left"]')).toHaveLength(6);
    await buy(mounted);
    server.freeDaysUntil(daysAfter(7));
    paddle.emit("checkout.completed");
    const news = page.getByRole("dialog", { name: "Your 7 free days have started" });
    await expect.element(news).toBeVisible();
    await expect
      .poll(() => document.querySelector('a[aria-label^="Free trial"]')?.getAttribute("aria-label"))
      .toBe("Free trial, 7 days left, then $9.99 a month, open");
    await news.getByRole("button", { name: "Done" }).click();
    expect(calls).toEqual(["pass"]);
  });

  test("after a Pass ended it says when, and takes the first payment today", async () => {
    await mountDesktopPaywall({
      signedInAs: learner,
      serve: (billing) => billing.free(daysAfter(-20)),
    });
    await expect.element(page.getByText("Your Thailand Pass ended on 6 January")).toBeVisible();
    await expect
      .element(page.getByText(/so \$9\.99 is taken today, Monday 26 January\./))
      .toBeVisible();
  });

  test("a running Pass is not sold again", async () => {
    const { calls } = await mountDesktopPaywall({
      signedInAs: learner,
      serve: (billing) => billing.passUntil(daysAfter(12)),
    });
    await expect.poll(() => calls).toEqual(["pass"]);
    expect(buyButton.elements()).toHaveLength(0);
  });
});

describe.each([
  [1024, 768],
  [1280, 660],
  [1280, 800],
  [1920, 1080],
])("at %ix%i", (width, height) => {
  test.each([
    { what: "the longest phrase", phrase: phraseCard("order-holy-basil") },
    { what: "a Topic", topic: "home" },
    { what: "a second time", hadPass: true },
  ])("$what fits and reads, in light and in dark", async ({ phrase, topic, hadPass }) => {
    await mountDesktopPaywall(
      {
        phrase,
        topic,
        signedInAs: learner,
        serve: (billing) => {
          if (hadPass) billing.free(daysAfter(-20));
        },
      },
      { width, height },
    );
    await expect.element(page.getByText(hadPass ? againWords : buyWords)).toBeVisible();
    const stage = document.querySelector("[data-ride-scroller]");
    if (stage === null) throw new Error("no stage");
    const colours = new Set<string>();
    for (const theme of ["light", "dark"]) {
      document.documentElement.classList.toggle("dark", theme === "dark");
      await settle(stage);
      await expect
        .poll(() => stage.scrollWidth - stage.clientWidth, { interval: 4 })
        .toBeLessThanOrEqual(0);
      expectReadable(stage);
      colours.add(getComputedStyle(stage).color);
    }
    expect(colours.size).toBe(2);
  });
});

async function openCheckout(setup: PaywallSetup = {}): Promise<MountedDesktopPaywall> {
  const mounted = await mountDesktopPaywall({ signedInAs: learner, ...setup });
  await pressToCard(mounted);
  return mounted;
}

async function buy({ paddle }: MountedDesktopPaywall): Promise<void> {
  await buyButton.click();
  await agree();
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
