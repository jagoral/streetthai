import { describe, expect, test } from "vitest";
import { page } from "vitest/browser";
import { supportEmail } from "../src/legal/refund.ts";
import { legalTextDate } from "../src/legal/seller.ts";
import { phraseCard } from "./ball-ride-harness.tsx";
import { day0, daysAfter, learner, openTestConnection, signInCode } from "./billing-harness.ts";
import { clickLikeSafari } from "./like-safari.ts";
import {
  alert,
  buyWords,
  checkout,
  consent,
  mountPaywall,
  paysByCard,
  usePaywallPage,
} from "./paywall-harness.tsx";
import { boxOf, expectInSightByTab } from "./screen-checks.ts";

const DB_NAME = "streetthai-paywall-test";
const lockedPhrase = phraseCard("less-spicy");

usePaywallPage(DB_NAME);

describe("the offer", () => {
  test("puts the locked phrase on top, with silent grey strokes under its meaning", async () => {
    await mountPaywall({ phrase: lockedPhrase });

    const meaning = page.getByText(lockedPhrase.meaning, { exact: true });
    const title = page.getByRole("heading", { level: 1, name: "90-Day Thailand Pass" });
    await expect.element(title).toHaveFocus();
    await expect.element(title).toHaveAccessibleDescription(lockedPhrase.meaning);
    const tune = document.querySelector('[data-slot="locked-tune"]');
    expect(tune?.getAttribute("aria-hidden")).toBe("true");
    expect(tune?.children).toHaveLength(lockedPhrase.lines.male.syllables.length);
    expect(tune?.textContent).toBe("");
    for (const mark of tune?.children ?? []) expect(boxOf(mark).width).toBeLessThanOrEqual(44);
    expect(boxOf(meaning.element()).bottom).toBeLessThanOrEqual(boxOf(tune ?? document.body).top);
  });

  test("sells one 90-Day Thailand Pass with counts from the content, and nothing else", async () => {
    await mountPaywall();

    await expect
      .element(page.getByRole("heading", { level: 1, name: "90-Day Thailand Pass" }))
      .toHaveFocus();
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
    expect(words).not.toMatch(
      /\bPro\b|\bplans?\b|monthly|annual|subscription|early access|coming soon|offline|7[- ]day/i,
    );
    expect(page.getByRole("radio").elements()).toHaveLength(0);
    await expect
      .element(page.getByRole("link", { name: "Your local consumer rights still apply." }))
      .toHaveAttribute("href", "/refund");
  });

  test.each([
    [390, 664],
    [640, 360],
    [960, 540],
  ])(
    "at %ix%i a keyboard finds the consent box and the link over it above the button",
    async (width, height) => {
      await page.viewport(width, height);
      await mountPaywall();
      await expectInSightByTab(page.getByRole("link", { name: /^Your local consumer rights/ }));
      await expectInSightByTab(consent);
      await expect.element(consent).toHaveFocus();
    },
  );

  test("says when the last Pass ended and when a new one would end", async () => {
    const { server } = await mountPaywall({
      signedInAs: learner,
      serve: (billing) => billing.free(daysAfter(-1)),
    });
    await expect
      .element(page.getByText("Your Thailand Pass ended on 25 Jan", { exact: true }))
      .toBeVisible();
    expect(server.asked).toBeGreaterThan(0);
    expect(page.getByRole("main").element().textContent).toContain(
      "Get a new one todayand it ends on 26 Apr.",
    );
    await expect.element(page.getByRole("button", { name: buyWords })).toBeVisible();
  });

  test("offers a new Pass, not an extension, during the Offline Allowance", async () => {
    const connection = openTestConnection(DB_NAME);
    const { db } = await connection.open();
    await db.reconcileEntitlement(passUntil(daysAfter(-2), daysAfter(-20)), daysAfter(-20));
    await mountPaywall({ connection, signedInAs: learner, serve: (billing) => billing.offline() });

    await expect.element(page.getByText("Your Thailand Pass ended on 24 Jan")).toBeVisible();
    await expect.element(page.getByRole("button", { name: buyWords })).toBeVisible();
    expect(page.getByRole("main").element().textContent).not.toMatch(/offline/i);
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

    await consent.click();
    await clickLikeSafari(buy);
    await close.click();
    await expect.element(buy).toHaveFocus();
  });

  test("sells nothing while a Subscription is active", async () => {
    const { calls } = await mountPaywall({
      signedInAs: learner,
      serve: (billing) => billing.subscriptionUntil(daysAfter(30)),
    });
    await expect
      .element(page.getByRole("heading", { level: 1, name: "Your Subscription is active" }))
      .toBeVisible();
    await expect.element(page.getByRole("button", { name: buyWords })).not.toBeInTheDocument();
    await page.getByRole("button", { name: "Back to Settings" }).click();
    expect(calls).toEqual(["settings"]);
  });
});

describe("leaving", () => {
  test("while the code is checked starts no checkout and goes nowhere else", async () => {
    const connection = openTestConnection(DB_NAME);
    const { server, paddle, calls, leave } = await mountPaywall({ connection });
    await consent.click();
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
    const { paddle, leave } = await mountPaywall({ signedInAs: learner });
    await consent.click();
    await page.getByRole("button", { name: buyWords }).click();
    await expect.poll(() => paddle.opened.length).toBe(1);
    expect(paddle.opened[0]?.signal.aborted).toBe(false);
    leave();
    await expect.poll(() => paddle.opened[0]?.signal.aborted).toBe(true);
  });
});

describe("buying", () => {
  test("a tap without the tick points at the box, and the tick clears the hint", async () => {
    const { paddle } = await mountPaywall({ signedInAs: learner });
    const button = page.getByRole("button", { name: buyWords });
    await expect.element(consent).not.toBeChecked();
    await expect.element(button).toHaveAttribute("aria-disabled", "false");

    await button.click();

    await expect.element(consent).toHaveFocus();
    await expect.element(consent).toHaveAttribute("aria-invalid", "true");
    await expect.element(consent).toHaveAccessibleDescription("Tick the box above to continue");
    expect(paddle.opened).toHaveLength(0);

    await consent.click();
    await expect.element(consent).toHaveAttribute("aria-invalid", "false");
    await expect.element(page.getByText("Tick the box above to continue")).not.toBeInTheDocument();
  });

  test("signs the Learner in, opens one checkout, turns the Pass on and opens the phrase", async () => {
    const { server, paddle, calls } = await mountPaywall({ phrase: lockedPhrase });
    await consent.click();
    await page.getByRole("button", { name: buyWords }).click();
    await signIn();

    await expect.poll(() => paddle.opened.length).toBe(1);
    expect(paddle.opened[0]).toMatchObject({
      config: server.checkoutConfig,
      priceId: "pri_pass_90d",
      customerEmail: learner.email,
      customData: {
        learnerId: learner.learnerId,
        art16mConsentedAt: day0.toISOString(),
        legalTextDate,
      },
    });
    server.passUntil(daysAfter(90));
    paddle.emit("checkout.completed");

    await expect.element(page.getByText("Your 90-Day Thailand Pass is on")).toBeVisible();
    await expect.element(page.getByText(/90 days left - until 26 Apr\./)).toBeVisible();
    expect(calls).toEqual([]);
    await page.getByRole("button", { name: "Done" }).click();
    expect(calls).toEqual(["phrase"]);
  });

  test.each([
    { from: "a phrase", phrase: lockedPhrase, leads: "phrase" },
    { from: "nowhere", phrase: undefined, leads: "close" },
  ])(
    "never opens Paddle when signing in finds an active Pass (from $from)",
    async ({ phrase, leads }) => {
      const { paddle, calls } = await mountPaywall({
        phrase,
        serve: (billing) => billing.passUntil(daysAfter(40)),
      });
      await consent.click();
      await page.getByRole("button", { name: buyWords }).click();
      await signIn();

      await expect.poll(() => calls).toEqual([leads]);
      expect(paddle.opened).toHaveLength(0);
    },
  );

  test("'Already have a pass?' opens the phrase when the account has one", async () => {
    const { paddle, calls } = await mountPaywall({
      phrase: lockedPhrase,
      serve: (billing) => billing.passUntil(daysAfter(40)),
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
    await consent.click();
    await page.getByRole("button", { name: buyWords }).click();

    await expect
      .element(alert)
      .toHaveTextContent("You appear to be offline. Check your connection and try again.");
    expect(paddle.opened).toHaveLength(0);
    await expect.element(consent).toBeChecked();
    await expect.element(page.getByRole("button", { name: buyWords })).toBeVisible();
  });

  test("a declined card stays in the form, and after Close the focus is on Try again", async () => {
    const { paddle } = await mountPaywall({ signedInAs: learner });
    await consent.click();
    await page.getByRole("button", { name: buyWords }).click();
    await expect.element(checkout).toBeVisible();
    paddle.emit(paysByCard, "checkout.payment_failed");
    await expect.element(checkout.getByRole("status")).toHaveTextContent("Tax included.");
    await checkout.getByRole("button", { name: "Close" }).click();

    await expect
      .element(alert)
      .toHaveTextContent(
        "Payment didn't go through.You weren't charged.You can also use another card.",
      );
    const again = page.getByRole("button", { name: "Try again - $19.99" });
    await expect.element(again).toHaveFocus();
    await expect.element(consent).toBeChecked();

    await again.click();
    await expect.poll(() => paddle.opened.length).toBe(2);
    await expect.element(checkout).toBeVisible();
    await expect.element(alert).not.toBeInTheDocument();
  });

  test("after a Paddle error it asks the server, then never claims nothing was charged", async () => {
    const { paddle, clock } = await mountPaywall({ signedInAs: learner });
    await consent.click();
    await page.getByRole("button", { name: buyWords }).click();
    await expect.poll(() => paddle.opened.length).toBe(1);
    const letGo = clock.hold();
    paddle.emit("checkout.error", "checkout.closed");

    await expect.element(page.getByRole("status")).toHaveTextContent("Checking your payment...");
    await expect
      .element(page.getByRole("button", { name: "Checking your payment..." }))
      .toHaveAttribute("aria-disabled", "true");
    letGo();

    await expect
      .element(alert)
      .toHaveTextContent(
        "We couldn't confirm your payment. Check your email for a Paddle receipt before trying again. If you have one, contact us.",
      );
    await expect
      .element(page.getByRole("link", { name: "contact us" }))
      .toHaveAttribute("href", `mailto:${supportEmail}`);
    expect(document.body.textContent).not.toContain("You weren't charged");
    await expect.element(consent).not.toBeChecked();
    await page.getByRole("button", { name: buyWords }).click();
    await expect.element(page.getByText("Tick the box above to continue")).toBeVisible();
    expect(paddle.opened).toHaveLength(1);
  });

  test("a payment that went through in spite of a Paddle error turns the Pass on", async () => {
    const { server, paddle } = await mountPaywall({ signedInAs: learner });
    await consent.click();
    await page.getByRole("button", { name: buyWords }).click();
    await expect.poll(() => paddle.opened.length).toBe(1);
    server.passUntil(daysAfter(90));
    paddle.emit("checkout.error");

    await expect.element(page.getByText("Your 90-Day Thailand Pass is on")).toBeVisible();
  });

  test("a paid Pass that is slow to turn on says so and leads to Settings", async () => {
    const { paddle, clock, calls } = await mountPaywall({ signedInAs: learner });
    await consent.click();
    await page.getByRole("button", { name: buyWords }).click();
    await expect.poll(() => paddle.opened.length).toBe(1);
    const letGo = clock.hold();
    paddle.emit("checkout.completed");
    await expect
      .element(page.getByRole("button", { name: "Activating your pass..." }))
      .toBeVisible();
    letGo();

    await expect.element(page.getByText("Payment received", { exact: true })).toBeVisible();
    await expect.element(page.getByText(/you don't need to buy again/)).toBeVisible();
    await page.getByRole("button", { name: "OK" }).click();
    expect(calls).toEqual(["settings"]);
  });
});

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

function passUntil(expiresAt: Date, checkedAt: Date) {
  return { status: "thailand_pass", expiresAt, passEndedAt: null, checkedAt } as const;
}
