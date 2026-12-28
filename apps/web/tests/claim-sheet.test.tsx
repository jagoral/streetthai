import { createRoot } from "react-dom/client";
import { afterEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { ClaimSheet, type UnclaimedProgress } from "../src/features/account/claim-sheet.tsx";
import {
  expectNoHorizontalOverflow,
  expectReadable,
  expectTargets,
  settle,
  type PageSize,
} from "./screen-checks.ts";
import { useSettingsPage } from "./settings-harness.tsx";

useSettingsPage("streetthai-claim-sheet");

const phone: PageSize = [390, 844];
const unmounts: (() => void)[] = [];

afterEach(() => {
  for (const unmount of unmounts.splice(0)) unmount();
});

const meanings: Readonly<Record<string, string>> = {
  hello: "Hello",
  sorry: "Sorry.",
  toilet: "Where is the toilet?",
};

async function ask(
  [width, height]: PageSize,
  phrases: readonly string[],
  isInSettings = false,
  more: Partial<UnclaimedProgress> = {},
) {
  const found: UnclaimedProgress = { opened: phrases.length, saved: 0, phrases, ...more };
  await page.viewport(width, height);
  const answers: string[] = [];
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  unmounts.push(() => {
    root.unmount();
    host.remove();
  });
  root.render(
    <ClaimSheet
      open
      found={found}
      meaningOf={(id) => meanings[id]}
      onAnswer={(isTheirs) => answers.push(isTheirs ? "yes" : "no")}
      onClose={isInSettings ? () => void answers.push("closed") : undefined}
    />,
  );
  const sheet = page.getByRole("dialog", { name: /yours\?$|^Was this you/ });
  await expect.element(sheet).toBeVisible();
  await settle(sheet.element());
  return { sheet, answers };
}

const phoneText = "on this phone, and the app does not know by whom";
const many = ["hello", "sorry", "toilet", "1", "2", "3"];

test.each([
  [
    ["hello"],
    "Is this phrase yours?",
    `This phrase was opened or saved ${phoneText}: “Hello”. If it is not yours, it stays on this phone, and the app asks the next person who signs in. A yes cannot be undone. If you say no, you can still add it later in Settings.`,
  ],
  [
    ["hello", "sorry"],
    "Are these phrases yours?",
    `These phrases were opened or saved ${phoneText}: “Hello” and “Sorry”. If they are not yours, they stay on this phone, and the app asks the next person who signs in. A yes cannot be undone. If you say no, you can still add them later in Settings.`,
  ],
  [
    many,
    "Are these phrases yours?",
    "by whom: “Hello”, “Sorry”, “Where is the toilet?” and 3 more. If they",
  ],
  [
    [],
    "Is this progress yours?",
    `Something was learned or changed ${phoneText}. If it was not you, your account stays as it was. A yes cannot be undone.`,
  ],
])("it names the first phrases: %o", async (phrases, title, words) => {
  const { sheet } = await ask(phone, phrases);
  expect(sheet.getByRole("heading").element().textContent).toBe(title);
  expect(sheet.element().textContent).toContain(words);
});

test.each([
  ["a phone", phone, "phone"],
  ["a narrow phone", [320, 640], "phone"],
  ["a laptop", [1280, 660], "device"],
] as const)("on %s it fits, and stays until it is answered", async (_, size, device) => {
  const { sheet, answers } = await ask(size, many);
  expect(sheet.element().textContent).toContain(`opened or saved on this ${device}, and`);
  await expect.element(sheet.getByRole("button", { name: "Close" })).not.toBeInTheDocument();
  await userEvent.keyboard("{Escape}");
  await expect.element(sheet).toBeVisible();
  expectNoHorizontalOverflow(sheet.element());
  expectTargets(sheet.element());
  expectReadable(sheet.element());
  await sheet.getByRole("button", { name: "Yes, add them to my account" }).click();
  await sheet.getByRole("button", { name: "No, they are not mine" }).click();
  expect(answers).toEqual(["yes", "no"]);
});

test.each([["hello"], []].map((phrases) => [phrases] as const))(
  "before a yes it says that a removal goes into the account too: %o",
  async (phrases) => {
    const { sheet } = await ask(phone, phrases, false, { isAnythingRemoved: true });
    expect(sheet.element().textContent).toContain(
      "If you say yes, what was removed here is removed from your account too. A yes cannot be undone.",
    );
  },
);

test("only a name is asked about in words of its own", async () => {
  const { sheet } = await ask(phone, [], false, { isOnlyAboutThem: true });
  expect(sheet.element().textContent).toContain(
    "Somebody has entered a name, a country or their work on this phone for the first conversation. If it was you, the app goes on using it here. If it was not you, you start without it. It is not sent to your account.",
  );
});

test("opened from Settings it can be closed, and sends nobody there", async () => {
  const { sheet, answers } = await ask(phone, many, true);
  expect(sheet.element().textContent).not.toContain("Settings");
  await sheet.getByRole("button", { name: "Close" }).click();
  await userEvent.keyboard("{Escape}");
  expect(answers).toEqual(["closed", "closed"]);
});
