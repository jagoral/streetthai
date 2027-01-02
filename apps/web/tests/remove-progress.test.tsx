import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import {
  expectNoHorizontalOverflow,
  expectReadable,
  expectTargets,
  settle,
  type PageSize,
} from "./screen-checks.ts";
import { PaymentOpenError } from "../src/lib/payment-hold.ts";
import { mountSettings, useSettingsPage } from "./settings-harness.tsx";

useSettingsPage("streetthai-remove-progress");

const phone: PageSize = [390, 844];

const removeIt = page.getByRole("button", { name: /^Remove it from this/ });

const look = async () => ({ isAllSent: undefined, others: [], ofNobody: 0 });

interface Left {
  readonly hints?: readonly (string | undefined)[];
  readonly isAllSent?: () => Promise<boolean>;
  readonly remove?: () => Promise<void>;
}

async function openSettings([width, height]: PageSize, left: Left = {}) {
  await page.viewport(width, height);
  const removals: string[] = [];
  const { hints = [undefined], isAllSent = async () => true } = left;
  const toRemove = () =>
    hints.map((hint, index) => ({
      id: String(index),
      hint,
      isAllSent,
      remove: left.remove ?? (async () => void removals.push(hint ?? "removed")),
    }));
  await mountSettings({ leftProgress: { toRemove, look } });
  await expect.element(page.getByRole("heading", { name: "Settings", level: 1 })).toBeVisible();
  return { removals, row: page.getByRole("button", { name: /^Progress of/ }) };
}

async function ask(size: PageSize, left?: Left) {
  const { removals, row } = await openSettings(size, left);
  await row.click();
  await removeIt.click();
  const question = page.getByRole("dialog", { name: /^Remove progress from this .*\?$/ });
  await expect.element(question).toBeVisible();
  await settle(question.element());
  return { removals, row, question };
}

test.each([
  ["a phone", phone, "phone"],
  ["a narrow phone", [320, 640], "phone"],
  ["a laptop", [1280, 800], "device"],
] as const)(
  "on %s the question fits and says what goes and what is lost",
  async (_, size, device) => {
    const { question } = await ask(size, { isAllSent: async () => false });
    const words = question.element().textContent;
    expect(words).toContain(
      `The phrases and the progress of the account that was signed out here are removed from this ${device}. What is in the account comes back when you sign in again. If you deleted the account, nothing comes back.What is only on this ${device} is removed too, and does not come back: the name, the country, the work, the days that were told, the last talks and the food choices.`,
    );
    expect(words).toContain(
      `Some progress is only on this ${device}. If you remove it, it is lost for good. To keep it, sign in to the same account first.`,
    );
    expectNoHorizontalOverflow(question.element());
    expectTargets(question.element());
    expectReadable(question.element());
  },
);

test("it speaks of a loss only when there is one, or when the phone cannot check", async () => {
  const { question } = await ask(phone);
  expect(question.element().textContent).toContain(
    "All of it is also in the account and comes back when you sign in again. If you deleted the account, nothing comes back.",
  );
  expect(question.element().textContent).not.toContain("lost");
});

test("when the phone cannot check it, it says so", async () => {
  const { question } = await ask(phone, { isAllSent: () => Promise.reject(new Error("no locks")) });
  expect(question.element().textContent).toContain(
    "This phone cannot check whether everything is also in the account. What is only on this phone is lost for good. To keep it, sign in to the same account first.",
  );
});

test("only the answer removes: not Keep, not Close and not Escape", async () => {
  const { question, removals, row } = await ask(phone);
  await question.getByRole("button", { name: "Keep the progress" }).click();
  await expect.element(question).not.toBeInTheDocument();
  await row.click();
  await removeIt.click();
  await question.getByRole("button", { name: "Close" }).click();
  await expect.element(question).not.toBeInTheDocument();
  await row.click();
  await removeIt.click();
  await expect.element(question).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await expect.element(question).not.toBeInTheDocument();
  expect(removals).toEqual([]);

  await row.click();
  await removeIt.click();
  await question.getByRole("button", { name: "Remove the progress" }).click();
  await expect.poll(() => removals).toEqual(["removed"]);
});

test("a removal that failed says so and can be tried again", async () => {
  let tries = 0;
  const { question } = await ask(phone, {
    remove: () => {
      tries += 1;
      return Promise.reject(new Error("no locks"));
    },
  });
  await question.getByRole("button", { name: "Remove the progress" }).click();
  await expect
    .element(question.getByRole("alert"))
    .toHaveTextContent("The progress was not removed. Please try again.");
  await question.getByRole("button", { name: "Remove the progress" }).click();
  await expect.poll(() => tries).toBe(2);
});

test.each([
  ["a phone", phone],
  ["a laptop", [1280, 800]],
] as const)("somebody without an account sees no such row on %s", async (_, size) => {
  const { row } = await openSettings(size, { hints: [] });
  await expect.element(page.getByText("Sign in").first()).toBeVisible();
  await expect.element(row).not.toBeInTheDocument();
});

test.each([
  ["a phone", phone, "phone"],
  ["a laptop", [1280, 800], "device"],
] as const)("two accounts have a row each on %s, and one goes alone", async (_, size, device) => {
  const { removals, row } = await openSettings(size, { hints: ["a…@gmail.com", "b…@s….com"] });
  await expect.poll(() => row.elements().length).toBe(2);
  await row.filter({ hasText: "Progress of b…@s….com" }).click();
  await removeIt.click();
  const question = page.getByRole("dialog", { name: /^Remove progress from this .*\?$/ });
  await expect.element(question).toBeVisible();
  expect(question.element().textContent).toContain(
    `The phrases and the progress of the account b…@s….com are removed from this ${device}.`,
  );
  await question.getByRole("button", { name: "Remove the progress" }).click();
  await expect.poll(() => removals).toEqual(["b…@s….com"]);
});

test("a removal while a payment is open in another tab says what to do first", async () => {
  const { question } = await ask(phone, { remove: () => Promise.reject(new PaymentOpenError()) });
  await question.getByRole("button", { name: "Remove the progress" }).click();
  await expect
    .element(question.getByRole("alert"))
    .toHaveTextContent(
      "A payment is open in another tab. Finish it or close it first, and then remove the progress here.",
    );
});
