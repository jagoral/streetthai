import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { metDaysKey } from "../src/features/old-lines/met-days.ts";
import { placesKey } from "../src/features/topics/places.ts";
import { asTitle } from "../src/lib/as-title.ts";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { daysAfter } from "./billing-harness.ts";
import { courseUpTo } from "./home-source.ts";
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
    await mountApp("/saved", { content, saved: ["how-much", ...moved] });
    for (const id of moved) {
      const row = page.getByRole("link", {
        name: new RegExp(`^${asTitle(meaningOf(id)).replace("?", "\\?")}.* locked`, "i"),
      });
      await expect
        .element(row)
        .toHaveTextContent(`${asTitle(meaningOf(id))}With the Thailand Pass`);
      expect(row.element().getAttribute("href")).toContain(`/plans?phrase=${id}&list=saved`);
    }
  },
);

test.each(moved)("the page of %s leads to the Pass and names the phrase", async (id) => {
  const app = await mountApp(`/phrases/${id}`, { content });
  await expect.poll(app.address).toBe(`/plans?phrase=${id}`);
  await expect.element(page.getByText(asTitle(meaningOf(id))).first()).toBeVisible();
});

test("a Learner who stopped at one of them goes on in First days, and none comes back as an old phrase", async () => {
  const met = [...moved, ...courseUpTo(content, "where-off-to")];
  const local = new Map([
    [placesKey, JSON.stringify({ opened: met, recent: met })],
    [metDaysKey, JSON.stringify({ last: yesterday, lines: met.map(metYesterday) })],
  ]);
  const app = await mountApp("/", { content, local });
  await expect.element(page.getByText("Learn “Friends and neighbours”")).toBeVisible();
  await page.getByRole("link", { name: /^Repeat \d+ phrases$/ }).click();
  await expect.poll(app.address).toBe("/earlier");
  const old = ["hello", "my-name-sam", "from-uk", "whats-your-name"];
  for (const [index, id] of old.entries()) {
    await expect
      .element(page.getByRole("heading", { level: 1 }))
      .toHaveTextContent(asTitle(meaningOf(id)));
    await page.getByRole("button", { name: index < 3 ? "Next phrase" : "New phrases" }).click();
  }
  await expect.poll(app.address).toBe("/phrases/out-for-walk");
});

const yesterday = daysAfter(-1).toISOString().slice(0, 10);

function metYesterday(id: string) {
  return [id, { days: 1, last: yesterday }];
}

function meaningOf(id: string): string {
  return content.phrases.find((phrase) => phrase.id === id)?.meaning ?? "";
}
