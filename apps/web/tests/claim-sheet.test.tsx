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
  found: UnclaimedProgress,
  isInSettings = false,
  isAmongOwn = false,
) {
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
      isInSettings={isInSettings}
      isAmongOwn={isAmongOwn}
      meaningOf={(id) => meanings[id]}
      onAnswer={(isTheirs) => answers.push(isTheirs ? "yes" : "no")}
      onLater={() => answers.push("later")}
    />,
  );
  const sheet = page.getByRole("dialog", { name: /yours\?$/ });
  await expect.element(sheet).toBeVisible();
  await settle(sheet.element());
  return { sheet, answers };
}

test.each([
  ["a phone", phone, "phone"],
  ["a narrow phone", [320, 640], "phone"],
  ["a laptop", [1280, 800], "device"],
] as const)("on %s it fits and names what is there", async (_, size, device) => {
  const { sheet } = await ask(size, { opened: 12, saved: 3 });

  await expect
    .element(
      sheet.getByText(
        `12 phrases were opened and 3 were saved on this ${device} without an account. ${ofMany.replace("phone", device)} You can also answer later in Settings.`,
      ),
    )
    .toBeVisible();
  expectNoHorizontalOverflow(sheet.element());
  expectTargets(sheet.element());
  expectReadable(sheet.element());
});

const ofOne = "Only a yes adds it to yours. If it is not yours, it stays on this phone, unseen.";
const ofMany =
  "Only a yes adds them to yours. If they are not yours, they stay on this phone, unseen.";

test.each([
  [
    { opened: 1, saved: 0 },
    "Is this phrase yours?",
    `1 phrase was opened on this phone without an account. ${ofOne}`,
  ],
  [
    { opened: 1, saved: 1 },
    "Is this phrase yours?",
    `1 phrase was opened and saved on this phone without an account. ${ofOne}`,
  ],
  [
    { opened: 0, saved: 1 },
    "Is this phrase yours?",
    `1 phrase was saved on this phone without an account. ${ofOne}`,
  ],
  [
    { opened: 0, saved: 2 },
    "Are these phrases yours?",
    `2 phrases were saved on this phone without an account. ${ofMany}`,
  ],
  [
    { opened: 5, saved: 1 },
    "Are these phrases yours?",
    `5 phrases were opened and 1 was saved on this phone without an account. ${ofMany}`,
  ],
])("of %o it says only what is there", async (found, title, words) => {
  const { sheet } = await ask(phone, found);

  expect(sheet.getByRole("heading").element().textContent).toBe(title);
  expect(sheet.element().textContent).toContain(words);
});

test("opened from Settings it does not send anybody there", async () => {
  const { sheet } = await ask(phone, { opened: 12, saved: 3 }, true);

  expect(sheet.element().textContent).not.toContain("Settings");
});

test("each button gives its answer, and Close and Escape give none", async () => {
  const { sheet, answers } = await ask(phone, { opened: 12, saved: 3 });

  await sheet.getByRole("button", { name: "Yes, add them to my account" }).click();
  await sheet.getByRole("button", { name: "No, they are not mine" }).click();
  await sheet.getByRole("button", { name: "Close" }).click();
  await userEvent.keyboard("{Escape}");

  expect(answers).toEqual(["yes", "no", "later", "later"]);
});

test.each([
  [
    ["hello"],
    "This phrase was opened or saved on this phone, and the app does not know by whom: “Hello”. If it is not yours, it stays on this phone, unseen. You can still add it later in Settings.",
  ],
  [
    ["hello", "sorry"],
    "These phrases were opened or saved on this phone, and the app does not know by whom: “Hello” and “Sorry”. If they are not yours, they stay on this phone, unseen. You can still add them later in Settings.",
  ],
  [
    ["hello", "sorry", "toilet", "bye", "one", "two"],
    "by whom: “Hello”, “Sorry”, “Where is the toilet?” and 3 more. If they",
  ],
  [
    [],
    "Something was learned on this phone, and the app does not know by whom. If it is not yours",
  ],
])("among one's own progress it names the first phrases: %o", async (phrases, words) => {
  const found = { opened: phrases.length, saved: 0, phrases };
  const { sheet } = await ask(phone, found, false, true);
  expect(sheet.element().textContent).toContain(words);
});

test.each([
  ["a phone", phone],
  ["a laptop", [1280, 660]],
] as const)("on %s that question stays until it is answered", async (_, size) => {
  const found = { opened: 6, saved: 2, phrases: ["hello", "sorry", "toilet", "1", "2", "3"] };
  const { sheet, answers } = await ask(size, found, false, true);
  await expect.element(sheet.getByRole("button", { name: "Close" })).not.toBeInTheDocument();
  await userEvent.keyboard("{Escape}");
  await expect.element(sheet).toBeVisible();
  expect(answers).toEqual([]);
  expectNoHorizontalOverflow(sheet.element());
  expectTargets(sheet.element());
  expectReadable(sheet.element());
});

test("in Settings, where somebody opened it, it can be closed", async () => {
  const { sheet, answers } = await ask(
    phone,
    { opened: 1, saved: 0, phrases: ["hello"] },
    true,
    true,
  );
  await sheet.getByRole("button", { name: "Close" }).click();
  expect(answers).toEqual(["later"]);
});
