import { politeWords } from "@streetthai/content";
import { describe, expect, test } from "vitest";
import { page } from "vitest/browser";
import { createDbConnection } from "../src/db/use-street-thai-db.ts";
import { daysAfter, learner, signInCode, type FakeBillingServer } from "./billing-harness.ts";
import { clickLikeSafari } from "./like-safari.ts";
import {
  choice,
  mountRoutesFor,
  mountSettings,
  row,
  sample,
  useSettingsPage,
} from "./settings-harness.tsx";

const TEST_DB_NAME = "streetthai-settings-test";

useSettingsPage(TEST_DB_NAME);

describe("the list", () => {
  test("signed out and Free, it shows only what exists, one row each", async () => {
    await mountSettings();

    await expect
      .element(row("Sign in An account keeps your Thailand Pass and your progress"))
      .toBeVisible();
    await expect.element(row("Free See the Thailand Pass")).toHaveAttribute("href", "/plans");
    await expect.element(row("Polite word Not set")).toBeVisible();
    await expect.element(row("Help and legal")).toHaveAttribute("href", "/settings/help");
    const main = page.getByRole("main").element();
    const theme = page.getByRole("group", { name: "Theme" });
    await expect.element(theme).toBeVisible();
    expect(theme.element().querySelectorAll("button")).toHaveLength(3);
    expect(main.querySelectorAll("a, button")).toHaveLength(1 + 4 + 3);
    expect(main.textContent).not.toMatch(/\bPro\b|\bplans?\b|monthly|annual|offline/i);
  });

  test("closing the sign-in sheet gives the focus back to its row, also where a tap focuses nothing, as in Safari", async () => {
    await mountSettings();
    const signIn = row("Sign in An account keeps your Thailand Pass and your progress");
    await expect.element(signIn).toBeVisible();
    row("Polite word Not set").element().focus();
    await clickLikeSafari(signIn);
    await page.getByRole("button", { name: "Close sign in" }).click();
    await expect.element(signIn).toHaveFocus();
  });

  test("signing in on the row replaces it with the account", async () => {
    await mountSettings();
    await row("Sign in An account keeps your Thailand Pass and your progress").click();
    await expect
      .element(
        page.getByText(
          "An account keeps your Thailand Pass, your saved phrases and your progress. You find them on every phone and computer where you sign in. What somebody has learned on this phone without an account is added only if you say that it is yours.",
        ),
      )
      .toBeVisible();
    await page.getByLabelText("Email").fill(learner.email);
    await page.getByRole("button", { name: "Send 6-digit code" }).click();
    await page.getByLabelText("6-digit code").fill(signInCode);
    await expect
      .element(row(`${learner.email} Signed in with email`))
      .toHaveAttribute("href", "/settings/account");
  });

  test.each([
    {
      what: "free days",
      serve: (server) => server.freeDaysUntil(daysAfter(5)),
      name: "Free trial 5 days left, then $9.99 a month",
    },
    {
      what: "cancelled free days",
      serve: (server) => server.freeDaysUntil(daysAfter(5), true),
      name: "Thailand Pass Open until 31 January",
    },
    {
      what: "a paid month",
      serve: (server) => server.passUntil(daysAfter(5)),
      name: "Thailand Pass Next payment on 31 January",
    },
    {
      what: "a cancelled month",
      serve: (server) => server.passUntil(daysAfter(5), true),
      name: "Thailand Pass Open until 31 January",
    },
    {
      what: "a refused payment",
      serve: (server) => server.refusedAt(daysAfter(-1)),
      name: "Thailand Pass The payment did not go through",
    },
  ] satisfies RowCase[])(
    "$what have their own row, which opens the Pass",
    async ({ serve, name }) => {
      await mountSettings({ serve });
      await expect.element(row(name)).toHaveAttribute("href", "/settings/pass");
    },
  );

  test("an ended Pass shows when it ended and opens the Paywall", async () => {
    await mountSettings({ passEndedAt: daysAfter(-1) });
    await expect
      .element(row("Thailand Pass Ended on 25 January"))
      .toHaveAttribute("href", "/plans");
  });

  test("with the database already open the rows are there at once, without an empty page first", async () => {
    await mountSettings();
    await expect
      .poll(() => document.querySelector("h1")?.textContent, { interval: 1 })
      .toBe("Settings");
    expect(row("Help and legal").elements()).toHaveLength(1);
  });

  test("a database that fails to open reaches the nearest error boundary", async () => {
    const connection = createDbConnection({
      loadStorage: () => Promise.reject(new Error("storage unavailable")),
      name: TEST_DB_NAME,
    });
    mountRoutesFor(connection, null, "/settings");
    await expect
      .element(page.getByRole("alert"))
      .toHaveTextContent(
        "The code of the database could not be loaded: Error: storage unavailable",
      );
  });
});

describe("the polite word", () => {
  test("a tap on a line picks it, saves it and plays it once in that voice", async () => {
    const { audio, db } = await mountSettings();
    await row("Polite word Not set").click();
    await expect.element(choice("male")).not.toBeChecked();
    await expect.element(choice("female")).not.toBeChecked();
    expect(document.querySelectorAll('[role="dialog"] [data-slot="ring"]')).toHaveLength(1);

    await choice("female").click();
    await expect.element(choice("female")).toBeChecked();
    expect(audio.started).toEqual([sample.lines.female.clip?.url]);
    await expect.poll(() => db.politeParticle()).toBe("ka");

    await page.getByRole("button", { name: "Close" }).click();
    await expect.element(row(`Polite word ${politeWords.female.thai}`)).toHaveFocus();
  });

  test("a word saved elsewhere shows in the row at once", async () => {
    const { db } = await mountSettings();
    await expect.element(row("Polite word Not set")).toBeVisible();
    await db.savePoliteParticle("krap");
    await expect
      .poll(() => document.querySelector('main [data-slot="tone-syllable-text"]')?.textContent)
      .toBe("kráp");
  });
});

interface RowCase {
  readonly what: string;
  readonly serve: (server: FakeBillingServer) => void;
  readonly name: string;
}
