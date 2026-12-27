import { beforeEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import { mountApp, useAppPage, type AppSetup, type MountedApp } from "./app-harness.tsx";
import { daysAfter, learner } from "./billing-harness.ts";
import { boxOf, expectNoHorizontalOverflow, expectReadable, settle } from "./screen-checks.ts";
import { clipOf, wordSetCatalog } from "./word-set-library.ts";
import { resetZoom, zoomText } from "./zoom-text.ts";

const setup: AppSetup = {
  content: wordSetCatalog,
  signedInAs: learner,
  serve: (server) => server.passUntil(daysAfter(30)),
};

const sizes = [
  ["a phone", 390, 844],
  ["a desktop", 1280, 800],
] as const;

const storageKey = "streetthai.english-first.v1";

useAppPage("english-first-test", [390, 844]);

beforeEach(async () => {
  localStorage.removeItem(storageKey);
  await resetZoom();
});

test.each(sizes)("on %s the English comes before each Thai word", async (_name, width, height) => {
  await page.viewport(width, height);
  const { audio, clock } = await openFruit();
  await turnOn();
  const stopIsRead = clock.hold();
  await button("Play all words").click();
  await expect.element(button("Stop")).toHaveFocus();
  expect(said()).toBe("");
  const release = clock.hold();
  stopIsRead();
  await expect.poll(said).toBe("mango");
  expect(marked()).toEqual(["mango, má high tone, mûang falling tone"]);
  expect(audio.started).toEqual([]);
  expect(audio.silent).toBe(clipOf("word-mango"));

  release();
  await expect.poll(() => audio.started).toEqual([clipOf("word-mango")]);
  expect(said()).toBe("");
  const holdAgain = clock.hold();
  audio.finish();
  await expect.poll(said).toBe("");
  holdAgain();
  await expect.poll(() => audio.started.at(-1)).toBe(clipOf("word-banana"));
  expect(audio.stops).toBe(0);
});

test("the gap is as long as the word needs, after the full turn of the Learner", async () => {
  const { audio, clock } = await openFruit();
  await turnOn();
  const start = clock.now().getTime();
  await button("Play all words").click();
  await expect.poll(() => audio.started.length).toBe(1);
  const first = clock.now().getTime();
  expect(first - start).toBe(700 + 4 * 80 + 700 + 5 * 80);
  audio.finish();
  await expect.poll(() => audio.started.length).toBe(2);
  expect(clock.now().getTime() - first).toBe(2200 + 700 + 6 * 80);
});

test("while it is off nothing is said, and the first word starts in the tap", async () => {
  const { audio, clock } = await openFruit();
  await expect.element(toggle()).toHaveAttribute("aria-checked", "false");
  clock.hold();
  await button("Play all words").click();
  expect(audio.started).toEqual([clipOf("word-mango")]);
  expect(audio.prepared).toEqual([]);
  expect(said()).toBe("");
});

test("Stop, or leaving the screen, ends the silent clip while the first word is said", async () => {
  const { audio, clock, router } = await openFruit();
  await turnOn();
  const release = clock.hold();
  await button("Play all words").click();
  await button("Stop").click();
  await expect.poll(() => audio.silent).toBeUndefined();
  expect(said()).toBe("");
  await button("Play all words").click();
  await expect.poll(() => audio.silent).toBe(clipOf("word-mango"));
  await router.navigate({ to: "/phrases/words" });
  await expect.poll(() => audio.silent).toBeUndefined();
  release();
  await expect.element(page.getByRole("heading", { level: 1, name: "Words" })).toBeVisible();
  expect(audio.started).toEqual([]);
});

test("Play all over the first word, which sounds after a tap, keeps its silent clip", async () => {
  const { audio, clock } = await openFruit();
  await turnOn();
  await button("Play all words").click();
  await expect.poll(() => audio.started.length).toBe(1);
  await button("Stop").click();
  await page.getByRole("button", { name: /^mango,/ }).click();
  expect(audio.started).toHaveLength(2);
  const release = clock.hold();
  await button("Play all words").click();
  await expect.poll(marked).toEqual(["mango, má high tone, mûang falling tone"]);
  expect(audio.silent).toBe(clipOf("word-mango"));
  release();
  await expect.poll(() => audio.started.length).toBe(3);
});

test("a tap on a row plays it at once, because the screen reader has just read it", async () => {
  const { audio, clock } = await openFruit();
  await turnOn();
  clock.hold();
  await button("Play all words").click();
  await page.getByRole("button", { name: /^banana/ }).click();
  expect(audio.started).toEqual([clipOf("word-banana")]);
  expect(said()).toBe("");
});

test("the word after one that did not play is said too", async () => {
  const { audio, clock } = await openFruit();
  await turnOn();
  await button("Play all words").click();
  await expect.poll(() => audio.started.length).toBe(1);
  clock.hold();
  audio.fail(new ClipPlaybackError("offline"));
  await expect.poll(said).toBe("banana");
});

test("on a desktop an arrow during Play all says the word it chose, and Stop keeps the focus", async () => {
  await page.viewport(1280, 800);
  const { audio, clock } = await openFruit();
  await turnOn();
  await button("Play all words").click();
  await expect.poll(() => audio.started.length).toBe(1);
  const release = clock.hold();
  await userEvent.keyboard("{ArrowDown}");
  await expect.poll(said).toBe("banana");
  await expect.element(button("Stop")).toHaveFocus();
  expect(audio.started).toHaveLength(1);
  release();
  await expect.poll(() => audio.started.at(-1)).toBe(clipOf("word-banana"));
});

test("an arrow or a tap while Stop is read ends the silent clip of the first word", async () => {
  await page.viewport(1280, 800);
  const { audio, clock } = await openFruit();
  await turnOn();
  clock.hold();
  await button("Play all words").click();
  expect(audio.silent).toBe(clipOf("word-mango"));
  await userEvent.keyboard("{ArrowDown}");
  await expect.poll(said).toBe("banana");
  expect(audio.silent).toBeUndefined();
  await button("Stop").click();
  await button("Play all words").click();
  await page.getByRole("button", { name: /^pineapple/ }).click();
  expect(audio.started).toEqual([clipOf("word-pineapple")]);
  expect(audio.silent).toBeUndefined();
});

test("the choice is kept on this device", async () => {
  await openFruit();
  await turnOn();
  expect(localStorage.getItem(storageKey)).toBe("on");
});

test.each([
  ["a phone", 390, 844, 1],
  ["a phone with large text", 360, 740, 2],
  ["a desktop", 1280, 800, 1],
] as const)(
  "on %s Tab shows the switch over Play all, and nothing moves",
  async (_name, width, height, zoom) => {
    await page.viewport(width, height);
    await zoomText(zoom);
    await openFruit();
    const main = page.getByRole("main").element();
    const hidden = boxOf(toggle().element());
    expect(Math.max(hidden.width, hidden.height)).toBeLessThanOrEqual(zoom);
    button("Play all words").element().focus();
    await settle(main);
    const act = boxOf(button("Play all words").element());
    await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
    await expect.element(toggle()).toHaveFocus();
    await settle(main);
    const shown = boxOf(toggle().element());
    expect(shown.bottom - shown.top).toBeGreaterThanOrEqual(44);
    expect(Math.min(shown.left, shown.top)).toBeGreaterThanOrEqual(0);
    expect(shown.right).toBeLessThanOrEqual(width);
    expect(shown.bottom).toBeLessThanOrEqual(boxOf(button("Play all words").element()).top);
    expect(boxOf(button("Play all words").element()).left).toBe(act.left);
    if (width < 1024) expectNoHorizontalOverflow(main);
    expectReadable(main);
    await userEvent.keyboard(" ");
    await expect.element(toggle()).toHaveAttribute("aria-checked", "true");
    await userEvent.keyboard("{Enter}");
    await expect.element(toggle()).toHaveAttribute("aria-checked", "false");
  },
);

async function openFruit(): Promise<MountedApp> {
  const app = await mountApp("/phrases/words/fruits", setup);
  await expect.element(button("Play all words")).toBeVisible();
  return app;
}

async function turnOn(): Promise<void> {
  toggle().element().focus();
  await userEvent.keyboard(" ");
  await expect.element(toggle()).toHaveAttribute("aria-checked", "true");
}

function toggle() {
  return page.getByRole("switch", { name: "Say the English first" });
}

function button(name: string) {
  return page.getByRole("button", { name, exact: true });
}

function marked(): (string | null)[] {
  return [...document.querySelectorAll('[data-slot="word-row"] [aria-current="true"]')].map(
    (row) => row.ariaLabel,
  );
}

/** What the live line holds for a screen reader now. */
function said(): string | null | undefined {
  return document.querySelector('[data-slot="said"][aria-live="polite"]')?.textContent;
}
