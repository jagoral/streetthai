import { createRoot } from "react-dom/client";
import { afterEach, expect, test } from "vitest";
import { page } from "vitest/browser";
import { ClaimQuestion } from "../src/features/account/claim-question.tsx";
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
    found: { opened: 12, saved: 3 },
    comesAgain: true,
    yes: say("yes"),
    no: say("no"),
    later: say("later"),
    ...changed,
  };
  render(async () => found, calls);
  await expect.element(question).toBeVisible();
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
  root.render(<ClaimQuestion look={look} loadAnew={() => void calls.push("load anew")} />);
}

test("a yes says that it is done, and only then the app loads anew", async () => {
  const calls = await open();
  await button("Yes, add them to my account").click();
  await expect.element(done.getByText("They now belong to your account.")).toBeVisible();
  expect(calls).toEqual(["yes"]);
  await button("Go on").click();
  expect(calls).toEqual(["yes", "load anew"]);
});

test.each([
  ["No, they are not mine", "no"],
  ["Close", "later"],
])("%s closes it and adds nothing", async (name, answer) => {
  const calls = await open();
  await button(name).click();
  await expect.element(question).not.toBeInTheDocument();
  expect(calls).toEqual([answer]);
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
    .toHaveTextContent("Nothing was added. Please try again.");
  await button("Yes, add them to my account").click();
  await expect.element(done).toBeVisible();
  expect(calls).toEqual([]);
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
