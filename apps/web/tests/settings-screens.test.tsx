import { describe, expect, test } from "vitest";
import { page } from "vitest/browser";
import { supportEmail } from "../src/legal/refund.ts";
import { day0, daysAfter, learner } from "./billing-harness.ts";
import {
  boxOf,
  expectNoHorizontalOverflow,
  expectReadable,
  expectTargets,
  settle,
} from "./screen-checks.ts";
import { mountSettings, row, useSettingsPage } from "./settings-harness.tsx";
import { zoomText } from "./zoom-text.ts";

useSettingsPage("streetthai-settings-screens-test");

describe("the account screen", () => {
  test("names the account, its rights by email, and signs out at once without waiting for the server", async () => {
    const { server, db } = await mountSettings({ passUntil: daysAfter(62) });
    const neverAnswers = new Promise<void>(() => {});
    server.api.signOut = () => neverAnswers;
    await row(`${learner.email} Signed in with email`).click();

    await expect
      .element(page.getByRole("heading", { level: 1, name: learner.email }))
      .toBeVisible();
    await expect
      .element(
        page.getByText(
          "If you have a Thailand Pass, it is in your account. Your saved phrases and your progress go there when you have a signal. On other devices, sign in, and you find them there.",
        ),
      )
      .toBeVisible();
    await expect
      .element(row(/^Withdraw from contract/))
      .toHaveAttribute("href", "/refund?from=app");
    await expect
      .element(row(/^Delete Account & Data/))
      .toHaveAttribute("href", `mailto:${supportEmail}`);

    await page.getByRole("button", { name: "Sign out" }).click();
    await expect.poll(() => server.api.session.read()).toBeNull();
    await expect.poll(() => db.readOfflineEntitlement(day0).hasPaidAccess).toBe(false);
    await expect.element(row("Free See the Thailand Pass")).toBeVisible();
  });

  test("Back returns to the row that opened it", async () => {
    await mountSettings({ passUntil: daysAfter(62) });
    const account = row(`${learner.email} Signed in with email`);
    await account.click();
    await page.getByRole("link", { name: "Back to Settings" }).click();
    await expect.element(account).toHaveFocus();
  });
});

test("Help and legal links to support, receipts and the legal pages", async () => {
  await mountSettings({ path: "/settings/help" });
  await expect
    .element(row(`Contact us ${supportEmail} · We reply in English.`))
    .toHaveAttribute("href", `mailto:${supportEmail}`);
  for (const [name, href] of [
    ["Terms", "/terms?from=app"],
    ["Privacy", "/privacy?from=app"],
    ["Refunds", "/refund?from=app"],
  ] as const) {
    await expect
      .element(page.getByRole("link", { name, exact: true }))
      .toHaveAttribute("href", href);
  }
});

describe.each(["light", "dark"] as const)("in %s at 360px", (theme) => {
  test.each([1, 2])("at zoom %s nothing is cut, targets are 44px and words read", async (zoom) => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    await zoomText(zoom);
    const { db } = await mountSettings({
      passUntil: daysAfter(62),
      signedInAs: { ...learner, email: "a.very.long.traveler.address@a-long-example-domain.com" },
    });
    await db.savePoliteParticle("krap");
    const main = page.getByRole("main").element();
    await expect.element(row("Thailand Pass Next payment on 29 March")).toBeVisible();
    await expectWhole(main);

    await row(/^Polite word/).click();
    const sheet = page.getByRole("dialog", { name: "Polite word" });
    await expect.element(sheet).toBeVisible();
    await settle(sheet.element());
    expectNoHorizontalOverflow(sheet.element());
    expectTargets(sheet.element());
    expectReadable(sheet.element(), '[data-slot="tone-syllables"] *');
    expect(boxOf(sheet.element()).top).toBeGreaterThanOrEqual(0);
    await page.getByRole("button", { name: "Close" }).click();

    await row("Thailand Pass Next payment on 29 March").click();
    await expect
      .element(
        page.getByText(
          "The next $9.99 is taken on Sunday 29 March at 00:00, and then every month until you cancel.",
        ),
      )
      .toBeVisible();
    await expectWhole(page.getByRole("main").element());
  });
});

async function expectWhole(container: Element): Promise<void> {
  await settle(container);
  expectNoHorizontalOverflow(container);
  expectTargets(container);
  expectReadable(container);
}
