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

const phoneText = "on this phone. The app does not know by whom";
const many = ["hello", "sorry", "toilet", "1", "2", "3"];

test.each([
  [
    ["hello"],
    "Is this phrase yours?",
    `“Hello” was opened ${phoneText}. If you say yes, you can check it once more before anything is added.If you say no, it stays hidden on this phone, and the app asks the next person who signs in. You can still add it later in Settings.`,
  ],
  [
    ["hello", "sorry"],
    "Are these phrases yours?",
    `“Hello” and “Sorry” were opened ${phoneText}. If you say yes, you can check it once more before anything is added.If you say no, they stay hidden on this phone, and the app asks the next person who signs in. You can still add them later in Settings.`,
  ],
  [
    many,
    "Are these phrases yours?",
    "“Hello”, “Sorry”, “Where is the toilet?” and 3 more were opened on this phone. The app does not know by whom. If you say yes, you can check it once more before anything is added.",
  ],
  [
    [],
    "Is this progress yours?",
    `Something was learned or changed on this phone, and the app does not know by whom. If you say yes, you can check it once more before anything is added.If you say no, your account stays as it was.`,
  ],
])("it names the first phrases: %o", async (phrases, title, words) => {
  const { sheet } = await ask(phone, phrases);
  expect(sheet.getByRole("heading").element().textContent).toBe(title);
  expect(sheet.element().textContent).toContain(words);
});

test.each([
  [["hello"], 1, "“Hello” was saved on this phone. The app does not know by whom."],
  [
    ["toilet", "hello", "sorry"],
    1,
    "“Where is the toilet?” was saved on this phone, and 2 others were only opened: “Hello” and “Sorry”. The app does not know by whom.",
  ],
  [
    ["toilet", "hello"],
    1,
    "“Where is the toilet?” was saved on this phone, and 1 other phrase was only opened: “Hello”. The app",
  ],
  [["1", "2"], 2, "2 phrases were saved on this phone. The app does not know by whom."],
])("of %o it says that the first %i were saved", async (phrases, saved, words) => {
  const { sheet } = await ask(phone, phrases, false, { saved });
  expect(sheet.element().textContent).toContain(words);
});

test.each([
  ["a phone", phone, "phone"],
  ["a narrow phone", [320, 640], "phone"],
  ["a laptop", [1280, 660], "device"],
] as const)("on %s it fits, and stays until it is answered", async (_, size, device) => {
  const { sheet, answers } = await ask(size, many);
  expect(sheet.element().textContent).toContain(`opened on this ${device}. The app`);
  await expect.element(sheet.getByRole("button", { name: "Close" })).not.toBeInTheDocument();
  await userEvent.keyboard("{Escape}");
  await expect.element(sheet).toBeVisible();
  expectNoHorizontalOverflow(sheet.element());
  expectTargets(sheet.element());
  expectReadable(sheet.element());
  await sheet.getByRole("button", { name: "Yes, they are mine" }).click();
  await sheet.getByRole("button", { name: "No, they are not mine" }).click();
  expect(answers).toEqual(["yes", "no"]);
});

test("only a name is asked about in words of its own", async () => {
  const { sheet } = await ask(phone, [], false, { isOnlyAboutThem: true });
  expect(sheet.element().textContent).toContain(
    "Somebody has entered a name, a country or their work on this phone, has told something about their day, or has begun a talk. If it was you, the app goes on using it here. It is not sent to your account.If you say no, the app hides it for good and shows it to nobody. You can enter your own.",
  );
});

test("opened from Settings it can be closed, and sends nobody there", async () => {
  const { sheet, answers } = await ask(phone, many, true);
  expect(sheet.element().textContent).not.toContain("Settings");
  expect(sheet.element().textContent).toContain("You can still add them here later.");
  await sheet.getByRole("button", { name: "Close" }).click();
  await userEvent.keyboard("{Escape}");
  expect(answers).toEqual(["closed", "closed"]);
});
