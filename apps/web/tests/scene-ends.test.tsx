import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { frozenCatalog } from "./frozen-pack.ts";
import { expectNoHorizontalOverflow } from "./screen-checks.ts";
import { wordSetCatalog } from "./word-set-library.ts";

useAppPage("streetthai-scene-ends-test", [390, 844]);

const ends = page.getByText(/^“Breakfast at Lek's” ends here\./);

test("the phrase page shows the place in the Scene, and its last phrase says what ends and what follows", async () => {
  await mountApp("/phrases/delicious");
  await expect
    .element(page.getByRole("img", { name: "Breakfast at Lek's, phrase 4 of 5" }))
    .toBeVisible();
  await expect.element(ends).not.toBeInViewport();
  await page.getByRole("link", { name: "Next phrase" }).click();
  await expect.element(ends).toBeInViewport();
  await expect
    .element(ends)
    .toHaveTextContent("“Breakfast at Lek's” ends here. Next: “Iced tea and a snack”");
  await expect
    .element(page.getByRole("img", { name: "Breakfast at Lek's, phrase 5 of 5" }))
    .toBeVisible();
  await page.getByRole("link", { name: "Next phrase" }).click();
  await expect
    .element(page.getByRole("img", { name: "Iced tea and a snack, phrase 1 of 5" }))
    .toBeVisible();
  await expect
    .element(page.getByText("“Iced tea and a snack” begins here.", { exact: true }))
    .toBeVisible();
  await expect.element(ends).not.toBeInViewport();
});

test("the last phrase of a Topic says that the Topic ends, and Done leads back", async () => {
  await mountApp("/phrases/stop-here");
  const last = page.getByText("“First days” ends here.", { exact: true });
  await expect.element(last).toBeVisible();
  await expect.element(page.getByRole("link", { name: "Done" })).toBeVisible();
});

test.each(["?list=saved", "?list=words", "?set=numbers"])(
  "a phrase opened with %s says nothing of a Scene, because the way on leads elsewhere",
  async (search) => {
    const { router } = await mountApp("/phrases/table-for-two", {
      content: wordSetCatalog,
      saved: ["table-for-two"],
    });
    const place = page.getByRole("img", { name: "Nat is back, phrase 1 of 1" });
    const line = page.getByText(/ ends here\.$/);
    await expect.element(place).toBeVisible();
    await expect.element(line).toBeVisible();
    await router.navigate({ to: `/phrases/table-for-two${search}` });
    await expect.element(place).not.toBeInTheDocument();
    await expect.element(line).not.toBeInTheDocument();
    await expect.element(page.getByRole("link", { name: "Done" })).toBeVisible();
  },
);

test.each([
  [320, 568],
  [360, 640],
  [390, 844],
])("at %i x %i the line at the end fits over the player", async (width, height) => {
  await page.viewport(width, height);
  await mountApp("/phrases/check-bill");
  await expect.element(ends).toBeVisible();
  const line = ends.element().getBoundingClientRect();
  const play = page.getByRole("button", { name: "Play your line" }).element();
  expect(line.bottom).toBeLessThanOrEqual(play.getBoundingClientRect().top);
  expectNoHorizontalOverflow(ends.element());
});

test("every Scene of the library has room for its strokes between Back and Save", () => {
  const longest = Math.max(
    ...frozenCatalog.topics.flatMap(({ scenes }) => scenes.map(({ phrases }) => phrases.length)),
  );
  expect(longest).toBeLessThanOrEqual(7);
});
