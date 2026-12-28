import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { EndedSession } from "../src/features/account/ended-session.tsx";
import {
  clearTestDatabases,
  FakeBillingServer,
  FakeClock,
  learner,
  openFirst,
  openTestConnection,
  signInCode,
} from "./billing-harness.ts";
import {
  expectNoHorizontalOverflow,
  expectReadable,
  expectTargets,
  settle,
  type PageSize,
} from "./screen-checks.ts";
import { PaymentOpenError } from "../src/lib/payment-hold.ts";
import { useSettingsPage } from "./settings-harness.tsx";

useSettingsPage("streetthai-ended-session");

const dbName = "streetthai-ended-session-test";
const phone: PageSize = [390, 844];
const ends: (() => Promise<void>)[] = [];
const question = page.getByRole("dialog", { name: "Is this your account?" });
const goodbye = page.getByRole("dialog", {
  name: /^You are signed out$|^Your progress is still on this (?:phone|device)$/,
});
const button = (name: string) => page.getByRole("button", { name, exact: true });

beforeEach(() => clearTestDatabases(dbName));

afterEach(async () => {
  for (const end of ends.splice(0)) await end();
  await clearTestDatabases(dbName);
});

/** The app after the session has ended. `calls` says what the question asked it to do. */
async function open(
  [width, height]: PageSize = phone,
  leave?: () => Promise<void>,
  account?: string,
  signedOut?: "all" | "some",
) {
  await page.viewport(width, height);
  const calls: string[] = [];
  const { api } = new FakeBillingServer(null);
  const connection = openTestConnection(dbName);
  await openFirst(connection);
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  ends.push(async () => {
    root.unmount();
    host.remove();
    await (await connection.open()).db.close();
  });
  root.render(
    <EndedSession
      left={{
        hidden: () => account,
        startEmpty: () => void calls.push("start empty"),
        isToAsk: () => !calls.includes("asked"),
        noteAsked: () => void calls.push("asked"),
        leave: leave ?? (async () => void calls.push("leave")),
        signedOut: () => (calls.includes("read") ? undefined : signedOut),
        forgetSignOut: () => void calls.push("read"),
      }}
      connection={connection}
      billingApi={api}
      clock={new FakeClock()}
    />,
  );
  const shown = signedOut === undefined ? question : goodbye;
  await expect.element(shown).toBeVisible();
  await settle(shown.element());
  return { calls, api };
}

test.each([
  ["a phone", phone, "phone"],
  ["a narrow phone", [320, 640], "phone"],
  ["a laptop", [1280, 800], "device"],
] as const)("on %s it fits, and says what happens without an answer", async (_, size, device) => {
  await open(size);
  await expect
    .element(
      question.getByText(
        `Nobody is signed in, but the phrases of an account are still on this ${device}. If they are not yours, start with an empty app. They come back when the owner signs in here, unless the account was deleted. If you go on without signing in, the app asks at the next sign-in whose the new phrases are.`,
      ),
    )
    .toBeVisible();
  expectNoHorizontalOverflow(question.element());
  expectTargets(question.element());
  expectReadable(question.element());
});

test.each(["Go on without signing in", "Close"])(
  "%s changes nothing, and the question is away for today",
  async (name) => {
    const { calls } = await open();
    await button(name).click();
    await expect.element(question).not.toBeInTheDocument();
    expect(calls).toEqual(["asked"]);
  },
);

test("a no leaves the account, and one that failed says so and can be repeated", async () => {
  let tries = 0;
  await open(phone, async () => {
    tries += 1;
    if (tries === 1) throw new Error("the disk is full");
  });
  await button("No, start with an empty app").click();
  await expect.element(question.getByText("That did not work. Please try again.")).toBeVisible();
  await button("No, start with an empty app").click();
  await expect.element(question.getByRole("alert")).not.toBeInTheDocument();
  expect(tries).toBe(2);
});

test("a yes opens the sign-in, and after it nothing is asked", async () => {
  const { api, calls } = await open();
  await button("Yes, sign in").click();
  await page.getByRole("textbox", { name: "Email" }).fill(learner.email);
  await button("Send 6-digit code").click();
  await page.getByLabelText("6-digit code").fill(signInCode);

  await expect.poll(() => api.session.read()?.email).toBe(learner.email);
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
  expect(calls).toEqual([]);
});

test("a no while a payment is open in another tab says what to do first", async () => {
  await open(phone, () => Promise.reject(new PaymentOpenError()));
  await button("No, start with an empty app").click();
  await expect
    .element(question.getByRole("alert"))
    .toHaveTextContent(
      "A payment is open in another tab. Finish it or close it first, and then answer here.",
    );
});

const account = "t…@example.com";

test.each([
  ["a phone", phone, "phone"],
  ["a narrow phone", [320, 640], "phone"],
  ["a laptop", [1280, 800], "device"],
] as const)(
  "on %s hidden phrases are said to be safe, with two answers and no way around them",
  async (_, size, device) => {
    const { calls } = await open(size, undefined, account);
    expect(question.element().textContent).toContain(
      `${account} was signed out, because the app was not opened here with a signal for 90 days, or because the account was deleted. Its phrases are still on this ${device}, but hidden.If it is your account, sign in to it, and they come back. Only if you deleted the account, they do not. If you say no, they stay hidden here for their owner. You can still sign in later.`,
    );
    await expect.element(button("Close")).not.toBeInTheDocument();
    await expect.element(button("Go on without signing in")).not.toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    await expect.element(question).toBeVisible();
    expectNoHorizontalOverflow(question.element());
    expectTargets(question.element());
    expectReadable(question.element());
    await button("No, start with an empty app").click();
    await expect.element(question).not.toBeInTheDocument();
    expect(calls).toEqual(["start empty"]);
  },
);

test("whoever signs in and is not the owner hears that the hidden phrases are in another account", async () => {
  const { api } = await open(phone, undefined, account);
  await button("Yes, sign in").click();
  await page.getByRole("textbox", { name: "Email" }).fill(learner.email);
  await button("Send 6-digit code").click();
  await page.getByLabelText("6-digit code").fill(signInCode);
  await expect.poll(() => api.session.read()?.email).toBe(learner.email);

  const other = page.getByRole("dialog", { name: "The hidden phrases are from another account" });
  await expect.element(other).toBeVisible();
  expect(other.element().textContent).toContain(
    `You are signed in as ${learner.email}, but the phrases that are hidden here belong to another account, ${account}. If that account is yours too, sign out in Settings and sign in with that address. If it was deleted, its phrases do not come back.`,
  );
  await button("Go on").click();
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
});

test.each([
  [
    "all",
    phone,
    "Your phrases and your progress are in your account. The app removes them from this phone, and they come back when you sign in again. “Sign in” is at the top of this page.",
  ],
  [
    "some",
    [1280, 800],
    "You are signed out, but the app could not make sure that everything is in your account. So it keeps your phrases and your progress here, hidden, and shows them to nobody. Sign in on this device again when you have a signal, and the app sends the rest. If you delete the data of this website before that, the rest is lost.",
  ],
  [
    "some",
    [320, 640],
    "So it keeps your phrases and your progress here, hidden, and shows them to nobody.",
  ],
] as const)("after a sign-out with %s sent it says so once", async (sent, size, words) => {
  const { calls } = await open(size, undefined, undefined, sent);
  expect(goodbye.element().textContent).toContain(words);
  expectNoHorizontalOverflow(goodbye.element());
  expectTargets(goodbye.element());
  expectReadable(goodbye.element());
  await button("Go on").click();
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
  expect(calls).toEqual(["read"]);
});

test("a very long address fits", async () => {
  const long = `t…@${"very-long-name-of-a-company".repeat(4)}.example`;
  await open([320, 640], undefined, long);
  expect(question.element().textContent).toContain(long);
  expectNoHorizontalOverflow(question.element());
});
