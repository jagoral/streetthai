import { describe, expect, test } from "vitest";
import { page } from "vitest/browser";
import { supportEmail } from "../src/legal/refund.ts";
import { legalTextDate } from "../src/legal/seller.ts";
import { phraseCard } from "./ball-ride-harness.tsx";
import { day0, daysAfter, learner, openTestConnection, signInCode } from "./billing-harness.ts";
import { clickLikeSafari } from "./like-safari.ts";
import {
  agree,
  againWords,
  alert,
  buyWords,
  checkout,
  consent,
  goOn,
  mountPaywall,
  paysByCard,
  usePaywallPage,
} from "./paywall-harness.tsx";
import {
  boxOf,
  expectInSightByTab,
  expectNoHorizontalOverflow,
  expectWordsWhole,
} from "./screen-checks.ts";
import { zoomText } from "./zoom-text.ts";

const DB_NAME = "streetthai-paywall-test";
const lockedPhrase = phraseCard("less-spicy");
const main = () => page.getByRole("main").element().textContent;

usePaywallPage(DB_NAME);

describe("the offer", () => {
  test("puts the locked phrase on top, beside the picture of its Topic", async () => {
    await mountPaywall({ phrase: lockedPhrase });

    const title = page.getByRole("heading", { level: 1, name: "Thailand Pass" });
    await expect.element(title).toHaveFocus();
    await expect.element(title).toHaveAccessibleDescription(lockedPhrase.meaning);
    const meaning = page.getByText(lockedPhrase.meaning, { exact: true });
    expect(boxOf(meaning.element()).bottom).toBeLessThan(boxOf(title.element()).top);
  });

  test("names every payment before it says what the Learner gets, and sells nothing else", async () => {
    await mountPaywall();
    await expect
      .element(page.getByRole("heading", { level: 1, name: "Thailand Pass" }))
      .toHaveFocus();
    const words = main();
    const inOrder = [
      "$9.99 a month, tax included",
      "TodayYou pay $0",
      "Monday 2 FebruaryYou pay $9.99",
      "The first $9.99 is taken on Monday 2 February at 00:00, and then every month until you cancel.",
      "You sign in with your email and give a card or PayPal. You pay $0 today.",
      "We remind you by email on Saturday 31\u00a0January.",
      "You can cancel any time in Settings, with one tap.",
      "If you cancel in the free days, you pay nothing, and everything stays open until Monday 2 February. If you cancel later, everything stays open to the end of the month that you paid for, and we do not promise a refund for that month.",
      "In Thai, you learn to",
      "Ask the way, guide a taxi driver and rent a scooter",
      "34 more phrases, in a male and a female voice. Both are AI voices for now.",
      "Replies you may hear back to 34 of them",
      "Some of these phrases come back for practice, as the free ones do.",
      "20 more sets of words, and 5 more sentences to build",
      "Always free: 15 phrases with their replies, 7 sets of words, 3 sentences to build, 6 dishes, “Listen to prices”, “Listen to answers” with the free phrases, “How to read the sounds” and the first conversation.",
      "Refunds: if you cancel in the free days, you pay nothing. If a payment is taken after you cancelled, we give it back without being asked. For any other payment we do not promise a refund, but your local consumer rights still apply, and you can write to support@streetthai.app. Payments are taken by Paddle and show on your statement as PADDLE.NET* STREETTHAI.",
    ];
    const places = inOrder.map((line) => words?.indexOf(line));
    for (const [index, place] of places.entries()) {
      if (place === -1) throw new Error(`The page does not say: ${inOrder[index]}`);
    }
    expect(places).toEqual(places.toSorted((a, b) => Number(a) - Number(b)));
    expect(words).not.toMatch(/19\.99|90[- ]day|never renews|extend|annual|a year|\bPro\b/i);
    expect(page.getByRole("radio").elements()).toHaveLength(0);
    expect(page.getByRole("checkbox").elements()).toHaveLength(0);
    await expect
      .element(page.getByRole("link", { name: "your local consumer rights still apply" }))
      .toHaveAttribute("href", "/refund");
  });

  test.each([
    [390, 664],
    [640, 360],
    [960, 540],
  ])("at %ix%i a keyboard finds the refund link above the button", async (width, height) => {
    await page.viewport(width, height);
    await mountPaywall();
    const link = page.getByRole("link", { name: /^your local consumer rights/ });
    await expectInSightByTab(link);
    await expect.element(link).toHaveFocus();
  });

  test("with large text nothing is cut, and the price stands above the button", async () => {
    await zoomText(2);
    await mountPaywall({ phrase: lockedPhrase });
    await expect.element(page.getByRole("button", { name: buyWords })).toBeVisible();
    expectNoHorizontalOverflow(page.getByRole("main").element());
    expectWordsWhole(page.getByRole("main").element());
  });

  test("after a Pass ended it says when, promises no free days, and names today's payment", async () => {
    const { server } = await mountPaywall({
      phrase: lockedPhrase,
      signedInAs: learner,
      serve: (billing) => billing.free(daysAfter(-1)),
    });
    await expect
      .element(page.getByText("Your Thailand Pass ended on 25 January", { exact: true }))
      .toBeVisible();
    expect(server.asked).toBeGreaterThan(0);
    const words = main();
    expect(words).toContain("Your progress and your saved phrases are still here.");
    expect(words).toContain(
      "You had your free days already, so $9.99 is taken today, Monday 26 January. The next $9.99 is taken on Thursday 26 February, and then every month until you cancel.",
    );
    expect(words).toContain("You give a card or PayPal.");
    expect(words).not.toMatch(/\$0|try free/i);
    await expect.element(page.getByRole("button", { name: againWords })).toBeVisible();
  });

  test("an old Pass that ended had no free days, and the page does not say so", async () => {
    await mountPaywall({
      signedInAs: learner,
      serve(billing) {
        billing.free(daysAfter(-1));
        const { answer } = billing;
        billing.answer = async () => ({ ...(await answer()), pass: null });
      },
    });
    await expect
      .element(page.getByText(/You had a Thailand Pass before, so \$9\.99/))
      .toBeVisible();
  });

  test("offers sign-in to Learners who already have a Pass only while signed out", async () => {
    await mountPaywall({ signedInAs: learner });
    await expect.element(page.getByRole("button", { name: buyWords })).toBeVisible();
    await expect
      .element(page.getByRole("button", { name: "Already have a pass?" }))
      .not.toBeInTheDocument();
  });

  test("closing the sign-in gives the focus back to the button that opened it, as in Safari too", async () => {
    await mountPaywall();
    const close = page.getByRole("button", { name: "Close sign in" });
    const restore = page.getByRole("button", { name: "Already have a pass?" });
    const buy = page.getByRole("button", { name: buyWords });
    await clickLikeSafari(restore);
    await close.click();
    await expect.element(restore).toHaveFocus();
    await clickLikeSafari(buy);
    await close.click();
    await expect.element(buy).toHaveFocus();
  });

  test.each([
    { what: "free days", serve: "freeDaysUntil" },
    { what: "a paid month", serve: "passUntil" },
    { what: "a payment that did not go through", serve: "refusedAt" },
    { what: "an old Pass", serve: "oldPassUntil" },
  ] as const)("sells nothing to an account with $what, and shows its Pass", async ({ serve }) => {
    const { calls } = await mountPaywall({
      signedInAs: learner,
      serve: (billing) => billing[serve](daysAfter(5)),
    });
    await expect.poll(() => calls).toEqual(["pass"]);
    expect(page.getByRole("button", { name: /free|Get/ }).elements()).toHaveLength(0);
  });

  test("a refused payment leads to the Pass also from a locked phrase", async () => {
    const { calls } = await mountPaywall({
      phrase: lockedPhrase,
      signedInAs: learner,
      serve: (billing) => billing.refusedAt(daysAfter(-1)),
    });
    await expect.poll(() => calls).toEqual(["pass"]);
  });
});

describe("leaving", () => {
  test("while the code is checked starts no checkout and goes nowhere else", async () => {
    const connection = openTestConnection(DB_NAME);
    const { server, paddle, calls, leave } = await mountPaywall({ connection });
    await page.getByRole("button", { name: buyWords }).click();
    server.passUntil(daysAfter(40));
    const { answer } = server;
    const asked = Promise.withResolvers<void>();
    const letAnswer = Promise.withResolvers<void>();
    server.answer = async () => {
      asked.resolve();
      await letAnswer.promise;
      return answer();
    };
    await signIn();
    await asked.promise;
    leave();
    letAnswer.resolve();

    const { db } = await connection.open();
    await expect.poll(() => db.readOfflineEntitlement(day0).hasPaidAccess).toBe(true);
    await nextTask();
    expect(paddle.opened).toHaveLength(0);
    expect(calls).toEqual([]);
  });

  test("closes the Paddle checkout that is open", async () => {
    const { paddle, leave } = await openCard();
    expect(paddle.opened[0]?.signal.aborted).toBe(false);
    leave();
    await expect.poll(() => paddle.opened[0]?.signal.aborted).toBe(true);
  });
});

describe("the step before the card", () => {
  test("without the tick nothing is made, the box has the focus, and the tick clears the hint", async () => {
    const { server, paddle } = await mountPaywall({ signedInAs: learner });
    await page.getByRole("button", { name: buyWords }).click();
    await expect.element(consent).not.toBeChecked();
    const words = checkout.element().textContent;
    expect(words).toContain("You pay today $0.00");
    expect(words).toContain(
      "From Monday 2 February, 00:00: $9.99 a month. Cancel any time in Settings.",
    );
    expect(words).toContain("You can still cancel for free until Monday 2 February, 00:00.");

    await goOn.click();
    await expect.element(consent).toHaveFocus();
    await expect.element(consent).toHaveAttribute("aria-invalid", "true");
    await expect.element(consent).toHaveAccessibleDescription("Tick this box to go on");
    expect(server.started).toEqual([]);

    await consent.click();
    await expect.element(consent).toHaveAttribute("aria-invalid", "false");
    await goOn.click();
    await expect.poll(() => paddle.opened.length).toBe(1);
  });

  test("each checkout asks for a new tick", async () => {
    await mountPaywall({ signedInAs: learner });
    await page.getByRole("button", { name: buyWords }).click();
    await consent.click();
    await checkout.getByRole("button", { name: "Close" }).click();
    await page.getByRole("button", { name: buyWords }).click();
    await expect.element(consent).not.toBeChecked();
  });

  test("somebody who pays today reads $9.99 there, and no word of free days", async () => {
    await mountPaywall({
      signedInAs: learner,
      serve: (billing) => billing.free(daysAfter(-1)),
    });
    await page.getByRole("button", { name: againWords }).click();
    const popup = page.getByRole("dialog", { name: "Get the Thailand Pass" });
    await expect.element(popup).toBeVisible();
    const words = popup.element().textContent;
    expect(words).toContain("You pay today $9.99");
    expect(words).toContain("From Thursday 26 February: $9.99 a month.");
    expect(words).not.toMatch(/free/i);
  });
});

describe("starting", () => {
  test("signs the Learner in, makes one checkout, starts the free days and opens the phrase", async () => {
    const { server, paddle, calls } = await mountPaywall({ phrase: lockedPhrase });
    await page.getByRole("button", { name: buyWords }).click();
    await signIn();
    await agree();

    await expect.poll(() => paddle.opened.length).toBe(1);
    expect(server.started).toEqual([{ freeDays: 7, legalTextDate, timeZone: "UTC" }]);
    expect(paddle.opened[0]).toMatchObject({
      config: server.checkoutConfig,
      transactionId: "txn_1",
      customerEmail: learner.email,
    });
    server.freeDaysUntil(daysAfter(7));
    paddle.emit("checkout.completed");

    const news = page.getByRole("dialog", { name: "Your 7 free days have started" });
    await expect.element(news).toBeVisible();
    expect(news.element().textContent).toContain(
      "On Monday 2 February at 00:00, the first $9.99 is taken, and then every month until you cancel. We remind you by email on Saturday 31\u00a0January.",
    );
    expect(calls).toEqual([]);
    await news.getByRole("button", { name: "Open the phrase" }).click();
    expect(calls).toEqual(["phrase"]);
  });

  test("the news leads to the place where one can cancel", async () => {
    const { server, paddle, calls } = await openCard();
    server.freeDaysUntil(daysAfter(7));
    paddle.emit("checkout.completed");
    await page.getByRole("button", { name: "How to cancel" }).click();
    expect(calls).toEqual(["pass"]);
  });

  test("a paid start names the next payment and no free days", async () => {
    const { server, paddle } = await mountPaywall({
      signedInAs: learner,
      serve: (billing) => billing.free(daysAfter(-1)),
    });
    await page.getByRole("button", { name: againWords }).click();
    await agree();
    await expect.poll(() => paddle.opened.length).toBe(1);
    expect(server.started[0]?.freeDays).toBe(0);
    server.passUntil(daysAfter(31));
    paddle.emit("checkout.completed");
    const news = page.getByRole("dialog", { name: "Your Thailand Pass is on" });
    await expect.element(news).toBeVisible();
    expect(news.element().textContent).toMatch(
      /The next \$9\.99 is taken on Thursday 26 February,/,
    );
    expect(news.element().textContent).not.toMatch(/free/i);
  });

  test("an account that had its free days before reads that first, and nothing is taken by surprise", async () => {
    const { server, paddle } = await mountPaywall({
      serve: (billing) => billing.free(daysAfter(-1)),
    });
    await page.getByRole("button", { name: buyWords }).click();
    await signIn();

    await expect.element(alert).toBeVisible();
    expect(alert.element().textContent).toMatch(
      /This account has had a Thailand Pass before, so it has no free days now\./,
    );
    await expect.element(page.getByRole("button", { name: againWords })).toBeVisible();
    expect(server.started).toEqual([]);
    expect(paddle.opened).toHaveLength(0);
  });

  test.each([
    { from: "a phrase", phrase: lockedPhrase, leads: "phrase" },
    { from: "nowhere", phrase: undefined, leads: "pass" },
  ])(
    "never opens Paddle when signing in finds an active Pass (from $from)",
    async ({ phrase, leads }) => {
      const { server, paddle, calls } = await mountPaywall({
        phrase,
        serve: (billing) => billing.passUntil(daysAfter(20)),
      });
      await page.getByRole("button", { name: buyWords }).click();
      await signIn();

      await expect.poll(() => calls).toEqual([leads]);
      expect(server.started).toEqual([]);
      expect(paddle.opened).toHaveLength(0);
    },
  );

  test("'Already have a pass?' opens the phrase when the account has one", async () => {
    const { paddle, calls } = await mountPaywall({
      phrase: lockedPhrase,
      serve: (billing) => billing.passUntil(daysAfter(20)),
    });
    await page.getByRole("button", { name: "Already have a pass?" }).click();
    await signIn();

    await expect.poll(() => calls).toEqual(["phrase"]);
    expect(paddle.opened).toHaveLength(0);
  });

  test("keeps Paddle closed and says why when it cannot check for a Pass", async () => {
    const { paddle } = await mountPaywall({
      signedInAs: learner,
      serve: (billing) => billing.offline(),
    });
    await page.getByRole("button", { name: buyWords }).click();
    await expect
      .element(alert)
      .toHaveTextContent("You appear to be offline. Check your connection and try again.");
    expect(paddle.opened).toHaveLength(0);
    await expect.element(page.getByRole("button", { name: buyWords })).toBeVisible();
  });

  test("a declined card stays in the form, and after Close the focus is on the button", async () => {
    const { paddle } = await openCard();
    paddle.emit(paysByCard, "checkout.payment_failed");
    await checkout.getByRole("button", { name: "Close" }).click();
    await expect
      .element(alert)
      .toHaveTextContent(
        "The card did not work, and nothing was taken.You can also use another card, or PayPal.",
      );
    const again = page.getByRole("button", { name: buyWords });
    await expect.element(again).toHaveFocus();
    await again.click();
    await expect.element(checkout).toBeVisible();
    await expect.element(alert).not.toBeInTheDocument();
  });

  test("after a Paddle error it asks the server, then never claims that nothing was taken", async () => {
    const { paddle, clock } = await openCard();
    const letGo = clock.hold();
    paddle.emit("checkout.error", "checkout.closed");

    const checking = page.getByRole("button", { name: "Checking with Paddle..." });
    await expect.element(checking).toHaveAttribute("aria-disabled", "true");
    letGo();

    await expect.element(alert).toBeVisible();
    expect(alert.element().textContent).toMatch(/We could not see yet whether it worked\./);
    await expect
      .element(page.getByRole("link", { name: "write to us" }))
      .toHaveAttribute("href", `mailto:${supportEmail}`);
    expect(document.body.textContent).not.toMatch(/nothing was taken/i);
  });

  test("a checkout that went through in spite of a Paddle error starts the free days", async () => {
    const { server, paddle } = await openCard();
    server.freeDaysUntil(daysAfter(7));
    paddle.emit("checkout.error");
    await expect.element(page.getByText("Your 7 free days have started")).toBeVisible();
  });

  test("a start that is slow says so and leads to Settings", async () => {
    const { paddle, clock, calls } = await openCard();
    const letGo = clock.hold();
    paddle.emit("checkout.completed");
    await expect
      .element(page.getByRole("button", { name: "Starting your free days..." }))
      .toBeVisible();
    letGo();
    await expect.element(page.getByText(/you don't need to do this again/)).toBeVisible();
    await page.getByRole("button", { name: "Go to Settings" }).click();
    expect(calls).toEqual(["pass"]);
  });
});

async function openCard() {
  const mounted = await mountPaywall({ signedInAs: learner });
  await page.getByRole("button", { name: buyWords }).click();
  await agree();
  await expect.poll(() => mounted.paddle.opened.length).toBe(1);
  return mounted;
}

async function signIn(): Promise<void> {
  await page.getByLabelText("Email").fill(learner.email);
  await page.getByRole("button", { name: "Send 6-digit code" }).click();
  await page.getByLabelText("6-digit code").fill(signInCode);
}

/** Lets every promise that is already settled run its handlers. */
function nextTask(): Promise<void> {
  return new Promise((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.addEventListener("message", () => resolve(), { once: true });
    port1.start();
    port2.postMessage(null);
  });
}
