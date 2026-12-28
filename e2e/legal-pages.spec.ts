import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./network-guard.ts";

test.use({ viewport: { width: 320, height: 640 } });

test("the legal pages are public prerendered pages that read without JS, with Back to the marked app URL", async ({
  page,
}) => {
  for (const [path, title] of legalPages) {
    const response = await page.request.get(path);
    expect(response.status(), `${path} responds`).toBe(200);
    const html = await response.text();
    expect(html).toContain(`<h1`);
    expect(html).toContain(title);
    expect(html).toContain("support@streetthai.app");
    expect(html).toContain("Paddle.com Market Ltd");
  }
  await page.addInitScript(() => sessionStorage.setItem("streetthai:legal-return", "/settings"));

  await page.goto("/privacy?from=app");

  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await expect(page.getByRole("navigation", { name: /tab/i })).toHaveCount(0);
  const back = page.getByRole("link", { name: "Back", exact: true });
  await expect(back).toHaveAttribute("href", "/settings");
  const openContents = page.getByRole("button", { name: "On this page" });
  const contact = page.getByRole("complementary", { name: "Questions about this policy?" });
  const footer = page.getByRole("contentinfo");
  await expectInDocumentOrder(page, [
    page.getByRole("link", { name: "Skip to content" }),
    back,
    openContents,
    page.getByRole("heading", { level: 1, name: "Privacy Policy" }),
    page.getByText(/^Last updated .+ · Effective .+$/),
    page.getByRole("heading", { level: 2, name: "1. Who we are" }),
    contact,
    footer,
  ]);
  const sections = await page.getByRole("main").getByRole("heading", { level: 2 }).count();
  await openContents.click();
  const contents = page.getByRole("dialog", { name: "On this page" });
  await expect(contents.getByRole("link")).toHaveCount(sections);
  await contents.getByRole("link", { name: "9. Complaints" }).click();
  await expect(contents).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 2, name: "9. Complaints" })).toBeInViewport();
  await expect(contact.getByRole("link", { name: "support@streetthai.app" })).toHaveAttribute(
    "href",
    "mailto:support@streetthai.app",
  );
  await expect(footer).toContainText("Paddle.com Market Ltd");

  const companies = page.getByRole("list", { name: "Who processes your data" });
  await expect(companies.getByRole("listitem")).not.toHaveCount(0);
  expect(await scrollWidths(page.locator("html"))).toMatchObject({ scrolls: false });

  await footer.getByRole("link", { name: "Terms" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Terms of Service" })).toBeVisible();
  await expect(page.getByRole("contentinfo").getByRole("link", { name: "Privacy" })).toBeVisible();
  expect(await scrollWidths(page.locator("html"))).toMatchObject({ scrolls: false });

  await page.getByRole("contentinfo").getByRole("link", { name: "Refund" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Refund Policy" })).toBeVisible();
  await expect(
    page.getByText(
      "For any other payment we do not promise a refund, but your local consumer rights still apply, and you can write to support@streetthai.app.",
    ),
  ).toBeVisible();
  await expect(page.getByText(/7-day|no questions asked/i)).toHaveCount(0);
  expect(await scrollWidths(page.locator("html"))).toMatchObject({ scrolls: false });
});

const legalPages = [
  ["/privacy", "Privacy Policy"],
  ["/terms", "Terms of Service"],
  ["/refund", "Refund Policy"],
] as const;

async function expectInDocumentOrder(page: Page, locators: Locator[]) {
  const handles = await Promise.all(locators.map((locator) => locator.elementHandle()));
  const ordered = await page.evaluate((elements) => {
    const present = elements.filter((element) => element !== null);
    if (present.length !== elements.length) return false;
    return present.every((element, index) => {
      const previous = present[index - 1];
      if (previous === undefined) return true;
      return (previous.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
    });
  }, handles);
  expect(ordered, "skip link, Back, contents, H1, meta, sections, contact, footer").toBe(true);
}

function scrollWidths(locator: Locator) {
  return locator.evaluate((element) => ({
    scrolls: element.scrollWidth > element.clientWidth,
  }));
}
