import { politeWords } from "@streetthai/content";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { politeWordKey } from "../src/db/learner-voice-store.ts";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { buildUpCatalog } from "./build-up-library.ts";
import type { PageSize } from "./screen-checks.ts";

const phone: PageSize = [390, 844];
const laptop: PageSize = [1280, 800];

useAppPage("polite-choice", phone);

test.each([
  ["a phone", phone],
  ["a laptop", laptop],
])(
  "on %s a tap sounds, saves and marks the word at once, and the card closes later",
  async (_, size) => {
    await page.viewport(...size);
    const { audio, local, sleeps } = await open("/phrases/build/can");
    await expect.element(card("female")).toHaveAttribute("aria-pressed", "false");
    await expect.element(card("male")).toHaveAttribute("aria-pressed", "false");

    await card("female").click();
    await expect.element(card("female")).toHaveAttribute("aria-pressed", "true");
    await expect.element(card("male")).toHaveAttribute("aria-pressed", "false");
    await expect.element(question().getByRole("status")).toHaveTextContent("You chose kâ.");
    await expect.poll(() => audio.parts.length).toBe(1);
    await expect.poll(() => local.get(politeWordKey)).toBe("ka");
    expect(sleeps.map(({ ms }) => ms)).toEqual([1500]);

    sleeps[0]?.end();
    await expect.element(question()).not.toBeInTheDocument();
  },
);

test("a tap on the other word changes the choice, and its own time begins", async () => {
  const { audio, local, sleeps } = await open("/phrases/build/can");
  await card("female").click();
  await card("male").click();
  await expect.element(card("male")).toHaveAttribute("aria-pressed", "true");
  await expect.element(card("female")).toHaveAttribute("aria-pressed", "false");
  await expect.poll(() => audio.parts.length).toBe(2);
  await expect.poll(() => local.get(politeWordKey)).toBe("krap");

  await expect.poll(() => sleeps.length).toBe(2);
  sleeps[0]?.end();
  await Promise.resolve();
  await expect.element(question()).toBeVisible();
  sleeps[1]?.end();
  await expect.element(question()).not.toBeInTheDocument();
});

test("without the sound, as without a signal, it is chosen and the card closes", async () => {
  const { audio, local, sleeps } = await open("/phrases/build/can");
  audio.playPart = () => {};
  await card("female").click();
  await expect.element(card("female")).toHaveAttribute("aria-pressed", "true");
  await expect.poll(() => local.get(politeWordKey)).toBe("ka");
  sleeps[0]?.end();
  await expect.element(question()).not.toBeInTheDocument();
  expect(audio.parts).toEqual([]);
});

interface Sleep {
  readonly ms: number;
  readonly end: () => void;
}

/** Opens the page for somebody without a polite word. The time that the card stays ends when the test says so. */
async function open(path: string) {
  const local = new Map<string, string>();
  const app = await mountApp(path, { content: buildUpCatalog, isNew: true, local });
  await expect.element(question()).toBeVisible();
  const sleeps: Sleep[] = [];
  app.clock.sleep = (ms) => {
    const { promise, resolve } = Promise.withResolvers<void>();
    sleeps.push({ ms, end: resolve });
    return promise;
  };
  return { ...app, local, sleeps };
}

function question() {
  return page.getByRole("dialog", { name: "Choose your polite word" });
}

function card(voice: keyof typeof politeWords) {
  return question().getByRole("button", {
    name: politeWords[voice].syllable.soundSpelling,
    exact: true,
  });
}
