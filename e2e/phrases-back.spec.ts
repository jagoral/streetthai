import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { signInWithPass } from "./fake-pass.ts";
import { expect, test } from "./network-guard.ts";

test.use({ serviceWorkers: "block", viewport: { width: 390, height: 844 } });

const { phrases } = createContentCatalog("internal", committedLibrary);
const phrase = phrases.slice(25).find(({ access }) => access === "pass");
if (phrase === undefined) throw new Error("the library lacks a Pass phrase far down");

test("a Learner with the Pass who reloads a card and goes back finds their place in the list", async ({
  page,
}) => {
  await signInWithPass(page);
  await page.goto("/phrases");
  const rows = page.locator('[data-slot="phrase-row"]');
  await expect.poll(() => rows.count()).toBeGreaterThan(30);

  const link = page.getByRole("link", { name: `Open: ${phrase.meaning}` });
  await expect.poll(() => page.evaluate(() => document.fonts.status)).toBe("loaded");
  await link.evaluate(scrollThere);
  const place = await link.evaluate((element: HTMLElement) => {
    const { top } = element.getBoundingClientRect();
    element.click();
    return Math.round(top);
  });
  await expect(page.getByRole("heading", { level: 1, name: phrase.meaning })).toBeVisible();

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await expect(page.getByRole("heading", { level: 1, name: phrase.meaning })).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.fonts.status)).toBe("loaded");
  await page.goBack();
  await expect
    .poll(() => link.evaluate((element) => Math.round(element.getBoundingClientRect().top)))
    .toBe(place);
});

/** Scrolls to an element and waits for the scroll event, without which the router stores no place. */
function scrollThere(element: Element): Promise<void> {
  return new Promise((resolve) => {
    document.addEventListener("scroll", () => requestAnimationFrame(() => resolve()), {
      once: true,
    });
    element.scrollIntoView({ block: "center" });
  });
}
