import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import { useAppPage } from "./app-harness.tsx";
import { key, phrase } from "./one-phrase-page.ts";
import { mountPlaces, wholeLibrary } from "./places-device.ts";

useAppPage("one-phrase-sound-test", [360, 640]);

const play = key("Play: Not spicy, please.");
const save = key("Save phrase");
const status = page.getByRole("status").first();

test("the line and both answers are loaded before a tap, the line first", async () => {
  const { audio } = await mountPlaces(phrase("not-spicy"));
  const card = await wholeLibrary.getPhrase("not-spicy");
  const replies = card?.replyVariants.map(({ lines }) => lines.male.clip?.url);
  await expect.poll(() => audio.loaded).toEqual(expect.arrayContaining(replies ?? []));
  expect(audio.loaded[0]).toBe(card?.lines.male.clip?.url);
  expect(audio.started).toEqual([]);
});

test("a clip that cannot play says so, and the next try takes that away", async () => {
  const { audio } = await mountPlaces(phrase("not-spicy"));
  await play.click();
  await expect.poll(() => audio.started).toHaveLength(1);
  audio.fail(new ClipPlaybackError("offline"));
  await expect.element(page.getByRole("alert")).toBeVisible();
  await play.click();
  await expect.element(page.getByRole("alert")).not.toBeInTheDocument();
  expect(audio.started).toHaveLength(2);
});

test("a quick second tap on an answer changes nothing", async () => {
  const { audio } = await mountPlaces(phrase("not-spicy"));
  await key("Play: This dish isn't spicy.").dblClick();
  await expect.element(heading("This dish isn't spicy.")).toBeVisible();
  await expect.element(key("Play: This dish isn't spicy.")).toHaveAttribute("aria-pressed", "true");
  expect(audio.started).toHaveLength(1);
});

test("Save never stops the line, says where it is, and a second tap takes the phrase away", async () => {
  const app = await mountPlaces(phrase("not-spicy"));
  app.clock.hold();
  await play.click();
  await save.click();
  await expect.element(status).toHaveTextContent("Saved on this device");
  await expect.element(play).toHaveAttribute("aria-pressed", "true");
  await expect.poll(app.stored).toEqual(["not-spicy"]);
  await save.click();
  await expect.element(status).toHaveTextContent("Removed from Saved");
  await expect.element(save).toHaveAttribute("aria-pressed", "false");
  await expect.poll(app.stored).toEqual([]);
  expect(app.audio.started).toHaveLength(1);
});

test("on a large answer nothing removes the saved phrase, and Save comes back with the line", async () => {
  const app = await mountPlaces(phrase("not-spicy"), { saved: ["not-spicy"] });
  await expect.element(save).toHaveAttribute("aria-pressed", "true");
  await key("Play: This dish isn't spicy.").click();
  await expect.element(save).not.toBeInTheDocument();
  await key("Back to Not spicy, please").click();
  await expect.element(save).toHaveAttribute("aria-pressed", "true");
  expect(await app.stored()).toEqual(["not-spicy"]);
});

function heading(name: string) {
  return page.getByRole("heading", { level: 1, name, exact: true });
}

test("it says that the voice is an AI voice, beside whoever speaks", async () => {
  await mountPlaces(phrase("not-spicy"));
  await expect.poll(whoSays).toBe("You say · AI voice");
  await key("Play: This dish isn't spicy.").click();
  await expect.poll(whoSays).toBe("The cook may say · AI voice");
});

function whoSays(): string | null | undefined {
  const heads = [...document.querySelectorAll('[data-slot="card-head"] > p')];
  return heads.find((one) => one.closest("[inert]") === null)?.textContent;
}
