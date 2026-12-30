import type { ContentCatalog, TopicPhrase } from "@streetthai/content";
import { afterEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import { startedKey } from "../src/db/learner-voice-store.ts";
import { placesKey } from "../src/features/topics/places.ts";
import { mountApp, useAppPage, type MountedApp } from "./app-harness.tsx";
import { phraseCard } from "./ball-ride-harness.tsx";
import { frozenCatalog, frozenPack } from "./frozen-pack.ts";
import {
  boxOf,
  changeSize,
  expectNoOverlap,
  expectReadable,
  settle,
  underlinedIn,
} from "./screen-checks.ts";

const { meaning } = replyOf("not-spicy");
const sentence = page.getByText(/^Each line shows how your voice moves\./);
const answer = page.getByRole("button", { name: /^They may say: / });
const way = page.getByRole("link", { name: "How to read the sounds" });
const playPhrase = page.getByRole("button", { name: /^Play: / });
const next = page.getByRole("button", { name: "Next phrase" });
const previous = page.getByRole("button", { name: "Previous phrase" });

useAppPage("home-answer-test", [1280, 800]);

afterEach(() => {
  document.documentElement.style.removeProperty("font-size");
});

test("one answer comes once the phrase was heard to its end, silent, and nothing else moves", async () => {
  const { audio } = await openHome();
  await expect.element(sentence).toBeVisible();
  const before = places();
  await hear(audio);
  await expect.element(answer).toHaveAccessibleName(`They may say: ${meaning} Play`);
  await expect.element(answer.getByText(meaning, { exact: true })).toBeVisible();
  await expect.element(sentence).not.toBeInTheDocument();
  await expect.element(way).toBeVisible();
  await settle(page.getByRole("main").element());
  expect(places()).toEqual(before);
  expect(audio.started).toHaveLength(1);
  await expect.poll(saidAnswer).toBe(`They may say: ${meaning}`);
});

test("under the pointer only the words of the way to the sounds are underlined, not its letters", async () => {
  await openHome();
  await way.hover();
  expect(underlinedIn(way.element())).toEqual(["How to read the sounds"]);
});

test("a phrase that is stopped before its end brings no answer", async () => {
  const { audio } = await openHome();
  await userEvent.keyboard(" ");
  await expect.poll(() => audio.started).toHaveLength(1);
  expect(answer.query()).toBeNull();
  await userEvent.keyboard(" ");
  await expect.element(playPhrase).toHaveAttribute("aria-pressed", "false");
  await expect.element(sentence).toBeVisible();
  expect(answer.query()).toBeNull();
});

test("a click plays the answer and stops it, and Space still plays the phrase", async () => {
  const { audio } = await openHome();
  await hear(audio);
  await answer.click();
  await expect.poll(() => audio.started.at(-1)).toBe(replyOf("not-spicy").lines.male.clip?.url);
  await expect.element(answer).toHaveAccessibleName(`They may say: ${meaning} Stop`);
  await answer.click();
  await expect.element(answer).toHaveAccessibleName(`They may say: ${meaning} Play`);
  await userEvent.keyboard(" ");
  await expect.poll(() => audio.started).toHaveLength(3);
  expect(audio.started[2]).toBe(audio.started[0]);
});

test("with the keyboard alone the answer is one Tab before Play, and Space and Enter play it", async () => {
  const { audio } = await openHome();
  await hear(audio);
  await expect.element(answer).toBeVisible();
  focus(answer.element());
  await userEvent.keyboard(" ");
  await expect.poll(() => audio.started).toHaveLength(2);
  await userEvent.keyboard(" ");
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => audio.started).toHaveLength(3);
  await userEvent.keyboard("{Tab}");
  await expect.element(way).toHaveFocus();
  await userEvent.keyboard("{Tab}");
  await expect.element(playPhrase).toHaveFocus();
});

test("the focus stays on the way to the sounds when the answer comes, and goes to the answer without room", async () => {
  const { audio } = await openHome();
  focus(way.element());
  await hear(audio);
  await expect.element(answer).toBeVisible();
  await expect.element(way).toHaveFocus();
  await changeSize(1024, 768);
  document.documentElement.style.fontSize = "32px";
  await expect.element(answer).toHaveFocus();
  await expect.element(way).not.toBeInTheDocument();
});

test("the answer stays for this visit, also after the page of the phrase, and a later visit starts without it", async () => {
  const local = new Map<string, string>();
  const { audio, router } = await openHome({ local });
  await hear(audio);
  await next.click();
  await expect.element(sentence).toBeVisible();
  expect(saidAnswer()).toBe("");
  await previous.click();
  await expect.element(answer).toBeVisible();
  expect(saidAnswer()).toBe("");

  await page.getByRole("link", { name: /^What they may say back/ }).click();
  await expect.poll(() => router.state.location.pathname).toBe("/phrases/not-spicy");
  router.history.back();
  await expect.element(answer).toBeVisible();

  await router.navigate({ to: "/food" });
  await expect.poll(() => router.state.location.pathname).toBe("/food");
  await router.navigate({ to: "/" });
  await expect.element(sentence).toBeVisible();
  expect(answer.query()).toBeNull();
  expect(local.has(placesKey) && local.has(startedKey)).toBe(true);
});

test("the same answer does not come twice in a row, and stays the same on the way back", async () => {
  const [first, second] = phraseCard("not-spicy").replyVariants;
  if (first === undefined || second === undefined) throw new Error("the card has one answer");
  const { audio } = await openHome({
    change: (card) => ({ ...card, replyVariants: [first, second] }),
  });
  await hear(audio);
  await expect.element(answer).toHaveAccessibleName(`They may say: ${first.meaning} Play`);
  await next.click();
  await expect.poll(() => audio.started).toHaveLength(2);
  audio.finish();
  await expect.element(answer).toHaveAccessibleName(`They may say: ${second.meaning} Play`);
  await previous.click();
  await expect.element(answer).toHaveAccessibleName(`They may say: ${first.meaning} Play`);
});

test("a phrase without an answer keeps the row as it was", async () => {
  const { audio } = await openHome({ change: (card) => ({ ...card, replyVariants: [] }) });
  await hear(audio);
  await expect.element(page.getByText("1 of 5 done", { exact: true })).toBeVisible();
  await expect.element(sentence).toBeVisible();
  expect(answer.query()).toBeNull();
});

test("an answer that cannot load says so beside Play", async () => {
  const { audio } = await openHome();
  await hear(audio);
  await answer.click();
  await expect.poll(() => audio.started).toHaveLength(2);
  audio.fail(new ClipPlaybackError("clip"));
  await expect
    .element(page.getByRole("alert"))
    .toHaveTextContent("This clip didn't play. Check your connection and try again.");
  await answer.click();
  await expect.element(page.getByRole("alert")).not.toBeInTheDocument();
});

test.each([
  [1024, 768, 16],
  [1280, 660, 16],
  [1920, 1080, 16],
  [1280, 800, 24],
])(
  "at %ix%i with a font of %i px the longest answer keeps clear of all around it",
  async (width, height, font) => {
    await page.viewport(width, height);
    document.documentElement.style.fontSize = `${font}px`;
    const longest = frozenPack.phrases
      .flatMap(({ replyVariants }) => replyVariants)
      .toSorted((a, b) => widthOf(b) - widthOf(a))
      .slice(0, 1);
    const { audio } = await openHome({ change: (card) => ({ ...card, replyVariants: longest }) });
    await hear(audio);
    await expect.element(answer).toBeVisible();
    const main = page.getByRole("main").element();
    await settle(main);
    const strokes = [...main.querySelectorAll('[data-slot="tone-stroke"] path')];
    const lowest = Math.max(...strokes.map((stroke) => stroke.getBoundingClientRect().bottom));
    expect(boxOf(answer.element()).top).toBeGreaterThan(lowest);
    expect(boxOf(answer.element()).right).toBeLessThanOrEqual(boxOf(next.element()).right);
    const ways = way.query();
    expectNoOverlap([
      answer.element(),
      playPhrase.element(),
      next.element(),
      ...(ways ? [ways] : []),
    ]);
    expect(main.scrollWidth).toBeLessThanOrEqual(main.clientWidth);
  },
);

test("the answer can be read in the dark", async () => {
  document.documentElement.classList.add("dark");
  const { audio } = await openHome();
  await hear(audio);
  await expect.element(answer).toBeVisible();
  await settle(answer.element());
  expectReadable(answer.element());
});

interface HomeOf {
  local?: Map<string, string>;
  change?: (card: TopicPhrase) => TopicPhrase;
}

function openHome({
  local = new Map(),
  change = (card) => card,
}: HomeOf = {}): Promise<MountedApp> {
  const content: ContentCatalog = {
    ...frozenCatalog,
    hasSoundIntro: true,
    peekPhrase(id) {
      return change(phraseCard(id));
    },
  };
  return mountApp("/", { local, content });
}

/** Plays the phrase with Space and lets it come to its end. */
async function hear(audio: MountedApp["audio"]): Promise<void> {
  await expect.element(playPhrase).toBeVisible();
  await userEvent.keyboard(" ");
  await expect.poll(() => audio.started).toHaveLength(1);
  audio.setClipTime({ position: 0.5, length: 1 });
  await expect.element(playPhrase).toHaveAttribute("aria-pressed", "true");
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  audio.finish();
  await expect.element(playPhrase).toHaveAttribute("aria-pressed", "false");
}

function places() {
  const words = document.querySelector('[data-slot="tone-syllable-text"]');
  if (words === null) throw new Error("Home has no words");
  return [words, playPhrase.element(), next.element()].map(boxOf);
}

function replyOf(id: string) {
  const reply = phraseCard(id).replyVariants[0];
  if (reply === undefined) throw new Error(`${id} has no answer`);
  return reply;
}

function widthOf(reply: TopicPhrase["replyVariants"][number]): number {
  return reply.meaning.length + reply.lines.male.syllables.length * 5;
}

function saidAnswer(): string | null | undefined {
  return document.querySelector('[data-slot="said-answer"]')?.textContent;
}

function focus(element: Element): void {
  if (element instanceof HTMLElement) element.focus();
}
