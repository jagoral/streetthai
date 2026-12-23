import { beforeEach, expect, test } from "vitest";
import { page } from "vitest/browser";
import { AppFrame } from "../src/components/app-shell.tsx";
import { LegalPage } from "../src/components/legal-page.tsx";
import { privacyPolicy } from "../src/legal/privacy.ts";
import { termsOfService } from "../src/legal/terms.ts";
import { mountPaths, useRidePage } from "./ball-ride-harness.tsx";
import { boxOf, expectNoHorizontalOverflow } from "./screen-checks.ts";

useRidePage();

beforeEach(async () => {
  await page.viewport(1280, 800);
});

test("on a desktop the contents stand left of the text and follow what is read", async () => {
  mountPaths({
    initialPath: "/terms",
    routes: [{ path: "/terms", component: Terms }],
  });
  const contents = page.getByRole("navigation", { name: "On this page" });
  await expect
    .element(contents.getByRole("link", { name: "1. Who we are" }))
    .toHaveAttribute("aria-current", "true");
  await expect
    .element(page.getByRole("link", { name: "Help and legal" }))
    .toHaveAttribute("href", "/settings/help");
  await expect
    .element(page.getByRole("link", { name: "Back", exact: true }))
    .not.toBeInTheDocument();
  const text = page.getByRole("heading", { level: 1 });
  expect(boxOf(contents.element()).right).toBeLessThan(boxOf(text.element()).left);

  document.getElementById("your-account")?.scrollIntoView();
  await expect
    .element(contents.getByRole("link", { name: "3. Your account" }))
    .toHaveAttribute("aria-current", "true");
  expect(contents.element().querySelectorAll("[aria-current]")).toHaveLength(1);
  expect(boxOf(contents.element()).top).toBe(0);
  window.scrollTo(0, 0);
});

test("below 1024px the page keeps Back and its contents in the text", async () => {
  await page.viewport(360, 740);
  mountPaths({
    initialPath: "/terms",
    routes: [{ path: "/terms", component: Terms }],
  });
  await expect.element(page.getByRole("link", { name: "Back", exact: true })).toBeVisible();
  await expect.element(page.getByRole("link", { name: "Help and legal" })).not.toBeInTheDocument();
  const contents = page.getByRole("navigation", { name: "On this page" });
  expect(boxOf(contents.element()).top).toBeGreaterThan(
    boxOf(page.getByRole("heading", { level: 1 }).element()).bottom,
  );
});

test.each([1024, 1280, 1920])("the processor table stays inside a %ipx window", async (width) => {
  await page.viewport(width, 800);
  mountPaths({
    initialPath: "/privacy",
    routes: [{ path: "/privacy", component: Privacy }],
  });
  const table = page.getByRole("region", { name: /^Who processes your data/ });
  await expect.element(table).toBeVisible();
  expectNoHorizontalOverflow(page.getByRole("heading", { level: 1 }).element());
  expect(boxOf(table.element()).right).toBeLessThanOrEqual(width);
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width);
});

function Terms() {
  return (
    <AppFrame>
      <LegalPage document={termsOfService} />
    </AppFrame>
  );
}

function Privacy() {
  return (
    <AppFrame>
      <LegalPage document={privacyPolicy} />
    </AppFrame>
  );
}
