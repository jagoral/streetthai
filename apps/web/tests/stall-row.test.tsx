import { createContentCatalog, stallPhrases } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { placesKey } from "../src/features/topics/places.ts";
import { stallVisitKey } from "../src/features/stall/stall-visits.ts";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { boxOf, expectNoHorizontalOverflow, expectReadable, soundBegins } from "./screen-checks.ts";
import { libraryIsThere } from "./library-there.ts";

await libraryIsThere();

const own = Object.values(stallPhrases);
const lastMet = stallPhrases.toGo;
const others = own.filter((id) => id !== lastMet);
const content = createContentCatalog("user-testing", committedLibrary);

useAppPage("stall-row-test", [390, 844]);

test.each([
  [390, 844],
  [320, 568],
  [1280, 800],
])("at %i x %i the row stands on First days and opens the talk", async (width, height) => {
  await page.viewport(width, height);
  const app = await open("/topics/first-days", own);
  await expect.element(row()).toBeVisible();
  const element = row().element();
  expectNoHorizontalOverflow(element);
  expectReadable(element);
  expect(boxOf(element).height).toBeGreaterThanOrEqual(44);
  await row().click();
  await expect.poll(app.address).toBe("/stall");
});

test("the row names the line that is missing and opens nothing, until that line was heard", async () => {
  const app = await open("/topics/first-days", others);
  await expect.element(page.getByRole("heading", { name: "First days", level: 1 })).toBeVisible();
  await expect
    .element(page.getByText("First listen to “I’ll take it to go, please”", { exact: true }))
    .toBeVisible();
  await expect.element(row()).not.toBeInTheDocument();
  await app.router.navigate({ to: "/phrases/$id", params: { id: lastMet } });
  await expect.poll(app.address).toBe(`/phrases/${lastMet}`);
  await page.getByRole("button", { name: "Play your line" }).click();
  await soundBegins(app.audio, 1);
  await app.router.navigate({ to: "/topics/$id", params: { id: "first-days" } });
  await expect.element(row()).toBeVisible();
});

test.each([
  [390, 844],
  [320, 568],
  [1280, 800],
])(
  "at %i x %i the row stands there from the start and names all four lines",
  async (width, height) => {
    await page.viewport(width, height);
    await open("/topics/first-days", []);
    const waits = page.getByText(
      "First listen to “I’ll take it to go, please”, “How much is this?”, “Can I pay by card?” and “Thank you”",
    );
    await expect.element(waits).toBeVisible();
    const element = waits.element().closest('[data-slot="stall-row"]');
    if (element === null) throw new Error("the words stand in no row");
    expectNoHorizontalOverflow(element);
    expectReadable(element);
    expect(element.matches("a, button")).toBe(false);
  },
);

test("once a talk was finished, the row says so", async () => {
  const kept = { visits: 1, drink: "an iced tea", baht: 50 };
  await open("/topics/first-days", own, [[stallVisitKey, JSON.stringify(kept)]]);
  await expect
    .element(
      page.getByRole("link", {
        name: "Talk at the drinks stall. You have done this talk. Next time you say some phrases from memory first.",
      }),
    )
    .toBeVisible();
});

test("no other Topic has the row", async () => {
  await open("/topics/greetings", own);
  await expect.element(page.getByRole("heading", { name: "First words", level: 1 })).toBeVisible();
  await expect.element(row()).not.toBeInTheDocument();
});

function open(
  path: string,
  ids: readonly string[],
  more: readonly (readonly [string, string])[] = [],
) {
  const local = new Map([
    [placesKey, JSON.stringify({ opened: ids, recent: ids })] as const,
    ...more,
  ]);
  return mountApp(path, { content, local });
}

function row() {
  return page.getByRole("link", {
    name: "Talk at the drinks stall. Say “How much is this?” and 3 more phrases you know.",
  });
}
