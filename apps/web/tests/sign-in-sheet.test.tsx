import { designTokensCss } from "@streetthai/ui";
import { createRoot } from "react-dom/client";
import { afterEach, beforeAll, expect, test } from "vitest";
import { page } from "vitest/browser";
import { BillingApiError, type BillingApiClient } from "../src/billing/api-client.ts";
import { createSessionStore, type LearnerSession } from "../src/billing/session-store.ts";
import { SignInSheet } from "../src/features/account/sign-in-sheet.tsx";
import globalCss from "../src/styles.css?inline";
import { FakeClock, clearTestDatabases, openTestConnection } from "./billing-harness.ts";
import { expectNoHorizontalOverflow, expectTargets, settle } from "./screen-checks.ts";
import { zoomText } from "./zoom-text.ts";

const TEST_DB_NAME = "streetthai-sign-in-test";
const connection = openTestConnection(TEST_DB_NAME);
const unmounts: Array<() => void> = [];

beforeAll(() => {
  const style = document.createElement("style");
  style.textContent = `${designTokensCss}${globalCss}`;
  document.head.append(style);
});

afterEach(async () => {
  for (const unmount of unmounts.splice(0)) {
    unmount();
  }
  const { db } = await connection.open();
  await db.close();
  await clearTestDatabases(TEST_DB_NAME);
});

test("email-code Sign-In sheet validates input, rejects a wrong code, and verifies a valid 6-digit code", async () => {
  const sentTo: string[] = [];
  const signedIn: LearnerSession[] = [];
  const sessionStore = createSessionStore();

  const billingApi: BillingApiClient = {
    session: sessionStore,
    async sendEmailOtp(email) {
      sentTo.push(email);
    },
    async verifyEmailOtp(email, otp) {
      if (otp !== "482913") {
        throw new BillingApiError("bad-request", 400, "Invalid OTP");
      }
      const next: LearnerSession = { learnerId: "learner-42", email, token: "tok-42" };
      sessionStore.write(next);
      return next;
    },
    async signOut() {
      sessionStore.write(null);
    },
    async getCheckoutConfig() {
      throw new Error("unused");
    },
    async getLearnerEntitlement() {
      throw new Error("unused");
    },
  };

  const { db } = await connection.open();
  let open = true;
  mount(
    <SignInSheet
      open={open}
      onOpenChange={(next) => {
        open = next;
      }}
      reason="paywall"
      billingApi={billingApi}
      db={db}
      clock={new FakeClock()}
      onSignedIn={(verified) => signedIn.push(verified)}
    />,
  );

  await expect.element(page.getByText("Sign in to continue")).toBeVisible();
  await page.getByLabelText("Email").fill("not-an-email");
  await page.getByRole("button", { name: "Send 6-digit code" }).click();
  await expect
    .element(page.getByRole("alert"))
    .toHaveTextContent("Enter a valid email address, like name@example.com.");

  await page.getByLabelText("Email").fill("maya@example.com");
  await page.getByRole("button", { name: "Send 6-digit code" }).click();

  expect(sentTo).toEqual(["maya@example.com"]);
  await expect.element(page.getByText("Check your inbox")).toBeVisible();
  await expect.element(page.getByText("maya@example.com")).toBeVisible();

  const code = page.getByLabelText("6-digit code");
  await expect.element(code).toHaveFocus();
  await code.fill("00000");
  await expect.element(page.getByRole("button", { name: "Continue" })).toBeDisabled();
  await code.fill("000000");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect
    .element(page.getByRole("alert"))
    .toHaveTextContent("That code isn't right. Check the newest email.");

  await zoomText(2);
  const sheet = page.getByRole("dialog").element();
  await settle(sheet);
  expectNoHorizontalOverflow(sheet);
  expectTargets(sheet);
  await zoomText(1);

  await code.fill("482913");
  await page.getByRole("button", { name: "Continue" }).click();

  expect(signedIn).toEqual([
    { learnerId: "learner-42", email: "maya@example.com", token: "tok-42" },
  ]);
  expect(open).toBe(false);
});

function mount(element: React.ReactNode): void {
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  root.render(element);
  unmounts.push(() => {
    root.unmount();
    container.remove();
  });
}
