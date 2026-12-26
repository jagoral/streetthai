import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { buildUpCatalog } from "./build-up-library.ts";

useAppPage("streetthai-sentence-rows-test", [360, 640]);

test("in an answer of two sentences the second one starts a row", async () => {
  await mountApp("/phrases/eaten-yet", { content: buildUpCatalog });
  await page.getByRole("button", { name: /Not yet\. Have you\?/ }).click();
  await expect.poll(rows).toEqual(["yang ləəi", "lɛ́ɛo pîi lâ kráp"]);
});

test("on a low phone the line about the Scene makes room while a reply is large", async () => {
  await mountApp("/phrases/check-bill");
  const ends = page.getByText(/ ends here\./).last();
  await expect.element(ends).toBeVisible();
  await page.getByRole("button", { name: /^or: / }).click();
  const back = page.getByRole("button", { name: /^Back to / });
  await expect.element(back).toBeVisible();
  await expect.element(ends).not.toBeVisible();
  await back.click();
  await expect.element(ends).toBeVisible();
});

/** The words of the large line, row by row. */
function rows(): readonly string[] {
  const inRows = new Map<number, string[]>();
  for (const word of document.querySelectorAll(
    '[data-slot="card-strokes"] [data-slot="tone-word"]',
  )) {
    if (word.closest("[inert]") !== null) continue;
    const top = Math.round(word.getBoundingClientRect().top);
    const said = [...word.querySelectorAll('[data-slot="tone-syllable-text"]')];
    const text = said.map(({ textContent }) => textContent).join("-");
    inRows.set(top, [...(inRows.get(top) ?? []), text]);
  }
  return [...inRows.values()].map((words) => words.join(" "));
}
