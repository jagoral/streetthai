import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { AppFrame } from "../src/components/app-shell.tsx";
import { LegalPage } from "../src/components/legal-page.tsx";
import { privacyPolicy } from "../src/legal/privacy.ts";
import { termsOfService } from "../src/legal/terms.ts";
import { mountPaths, useRidePage } from "./ball-ride-harness.tsx";
import { boxOf, expectNoHorizontalOverflow, expectTargets, settle } from "./screen-checks.ts";
import { zoomText } from "./zoom-text.ts";

useRidePage([1280, 800]);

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

test("on a phone the contents open in a sheet, mark what is read and lead to a heading", async () => {
  await page.viewport(360, 740);
  mountPaths({
    initialPath: "/terms",
    routes: [{ path: "/terms", component: Terms }],
  });
  await expect.element(page.getByRole("link", { name: "Back", exact: true })).toBeVisible();
  await expect.element(page.getByRole("link", { name: "Help and legal" })).not.toBeInTheDocument();
  await expect
    .element(page.getByRole("navigation", { name: "On this page" }))
    .not.toBeInTheDocument();
  const address = window.location.href;
  try {
    const open = page.getByRole("button", { name: "On this page" });
    await open.click();
    const sheet = page.getByRole("dialog", { name: "On this page" });
    await expect
      .element(sheet.getByRole("link", { name: "1. Who we are" }))
      .toHaveAttribute("aria-current", "true");
    await sheet.getByRole("button", { name: "Close" }).click();
    await expect.element(sheet).not.toBeInTheDocument();
    await expect.element(open).toHaveFocus();

    await open.click();
    await sheet.getByRole("link", { name: "3. Your account" }).click();
    const heading = page.getByRole("heading", { level: 2, name: "3. Your account" });
    await expect.element(heading).toHaveFocus();
    await expect.poll(() => window.location.hash).toBe("#your-account");
    const header = page.getByRole("button", { name: "On this page" });
    expect(boxOf(heading.element()).top).toBeGreaterThan(boxOf(header.element()).bottom);
    expect(boxOf(heading.element()).top).toBeLessThan(120);
  } finally {
    window.history.replaceState(null, "", address);
    window.scrollTo(0, 0);
  }
});

test.each([1, 2])("on a phone every fact about a company is in sight at zoom %s", async (zoom) => {
  await page.viewport(360, 740);
  await zoomText(zoom);
  mountPaths({ initialPath: "/privacy", routes: [{ path: "/privacy", component: Privacy }] });
  const companies = page.getByRole("list", { name: "Who processes your data" });
  await expect.element(companies).toBeVisible();
  await expect.element(page.getByRole("table")).not.toBeInTheDocument();
  const [table] = privacyPolicy.sections.flatMap(({ blocks }) =>
    blocks.filter((block) => block.kind === "table"),
  );
  const words = (table?.rows ?? []).map((row) =>
    row.flatMap((cell) => cell.map((run) => (typeof run === "string" ? run : run.text)).join("")),
  );
  const shown = [...companies.element().children].map(({ textContent }) => textContent);
  expect(shown).toHaveLength(words.length);
  for (const [index, facts] of words.entries()) {
    for (const fact of facts) expect(shown[index]).toContain(fact);
  }
  expectNoHorizontalOverflow(page.getByRole("main").element());
  expectTargets(companies.element());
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

test.each([1024, 1280, 1920])(
  "the processor table stays inside a %ipx window, its links whole",
  async (width) => {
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
    const broken = table
      .getByRole("link")
      .elements()
      .filter((link) => link.getClientRects().length > 1);
    expect(broken.map((link) => link.textContent)).toEqual([]);
  },
);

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
