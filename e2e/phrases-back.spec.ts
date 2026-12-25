import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { signInWithPass } from "./fake-pass.ts";
import { expect, test } from "./network-guard.ts";

test.use({ serviceWorkers: "block", viewport: { width: 390, height: 640 } });

const topic = createContentCatalog("internal", committedLibrary).topics.findLast(
  ({ access }) => access === "pass",
);
const phrase = topic?.scenes.at(-1)?.phrases.at(-1);
if (topic === undefined || phrase === undefined) throw new Error("the library lacks a paid Topic");

test("a Learner with the Pass finds a phrase in two taps, and after a reload of its card goes back to their place", async ({
  page,
}) => {
  await signInWithPass(page);
  await page.goto("/phrases");
  await page.getByRole("link", { name: new RegExp(`^${topic.title}, \\d+ phrases$`) }).click();
  await expect(page.getByRole("heading", { level: 1, name: topic.title })).toBeFocused();
  await expect(page).toHaveTitle(`${topic.title} · StreetThai`);

  const link = page.getByRole("link", { name: `Open: ${phrase.meaning}` });
  await expect(page.getByRole("button", { name: `Play: ${phrase.meaning}` })).toBeAttached();
  await expect.poll(() => page.evaluate(() => document.fonts.status)).toBe("loaded");
  await link.evaluate(scrollThere);
  const place = await link.evaluate((element: HTMLElement) => {
    const { top } = element.getBoundingClientRect();
    element.click();
    return Math.round(top);
  });
  const card = page.getByRole("heading", { level: 1, name: phrase.meaning.replace(/\.$/, "") });
  await expect(card).toBeVisible();

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await expect(card).toBeVisible();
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
