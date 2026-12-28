import { designTokensCss } from "@streetthai/ui";
import { createRoot } from "react-dom/client";
import { afterEach, beforeAll, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { BillingApiError, type BillingApiClient } from "../src/billing/api-client.ts";
import { createSessionStore, type LearnerSession } from "../src/billing/session-store.ts";
import { SignInSheet } from "../src/features/account/sign-in-sheet.tsx";
import globalCss from "../src/styles.css?inline";
import { PaymentOpenError } from "../src/lib/payment-hold.ts";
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
  const triedCodes: string[] = [];
  let serverIsDown = false;
  let isPayingElsewhere = false;
  const signedIn: LearnerSession[] = [];
  const sessionStore = createSessionStore();

  const billingApi: BillingApiClient = {
    session: sessionStore,
    async sendEmailOtp(email) {
      sentTo.push(email);
    },
    async verifyEmailOtp(email, otp) {
      triedCodes.push(otp);
      if (isPayingElsewhere) throw new PaymentOpenError();
      if (serverIsDown) throw new BillingApiError("internal", 500, "Down");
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
    async startPass() {
      throw new Error("unused");
    },
    async cancelPass() {
      throw new Error("unused");
    },
    async turnPassOnAgain() {
      throw new Error("unused");
    },
    async changeCard() {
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
  await expect
    .element(page.getByRole("alert"))
    .toHaveTextContent("That code isn't right. Check the newest email.");

  await zoomText(2);
  const sheet = page.getByRole("dialog").element();
  await settle(sheet);
  expectNoHorizontalOverflow(sheet);
  expectTargets(sheet);
  await zoomText(1);

  await page.getByRole("button", { name: "Resend code" }).click();
  await expect.element(page.getByRole("status")).toHaveTextContent("Sent a new 6-digit code.");
  await expect.element(code).toHaveValue("");
  await expect.element(code).toHaveFocus();
  expect(triedCodes).toEqual(["000000"]);

  await userEvent.keyboard("111111");
  await expect.element(page.getByRole("alert")).toBeVisible();
  isPayingElsewhere = true;
  await pasteInto(code.element(), "482 913");
  await expect
    .element(page.getByRole("alert"))
    .toHaveTextContent(
      "Your code was right, but a payment is open in another tab, and signing in now would interrupt it. Finish the payment or close it. Then choose “Resend code” here, because this code is used up.",
    );
  await expect.element(code).toHaveValue("");
  await expect.element(page.getByRole("button", { name: "Continue" })).toBeDisabled();
  isPayingElsewhere = false;
  serverIsDown = true;
  for (const tried of [4, 5]) {
    await pasteInto(code.element(), "482 913");
    await expect.poll(() => triedCodes.length).toBe(tried);
    await expect.element(code).toHaveValue("482913");
    await expect.element(code).toBeEnabled();
  }
  serverIsDown = false;
  await page.getByRole("button", { name: "Continue" }).click();

  await expect
    .poll(() => signedIn)
    .toEqual([{ learnerId: "learner-42", email: "maya@example.com", token: "tok-42" }]);
  expect(triedCodes).toEqual(["000000", "111111", ...Array.from({ length: 4 }, () => "482913")]);
  expect(open).toBe(false);
});

/** Pastes `text` as the browser does, from a field that it was copied from. */
async function pasteInto(field: Element, text: string): Promise<void> {
  const source = document.createElement("input");
  source.value = text;
  field.after(source);
  source.select();
  await userEvent.copy();
  source.remove();
  await userEvent.click(field);
  await userEvent.paste();
}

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
