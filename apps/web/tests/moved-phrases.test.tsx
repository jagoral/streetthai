import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { expect, test } from "vitest";
import { page } from "vitest/browser";

import { asTitle } from "../src/lib/as-title.ts";
import { mountApp, useAppPage } from "./app-harness.tsx";

import { libraryIsThere } from "./library-there.ts";

await libraryIsThere();

useAppPage("moved-phrases", [390, 844]);

const content = createContentCatalog("internal", committedLibrary);

/** The phrases that were free until "Can I pay by card?" and three others took their places. */
const moved = ["pay-by-scan", "long-time-no-see", "take-care", "slept-well"];

test.each([390, 1280])(
  "at %i px a Learner who saved a phrase that needs the Pass now still sees it, with the reason",
  async (width) => {
    await page.viewport(width, 844);
    await mountApp("/phrases/lines?show=saved", { content, saved: ["how-much", ...moved] });
    for (const id of moved) {
      const row = page.getByRole("link", {
        name: new RegExp(`^${asTitle(meaningOf(id)).replace("?", "\\?")}.* locked`, "i"),
      });
      await expect
        .element(row)
        .toHaveTextContent(`${asTitle(meaningOf(id))}With the Thailand Pass`);
      expect(row.element().getAttribute("href")).toContain(`/plans?phrase=${id}`);
    }
  },
);

test.each(moved)("the page of %s leads to the Pass and names the phrase", async (id) => {
  const app = await mountApp(`/phrases/${id}`, { content });
  await expect.poll(app.address).toBe(`/plans?phrase=${id}`);
  await expect.element(page.getByText(asTitle(meaningOf(id))).first()).toBeVisible();
});

function meaningOf(id: string): string {
  return content.phrases.find((phrase) => phrase.id === id)?.meaning ?? "";
}
