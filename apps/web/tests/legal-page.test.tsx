import { beforeEach, expect, test } from "vitest";
import { page } from "vitest/browser";
import { AppFrame } from "../src/components/app-shell.tsx";
import { LegalPage } from "../src/components/legal-page.tsx";
import { privacyPolicy } from "../src/legal/privacy.ts";
import { termsOfService } from "../src/legal/terms.ts";
import { mountPaths, useRidePage } from "./ball-ride-harness.tsx";
import { boxOf, expectNoHorizontalOverflow, settle } from "./screen-checks.ts";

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
  expect(boxOf(contents.element()).top).toBeGreaterThanOrEqual(
    boxOf(page.getByRole("link", { name: "Help and legal" }).element()).bottom,
  );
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

test.each([360, 1280])("a damaged hash is ignored at %ipx", async (width) => {
  await page.viewport(width, 740);
  const address = window.location.href;
  window.history.replaceState(null, "", "#50%");
  try {
    mountPaths({ initialPath: "/terms", routes: [{ path: "/terms", component: Terms }] });
    await expect
      .element(page.getByRole("heading", { level: 1, name: termsOfService.title }))
      .toBeVisible();
  } finally {
    window.history.replaceState(null, "", address);
  }
});

test.each([
  ["/terms", () => <Terms />],
  ["/privacy", () => <Privacy />],
] as const)(
  "in a low window the contents of %s stay clear of the way back",
  async (path, component) => {
    await page.viewport(1024, 528);
    mountPaths({ initialPath: path, routes: [{ path, component }] });
    const contents = page.getByRole("navigation", { name: "On this page" });
    await expect.element(contents).toBeVisible();
    const list = contents.element();
    expect(list.scrollHeight).toBeGreaterThan(list.clientHeight);
    const back = page.getByRole("link", { name: "Help and legal" });
    expect(boxOf(list).top).toBeGreaterThanOrEqual(boxOf(back.element()).bottom);
    list.scrollTop = list.scrollHeight;
    const last = contents.getByRole("link").last();
    expect(boxOf(last.element()).bottom).toBeLessThanOrEqual(528);
  },
);

test("Skip to content stands over the way back when it has the focus", async () => {
  mountPaths({ initialPath: "/terms", routes: [{ path: "/terms", component: Terms }] });
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect.element(skip).toBeInTheDocument();
  const link = skip.element();
  if (link instanceof HTMLElement) link.focus();
  await expect.element(skip).toHaveFocus();
  await settle(link);
  const { left, top, width, height } = boxOf(link);
  for (const part of [0.1, 0.5, 0.9]) {
    expect(document.elementFromPoint(left + width * part, top + height * part)).toBe(link);
  }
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
