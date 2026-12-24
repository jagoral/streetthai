import { collectConsoleProblems } from "./console-problems.ts";
import { expect, test } from "./network-guard.ts";

test("the index route hydrates in the stored theme, signed in, without a hydration warning", async ({
  page,
}) => {
  const consoleProblems = collectConsoleProblems(page);
  await page.emulateMedia({ colorScheme: "light" });
  await page.addInitScript(() => {
    localStorage.setItem("theme", "dark");
    localStorage.setItem(
      "streetthai.places.v1",
      JSON.stringify({ opened: { "first-days": "how-much" }, freeTopicId: "first-days" }),
    );
    localStorage.setItem(
      "streetthai.session.v1",
      JSON.stringify({ learnerId: "learner-1", email: "learner@example.com", token: "token-1" }),
    );
  });

  await page.goto("/");

  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await expect(page.locator("html")).toHaveClass("dark");
  await expect(page.getByRole("heading", { level: 1, name: "StreetThai" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Account" })).toBeVisible();
  expect(consoleProblems).toEqual([]);
});
