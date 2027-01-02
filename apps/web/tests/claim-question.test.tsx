import { createRoot } from "react-dom/client";
import { afterEach, expect, test } from "vitest";
import { page } from "vitest/browser";
import { ClaimQuestion } from "../src/features/account/claim-question.tsx";
import {
  AnsweredElsewhereError,
  MoreLearnedError,
} from "../src/features/account/answered-elsewhere.ts";
import { PaymentOpenError } from "../src/lib/payment-hold.ts";
import type { UnclaimedQuestion } from "../src/sync/unclaimed.ts";
import {
  expectNoHorizontalOverflow,
  expectReadable,
  expectTargets,
  settle,
  type PageSize,
} from "./screen-checks.ts";
import { useSettingsPage } from "./settings-harness.tsx";

useSettingsPage("streetthai-claim-question");

const account = "ann@example.com";
const unmounts: (() => void)[] = [];
const question = page.getByRole("dialog", { name: "Are these phrases yours?" });
const confirm = page.getByRole("dialog", { name: "Add 2 phrases to your account?" });
const button = (name: string) => page.getByRole("button", { name, exact: true });

afterEach(() => {
  for (const unmount of unmounts.splice(0)) unmount();
});

async function open(
  changed: Partial<UnclaimedQuestion> = {},
  [width, height]: PageSize = [390, 844],
) {
  await page.viewport(width, height);
  const calls: string[] = [];
  const say = (what: string) => async () => void calls.push(what);
  const found: UnclaimedQuestion = {
    found: { opened: 1, saved: 1, phrases: ["hello", "bye"] },
    account,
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
  render(async () => ({ found, account, yes: say("yes"), no: say("no") }), calls);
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
      meaningOf={(id) => ({ hello: "Hello!", bye: "Goodbye." })[id]}
    />,
  );
}

test("a yes shows first what goes into which account, and only the second tap adds it", async () => {
  const calls = await open();
  await button("Yes, they are mine").click();
  await expect.element(confirm).toBeVisible();
  expect(confirm.element().textContent).toContain(
    `“Hello!” and “Goodbye” go into the account ${account}.Then they are mixed with everything else in this account. This cannot be undone.`,
  );
  expect(calls, "nothing is written yet, so after a stop the question comes again").toEqual([]);
  await button("Put them into my account").click();
  await expect.poll(() => calls).toEqual(["yes", "load anew"]);
});

test("after a yes there is a way back to the question, and then a no is a no", async () => {
  const calls = await open();
  await button("Yes, they are mine").click();
  await expect.element(button("Close")).not.toBeInTheDocument();
  await button("Go back to the question").click();
  await expect.element(question).toBeVisible();
  expect(calls).toEqual([]);
  await button("No, they are not mine").click();
  await expect.poll(() => calls).toEqual(["no", "load anew"]);
});

test.each([
  ["a phone", [390, 844], "phone"],
  ["a narrow phone", [320, 640], "phone"],
  ["a laptop", [1280, 660], "device"],
] as const)(
  "on %s the second step fits and says what else comes along",
  async (_, size, device) => {
    await open(
      {
        found: {
          opened: 2,
          saved: 0,
          phrases: ["hello", "bye"],
          isAnythingRemoved: true,
          hasNameToo: true,
        },
        account: `${"a-very-long-name".repeat(4)}@example.com`,
      },
      size,
    );
    await button("Yes, they are mine").click();
    await expect.element(confirm).toBeVisible();
    await settle(confirm.element());
    expect(confirm.element().textContent).toContain(
      `What was removed here is removed from your account too. The app then also uses what else was left on this ${device}: the name, the country, the work, the days that somebody told about, or the last talk.`,
    );
    expectNoHorizontalOverflow(confirm.element());
    expectTargets(confirm.element());
    expectReadable(confirm.element());
  },
);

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
  await button("Yes, they are mine").click();
  await button("Put them into my account").click();
  await expect
    .element(confirm.getByRole("alert"))
    .toHaveTextContent("Not everything was added. Please try again.");
  expect(calls).toEqual([]);
  await button("Put them into my account").click();
  await expect.poll(() => calls).toEqual(["load anew"]);
});

test.each([
  ["yes", ["Yes, they are mine", "Put them into my account"]],
  ["no", ["No, they are not mine"]],
] as const)(
  "after a %s, when another tab has learned more, the app loads anew, so that the whole list is shown",
  async (answer, taps) => {
    const calls = await open({ [answer]: () => Promise.reject(new MoreLearnedError()) });
    for (const name of taps) await button(name).click();
    await expect.poll(() => calls).toEqual(["load anew"]);
  },
);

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
  const calls = await openWithout();
  await button("Yes, it was me").click();
  const adds = page.getByRole("dialog", { name: "Add this progress to your account?" });
  await expect.element(adds).toBeVisible();
  expect(adds.element().textContent).toContain(
    `What was learned or changed on this phone goes into the account ${account}.`,
  );
  await button("Put it into my account").click();
  await expect.poll(() => calls).toEqual(["yes", "load anew"]);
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
