import { expect, test } from "vitest";
import { page } from "vitest/browser";
import type { ProgressHere, RemovableProgress } from "../src/features/settings/left-progress.ts";
import { daysAfter, learner } from "./billing-harness.ts";
import {
  expectNoHorizontalOverflow,
  expectReadable,
  expectTargets,
  settle,
  type PageSize,
} from "./screen-checks.ts";
import { mountSettings, row, useSettingsPage } from "./settings-harness.tsx";

useSettingsPage("streetthai-also-here");

const phone: PageSize = [390, 844];
const laptop: PageSize = [1280, 800];
const section = page.getByRole("region", { name: /^Also on this/ });
const hidden: RemovableProgress = {
  id: "area-1:",
  hint: "mi…e@gmail.com",
  isAllSent: async () => true,
  remove: async () => {},
};

interface Here extends Partial<ProgressHere> {
  readonly toRemove?: readonly RemovableProgress[];
  readonly isSignedIn?: boolean;
}

async function open([width, height]: PageSize, here: Here = {}) {
  const { toRemove = [], isSignedIn = false, isAllSent, others = [], ofNobody = 0 } = here;
  await page.viewport(width, height);
  const state = { isAllSent, others, ofNobody };
  await mountSettings({
    ...(isSignedIn && { passUntil: daysAfter(20) }),
    leftProgress: { toRemove: () => toRemove, look: async () => ({ ...state }) },
  });
  await expect.element(page.getByRole("heading", { name: "Settings", level: 1 })).toBeVisible();
  return state;
}

test("whoever is signed in reads whether the account has everything, also when an exchange ends meanwhile", async () => {
  const state = await open(phone, { isSignedIn: true, isAllSent: "asked" });
  await expect.element(row(`${learner.email} Signed in with email`)).toBeVisible();
  state.isAllSent = false;
  await expect
    .poll(() => row(/Signed in/).element().textContent, { timeout: 4_000 })
    .toContain(
      "Signed in. Your newest progress is not in your account yet. The app tries again by itself.",
    );
  state.isAllSent = true;
  await expect
    .poll(() => row(/Signed in/).element().textContent, { timeout: 4_000 })
    .toContain("Signed in. Your progress is in your account.");
  await expect.element(section).not.toBeInTheDocument();
});

test.each([
  ["a phone", phone, "phone"],
  ["a narrow phone", [320, 640], "phone"],
  ["a laptop", laptop, "device"],
] as const)(
  "on %s hidden progress says whose it is and how it comes back, and leads to the sign-in",
  async (_, size, device) => {
    await open(size, { toRemove: [hidden] });
    const one = row("Progress of mi…e@gmail.com Hidden until its owner signs in.");
    await expect.element(one).toBeVisible();
    expectNoHorizontalOverflow(section.element());
    expectReadable(section.element());
    await one.click();
    const about = page.getByRole("dialog", { name: "Progress of mi…e@gmail.com" });
    await expect.element(about).toBeVisible();
    await settle(about.element());
    expect(about.element().textContent).toContain(
      `This progress is hidden on this ${device}, and the app shows it to nobody. If it is your account, sign in to it, and the progress comes back. If the account was deleted, it does not.`,
    );
    expectNoHorizontalOverflow(about.element());
    expectTargets(about.element());
    expectReadable(about.element());
    await about.getByRole("button", { name: "Sign in" }).click();
    await expect.element(about).not.toBeInTheDocument();
    await expect.element(page.getByRole("textbox", { name: "Email" })).toBeVisible();
  },
);

test("on a laptop the email field has the focus after that", async () => {
  await open(laptop, { toRemove: [hidden] });
  await row(/^Progress of/).click();
  await page.getByRole("dialog").getByRole("button", { name: "Sign in" }).click();
  await expect.element(page.getByRole("textbox", { name: "Email" })).toHaveFocus();
});

test.each([
  ["a phone", phone],
  ["a laptop", laptop],
] as const)(
  "on %s whoever is signed in hears of the progress of others, and can do nothing with it",
  async (_, size) => {
    await open(size, {
      isSignedIn: true,
      isAllSent: true,
      others: [
        { id: "area-1:", hint: "mi…e@gmail.com" },
        { id: "area-2:", hint: undefined },
      ],
    });
    await expect.element(section).toBeVisible();
    expect(section.element().textContent).toMatch(
      /^Also on this (?:phone|device)Progress of mi…e@gmail.comHidden until its owner signs in.Progress of another accountHidden until its owner signs in.$/,
    );
    await expect.element(section.getByRole("button")).not.toBeInTheDocument();
  },
);

test.each([
  ["a phone", phone, 3, "3 phrases without an account"],
  ["a narrow phone", [320, 640], 1, "1 phrase without an account"],
  ["a laptop", laptop, 3, "3 phrases without an account"],
] as const)(
  "on %s somebody without an account reads that their phrases wait for a sign-in",
  async (_, size, ofNobody, title) => {
    await open(size, { ofNobody });
    await expect.element(section).toBeVisible();
    expect(section.element().textContent).toContain(
      `${title}Hidden. If they are yours, sign in to add them.`,
    );
    await expect.element(section.getByRole("button")).not.toBeInTheDocument();
    expectNoHorizontalOverflow(section.element());
    expectReadable(section.element());
  },
);
