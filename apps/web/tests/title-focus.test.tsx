import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { wordSetCatalog as content } from "./word-set-library.ts";

useAppPage("title-focus");

test("a new page gives the focus to its title, without a ring, and the way back to the row", async () => {
  const app = await mountApp("/phrases", { content });
  expect(document.activeElement).toBe(document.body);

  const words = page.getByRole("link", { name: /^Words\./ });
  await words.click();
  const title = page.getByRole("heading", { level: 1, name: "Words" });
  await expect.element(title).toHaveFocus();
  expect(getComputedStyle(title.element()).outlineStyle).toBe("none");

  app.router.history.back();
  await expect.element(words).toHaveFocus();
});

test("a new page leaves the focus with a control that has it, and a new search is no new page", async () => {
  const app = await mountApp("/phrases", { content });
  const kept = document.createElement("button");
  document.body.append(kept);
  kept.focus();
  await app.router.navigate({ to: "/phrases/words" });
  await expect.element(page.getByRole("heading", { level: 1, name: "Words" })).toBeVisible();
  await nextFrames();
  expect(document.activeElement).toBe(kept);

  kept.remove();
  await app.router.navigate({ to: "/phrases/words", hash: "more" });
  await nextFrames();
  expect(document.activeElement).toBe(document.body);
});

async function nextFrames(): Promise<void> {
  for (let frame = 0; frame < 3; frame += 1) {
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
}
