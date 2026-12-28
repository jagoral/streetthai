import { createRoot } from "react-dom/client";
import { afterEach, expect, test } from "vitest";
import { page } from "vitest/browser";
import { ClaimQuestion } from "../src/features/account/claim-question.tsx";
import { AnsweredElsewhereError } from "../src/features/account/answered-elsewhere.ts";
import { PaymentOpenError } from "../src/lib/payment-hold.ts";
import type { UnclaimedQuestion } from "../src/sync/unclaimed.ts";
import { useSettingsPage } from "./settings-harness.tsx";

useSettingsPage("streetthai-claim-question");

const unmounts: (() => void)[] = [];
const question = page.getByRole("dialog", { name: "Are these phrases yours?" });
const done = page.getByRole("dialog", { name: "The phrases are added" });
const button = (name: string) => page.getByRole("button", { name, exact: true });

afterEach(() => {
  for (const unmount of unmounts.splice(0)) unmount();
});

async function open(changed: Partial<UnclaimedQuestion> = {}) {
  await page.viewport(390, 844);
  const calls: string[] = [];
  const say = (what: string) => async () => void calls.push(what);
  const found: UnclaimedQuestion = {
    found: { opened: 1, saved: 1, phrases: ["hello", "bye"] },
    yes: say("yes"),
    no: say("no"),
    ...changed,
  };
  render(async () => found, calls);
  await expect.element(question).toBeVisible();
  return calls;
}

/** Something else than phrases was learned or changed. */
async function openWithout(more: Partial<UnclaimedQuestion["found"]> = {}) {
  await page.viewport(390, 844);
  const calls: string[] = [];
  const say = (what: string) => async () => void calls.push(what);
  const found = { opened: 0, saved: 0, phrases: [], ...more };
  render(async () => ({ found, yes: say("yes"), no: say("no") }), calls);
  await expect
    .element(page.getByRole("dialog", { name: /^Is this progress yours|^Was this you/ }))
    .toBeVisible();
  return calls;
}

function render(look: () => Promise<UnclaimedQuestion | undefined>, calls: string[]) {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  unmounts.push(() => {
    root.unmount();
    host.remove();
  });
  root.render(
    <ClaimQuestion
      look={look}
      loadAnew={() => void calls.push("load anew")}
      meaningOf={() => undefined}
    />,
  );
}

test("a yes says that it is done, and only then the app loads anew", async () => {
  const calls = await open();
  await button("Yes, add them to my account").click();
  await expect.element(done.getByText("These phrases now belong to your account.")).toBeVisible();
  expect(calls).toEqual(["yes"]);
  await button("Go on").click();
  expect(calls).toEqual(["yes", "load anew"]);
});

test("a no adds nothing, and the app loads anew without them", async () => {
  const calls = await open();
  await button("No, they are not mine").click();
  expect(calls).toEqual(["no", "load anew"]);
});

test("a yes that failed says so, and the next one can work", async () => {
  let tries = 0;
  const calls = await open({
    yes: async () => {
      tries += 1;
      if (tries === 1) throw new Error("the disk is full");
    },
  });
  await button("Yes, add them to my account").click();
  await expect
    .element(question.getByRole("alert"))
    .toHaveTextContent("That did not work. Please try again.");
  await button("Yes, add them to my account").click();
  await expect.element(done).toBeVisible();
  expect(calls).toEqual([]);
});

test("a no while a payment is open in another tab says what to do first", async () => {
  const calls = await open({ no: () => Promise.reject(new PaymentOpenError()) });
  await button("No, they are not mine").click();
  await expect
    .element(question.getByRole("alert"))
    .toHaveTextContent(
      "A payment is open in another tab. Finish it or close it first, and then answer here.",
    );
  expect(calls).toEqual([]);
});

test("a yes to progress without phrases speaks of no phrases", async () => {
  const host = await openWithout();
  await button("Yes, it was me").click();
  await expect.element(page.getByRole("dialog", { name: "The progress is yours" })).toBeVisible();
  await expect
    .element(
      page.getByText(
        "What was learned or changed here goes to your account when you have a signal.",
      ),
    )
    .toBeVisible();
  expect(host).toEqual(["yes"]);
});

test("a yes to a name alone leads on at once, because nothing goes to the account", async () => {
  const calls = await openWithout({ isOnlyAboutThem: true });
  await button("Yes, it was me").click();
  await expect.poll(() => calls).toEqual(["yes", "load anew"]);
});

test("a no after a yes in another tab says that the phrases are in the account, and leads on", async () => {
  const calls = await open({ no: () => Promise.reject(new AnsweredElsewhereError()) });
  await button("No, they are not mine").click();
  const answered = page.getByRole("dialog", { name: "You have already answered" });
  await expect
    .element(
      answered.getByText(
        "In another tab of the app, somebody has answered yes. These phrases now belong to your account.",
      ),
    )
    .toBeVisible();
  await button("Go on").click();
  expect(calls).toEqual(["load anew"]);
});

test("without anything to ask about, or when the device cannot look, nothing opens", async () => {
  const looks: string[] = [];
  render(async () => void looks.push("nothing there"), []);
  render(() => {
    looks.push("cannot look");
    return Promise.reject(new Error("no locks"));
  }, []);
  await expect.poll(() => looks).toEqual(["nothing there", "cannot look"]);
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
});
