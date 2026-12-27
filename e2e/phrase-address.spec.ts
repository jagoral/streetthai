import { createContentCatalog, type PhraseSummary } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { collectConsoleProblems } from "./console-problems.ts";
import { signInWithPass } from "./fake-pass.ts";
import { expect, test } from "./network-guard.ts";

test.use({ serviceWorkers: "block" });

const locked = createContentCatalog("internal", committedLibrary).phrases.filter(
  ({ access }) => access === "pass",
);
const [before, last] = locked.slice(-2);
if (before === undefined || last === undefined) throw new Error("the library lacks Pass phrases");

test("the address of the last phrase opens it with its row in sight, and the phrases beside it follow", async ({
  page,
}) => {
  const consoleProblems = collectConsoleProblems(page);
  await signInWithPass(page);

  await page.goto(`/phrases/${last.id}`);

  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await expect(page.getByRole("heading", { level: 2, name: titleOf(last) })).toBeVisible();
  await expect(page.locator("a[data-open]")).toBeInViewport();

  await page.keyboard.press("ArrowUp");
  await expect(page.getByRole("heading", { level: 2, name: titleOf(before) })).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`/phrases/${before.id}$`));

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole("link", { name: "Next phrase", exact: true })).toHaveAttribute(
    "href",
    `/phrases/${last.id}`,
  );
  await expect(page.getByRole("link", { name: /^Previous phrase: / })).toHaveCount(1);
  expect(consoleProblems.filter((problem) => problem !== blockedServiceWorker)).toEqual([]);
});

const blockedServiceWorker = "Service Worker registration blocked by Playwright";

/** The large title, which leaves out the full stop. */
function titleOf({ meaning }: Pick<PhraseSummary, "meaning">): string {
  return meaning.replace(/\.$/, "");
}
