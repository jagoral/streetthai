import { collectConsoleProblems } from "./console-problems.ts";
import { expect, test } from "./network-guard.ts";

test("the index route hydrates in the stored theme without a hydration warning", async ({
  page,
}) => {
  const consoleProblems = collectConsoleProblems(page);
  await page.emulateMedia({ colorScheme: "light" });
  await page.addInitScript(() => localStorage.setItem("theme", "dark"));

  await page.goto("/");

  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await expect(page.locator("html")).toHaveClass("dark");
  await expect(page.getByRole("heading", { level: 1, name: "StreetThai" })).toBeVisible();
  expect(consoleProblems).toEqual([]);
});
