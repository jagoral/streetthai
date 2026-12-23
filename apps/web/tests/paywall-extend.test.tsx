import { describe, expect, test } from "vitest";
import { page } from "vitest/browser";
import { daysAfter, learner } from "./billing-harness.ts";
import { alert, buyWords, consent, mountPaywall, usePaywallPage } from "./paywall-harness.tsx";
import { worstCaseCard } from "./phrase-content.ts";
import { boxOf, expectNoHorizontalOverflow, expectReadable, settle } from "./screen-checks.ts";
import { zoomText } from "./zoom-text.ts";

usePaywallPage("streetthai-extend-test");

describe("extending", () => {
  test("shows the days ahead, says them to a screen reader, and adds 90 days", async () => {
    const { server, paddle, calls } = await mountPaywall({
      signedInAs: learner,
      serve: (billing) => billing.passUntil(daysAfter(12)),
    });
    await expect
      .element(page.getByRole("heading", { level: 1, name: "Extend your Pass" }))
      .toBeVisible();
    await expect
      .element(page.getByText("102 days left after you extend. Will end 8 May."))
      .toBeInTheDocument();
    expect(marks()).toEqual({ left: 2, added: 9 });
    await expect.element(page.getByText("12 left + 90 more")).toBeVisible();

    await consent.click();
    await page.getByRole("button", { name: "Extend by 90 days - $19.99" }).click();
    await expect.poll(() => paddle.opened.length).toBe(1);
    server.passUntil(daysAfter(102));
    paddle.emit("checkout.completed");
    await expect.element(page.getByText("Pass extended")).toBeVisible();
    await page.getByRole("button", { name: "Done" }).click();
    expect(calls).toEqual(["close"]);
  });

  test.each([274, 275])("is for sale with %i days left", async (days) => {
    await mountPaywall({
      signedInAs: learner,
      serve: (billing) => billing.passUntil(daysAfter(days)),
    });
    await expect
      .element(page.getByRole("button", { name: "Extend by 90 days - $19.99" }))
      .toBeVisible();
    await expect.element(consent).toBeVisible();
    expect(document.body.textContent).toContain(`${days + 90} days left after you extend.`);
  });

  test("is not for sale with 276 days left", async () => {
    const { paddle } = await mountPaywall({
      signedInAs: learner,
      serve: (billing) => billing.passUntil(daysAfter(276)),
    });
    const button = page.getByRole("button", { name: "365-day maximum reached" });
    await expect.element(button).toHaveAttribute("aria-disabled", "true");
    await expect.element(page.getByText("276", { exact: true })).toBeVisible();
    await expect.element(page.getByText("days left", { exact: true })).toBeVisible();
    await expect.element(consent).not.toBeInTheDocument();
    expect(page.getByRole("main").element().textContent).not.toMatch(/\$|more|Will end/);
    expect(marks()).toEqual({ left: 28, added: 0 });
    await button.click({ force: true });
    expect(paddle.opened).toHaveLength(0);
  });

  test("shows the new date instead of selling when another phone has just extended", async () => {
    const { server, paddle } = await mountPaywall({
      signedInAs: learner,
      serve: (billing) => billing.passUntil(daysAfter(12)),
    });
    await expect.element(page.getByText("12 left + 90 more")).toBeVisible();
    await consent.click();
    server.passUntil(daysAfter(102));
    await page.getByRole("button", { name: "Extend by 90 days - $19.99" }).click();

    await expect.element(page.getByText("102 left + 90 more")).toBeVisible();
    expect(paddle.opened).toHaveLength(0);
  });
});

describe.each(["light", "dark"] as const)("in %s at 360px", (theme) => {
  test.each([1, 2])(
    "at zoom %s the longest phrase fits, targets are 44px, words read",
    async (zoom) => {
      document.documentElement.classList.toggle("dark", theme === "dark");
      await zoomText(zoom);
      const { paddle } = await mountPaywall({ phrase: worstCaseCard(), signedInAs: learner });
      const strokes = [...document.querySelectorAll('[data-slot="locked-tune"] svg')];
      expect(Math.min(...strokes.map((stroke) => boxOf(stroke).width))).toBeGreaterThan(2);
      await page.getByRole("button", { name: buyWords }).click();
      await expect
        .element(
          page.getByText(
            zoom === 2 ? "Tick this box to continue" : "Tick the box above to continue",
          ),
        )
        .toBeInViewport();
      await consent.click();
      await page.getByRole("button", { name: buyWords }).click();
      await expect.poll(() => paddle.opened.length).toBe(1);
      paddle.emit("checkout.payment_failed", "checkout.closed");
      await expect.element(alert).toBeInViewport();

      const main = page.getByRole("main").element();
      await settle(main);
      expectNoHorizontalOverflow(main);
      expectReadable(main);
      for (const button of main.querySelectorAll("button")) {
        expect(boxOf(button).height).toBeGreaterThanOrEqual(44);
      }
      const footer = main.querySelector('[data-slot="screen-footer"]');
      expect(footer && getComputedStyle(footer).position).toBe(zoom === 2 ? "static" : "sticky");
    },
  );

  test.each([1, 2])("at zoom %s the longest extension fits in four rows", async (zoom) => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    await zoomText(zoom);
    await mountPaywall({
      signedInAs: learner,
      serve: (billing) => billing.passUntil(daysAfter(275)),
    });
    await expect.element(page.getByText("275 left + 90 more")).toBeInTheDocument();
    const main = page.getByRole("main").element();
    await settle(main);
    expectNoHorizontalOverflow(main);
    expectReadable(main);
    const rows = new Set(
      [...main.querySelectorAll('[data-slot="days-ahead"] > *')].map((mark) => {
        const { top, height } = boxOf(mark);
        return Math.round(top + height / 2);
      }),
    );
    expect(rows.size).toBe(4);
  });
});

function marks(): Record<"left" | "added", number> {
  const today = 1;
  return {
    left: today + document.querySelectorAll('[data-mark="left"]').length,
    added: document.querySelectorAll('[data-mark="added"]').length,
  };
}
