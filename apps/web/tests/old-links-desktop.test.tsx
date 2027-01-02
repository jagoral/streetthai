import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { useAppPage } from "./app-harness.tsx";
import { oldLinks, phrase } from "./old-links.ts";
import { mountPlaces } from "./places-device.ts";

useAppPage("old-links-desktop-test", [1440, 900]);

test.each(oldLinks)(
  "on a laptop the old link $link opens its page, and Escape leads to $leadsTo",
  async ({ link, title, back, leadsTo, isSaved }) => {
    const app = await mountPlaces(phrase(link), isSaved ? { saved: ["not-spicy"] } : {});
    await expect
      .element(page.getByRole("heading", { level: 2, name: title, exact: true }))
      .toBeVisible();
    await expect
      .element(page.getByRole("link", { name: `Back to ${back}`, exact: true }))
      .toBeVisible();
    await userEvent.keyboard("{Escape}");
    await expect.poll(app.address).toBe(leadsTo);
  },
);

test("another line of the list beside a phrase from a Word Set does not lead back to that set", async () => {
  const app = await mountPlaces(phrase("how-much?set=numbers"));
  await expect.element(page.getByRole("link", { name: "Back to Numbers" })).toBeVisible();
  await userEvent.keyboard("{ArrowDown}");
  await expect.poll(app.address).not.toContain("how-much");
  expect(app.address()).not.toContain("set=");
});
