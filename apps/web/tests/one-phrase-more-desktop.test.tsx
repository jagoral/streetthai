import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import { politeWordKey } from "../src/db/learner-voice-store.ts";
import { conversationKey } from "../src/features/about-you/conversation-store.ts";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { note, notedCatalog } from "./good-to-know-library.ts";
import { key, phrase, rowTo } from "./one-phrase-page.ts";
import { countryLibrary } from "./own-country-library.ts";
import { mountPlaces } from "./places-device.ts";

useAppPage("one-phrase-more-desktop-test", [1440, 900]);

test("the row to a longer phrase, and Escape leads back to it", async () => {
  await mountPlaces(phrase("thank-you"));
  const row = rowTo(/^You can also say Thank you so much\./);
  await row.click();
  await expect.element(heading("Thank you so much.")).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await expect.element(heading("Thank you.")).toBeVisible();
  await expect.element(row).toHaveFocus();
});

test("the keys of the page rest while “Good to know” is open, and Escape closes only the note", async () => {
  const app = await mountApp(phrase("how-much"), { content: notedCatalog });
  const row = key(`Good to know: ${note.title}`);
  await row.click();
  await expect.element(page.getByText(/small sign/)).toBeVisible();
  await userEvent.keyboard("1");
  expect(app.audio.started).toEqual([]);
  await userEvent.keyboard("{Escape}");
  await expect.element(page.getByText(/small sign/)).not.toBeInTheDocument();
  expect(app.address()).toBe(phrase("how-much"));
  await userEvent.keyboard("1");
  await expect.poll(() => app.audio.started).toHaveLength(1);
});

test("the stage says the country of the Learner", async () => {
  const local = new Map([[conversationKey, JSON.stringify({ country: "from-canada" })]]);
  await mountApp(phrase("from-uk"), { content: countryLibrary, local });
  await expect.element(heading("I'm from Canada.")).toBeVisible();
});

test("the stage says why a question ends in ká", async () => {
  await mountPlaces(phrase("whats-your-name"), { local: new Map([[politeWordKey, "ka"]]) });
  await expect.element(page.getByText("In a question, kâ becomes ká.")).toBeVisible();
});

test("a clip that cannot play says so under the keys, and the next try takes that away", async () => {
  const { audio } = await mountPlaces(phrase("not-spicy"));
  await expect.element(key("Play: Not spicy, please.")).toBeVisible();
  await userEvent.keyboard(" ");
  await expect.poll(() => audio.started).toHaveLength(1);
  audio.fail(new ClipPlaybackError("offline"));
  await expect.element(page.getByRole("alert")).toBeVisible();
  await userEvent.keyboard(" ");
  await expect.element(page.getByRole("alert")).not.toBeInTheDocument();
});

function heading(name: string) {
  return page.getByRole("heading", { level: 2, name, exact: true });
}

test("the dots lead to how to read the sounds, and the way back leads to them", async () => {
  await mountPlaces(phrase("not-spicy"));
  await key("More").click();
  await page.getByRole("dialog").getByRole("link", { name: "How to read the sounds" }).click();
  await expect.element(heading("Not spicy, please.")).not.toBeInTheDocument();
  await key("Close").click();
  await expect.element(heading("Not spicy, please.")).toBeVisible();
  await expect.element(key("More")).toHaveFocus();
});
