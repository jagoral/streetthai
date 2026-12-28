import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { mountApp, useAppPage, type AppSetup } from "./app-harness.tsx";
import { daysAfter, learner } from "./billing-harness.ts";
import type { PageSize } from "./screen-checks.ts";
import { catalogOf, clipOf, wordSetPacks } from "./word-set-library.ts";

/** Fruit is free here, and the Topic and the phrase of the set still need the Thailand Pass. */
const content = catalogOf(
  wordSetPacks.map((pack) =>
    pack.id === "fruits" && pack.wordSet !== undefined
      ? { ...pack, wordSet: { ...pack.wordSet, access: "free" as const } }
      : pack,
  ),
);
const withPass: AppSetup = {
  signedInAs: learner,
  serve: (server) => server.passUntil(daysAfter(30)),
};
const screens: readonly (readonly [string, PageSize])[] = [
  ["a phone", [390, 844]],
  ["a laptop", [1280, 800]],
];

useAppPage("free-set-of-paid-topic", [390, 844]);

test.each(screens)(
  "on %s the page of the paid Topic shows its free set without a lock, and the set plays",
  async (_, size) => {
    await page.viewport(...size);
    const app = await mountApp("/topics/fruit", { content });
    await expect.element(page.getByRole("link", { name: "See the Thailand Pass" })).toBeVisible();
    await link("Fruit, 11 words").click();
    await expect.poll(app.address).toBe("/phrases/words/fruits?from=topic");
    await page.getByRole("button", { name: /^mango,/ }).click();
    expect(app.audio.started).toEqual([clipOf("word-mango")]);
  },
);

test.each(screens)(
  "on %s the row at the end has a lock, leads to the Thailand Pass and back",
  async (_, size) => {
    await page.viewport(...size);
    const app = await mountApp("/phrases/words/fruits", { content });
    const row = page.getByRole("link", {
      name: /^Use “mango” in a phrase .* Needs the Thailand Pass\.$/,
    });
    await row.click();
    await expect.poll(app.address).toBe("/plans?phrase=like-mango-best");
    app.router.history.back();
    await expect.poll(app.address).toBe("/phrases/words/fruits");
    await expect.element(row).toHaveFocus();
  },
);

test("with the Thailand Pass that row opens the phrase", async () => {
  const app = await mountApp("/phrases/words/fruits", { content, ...withPass });
  await page.getByRole("link", { name: /^Use “mango” in a phrase [^.]*\.”$/ }).click();
  await expect.poll(app.address).toBe("/phrases/like-mango-best?set=fruits");
});

function link(name: string) {
  return page.getByRole("link", { name, exact: true });
}
