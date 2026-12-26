import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { mountApp, useAppPage, type AppSetup } from "./app-harness.tsx";
import { daysAfter, learner } from "./billing-harness.ts";
import { buildUpCatalog } from "./build-up-library.ts";
import { note, notedCatalog } from "./good-to-know-library.ts";

useAppPage("streetthai-sentence-rows-test", [360, 640]);

const withPass: AppSetup = {
  signedInAs: learner,
  serve: (server) => server.passUntil(daysAfter(30)),
};

test("in an answer of two sentences the second one starts a row", async () => {
  await mountApp("/phrases/eaten-yet", { content: buildUpCatalog });
  await page.getByRole("button", { name: /Not yet\. Have you\?/ }).click();
  await expect.poll(rows).toEqual(["yang ləəi", "lɛ́ɛo pîi lâ kráp"]);
});

test("on a laptop a new sentence starts the second row too", async () => {
  await page.viewport(1024, 768);
  await mountApp("/phrases/said-that-right", { content: buildUpCatalog, ...withPass });
  await page.getByRole("button", { name: /Almost\. Say it like this\./ }).click();
  await expect
    .poll(() =>
      [...document.querySelectorAll('[data-slot="stage-row"]')].map((row) =>
        [...row.querySelectorAll('[data-slot="tone-syllable-text"]')]
          .map(({ textContent }) => textContent)
          .join(" "),
      ),
    )
    .toEqual(["gʉ̀ap lɛ́ɛo", "pûut bɛ̀ɛp níi ná kráp"]);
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

test.each([
  ["leaves it out", 360, 640, false],
  ["keeps it", 390, 844, true],
])(
  "the note belongs to the learner's own line: under a large reply a phone %s at %i x %i",
  async (_what, width, height, isKept) => {
    await page.viewport(width, height);
    await mountApp("/phrases/how-much", { content: notedCatalog });
    const row = page.getByRole("button", { name: `Good to know: ${note.title}` });
    await expect.element(row).toBeVisible();
    await page.getByRole("button", { name: /^They may say: / }).click();
    const back = page.getByRole("button", { name: /^Back to / });
    await expect.element(back).toBeVisible();
    await expect.poll(() => row.elements().length).toBe(isKept ? 1 : 0);
    await back.click();
    await expect.element(row).toBeVisible();
  },
);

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
