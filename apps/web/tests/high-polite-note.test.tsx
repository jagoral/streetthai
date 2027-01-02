import { createContentCatalog, type PhraseCard } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { politeWordKey } from "../src/db/learner-voice-store.ts";
import { placeKey, talkedKey } from "../src/features/conversation/conversation-store.ts";
import { highPoliteNoteKey } from "../src/features/learner/high-polite-note.ts";
import { metDaysKey } from "../src/features/old-lines/met-days.ts";
import { placesKey } from "../src/features/topics/places.ts";
import { mountApp, useAppPage, type MountedApp } from "./app-harness.tsx";
import { daysAfter } from "./billing-harness.ts";
import { courseUpTo } from "./home-source.ts";
import type { PageSize } from "./screen-checks.ts";
import { libraryIsThere } from "./library-there.ts";

/** Home loads the program of today late. A test doesn't wait for that. */
await Promise.all([
  libraryIsThere(),
  import("../src/features/old-lines/day-on-home.tsx"),
  import("../src/features/old-lines/old-phrase-stage.tsx"),
]);

const phone: PageSize = [390, 844];
const small: PageSize = [320, 568];
const laptop: PageSize = [1280, 800];
const content = createContentCatalog("internal", committedLibrary);
const inQuestion = "In a question, kâ becomes ká.";
const asksName = "/phrases/whats-your-name";

useAppPage("high-polite-note", phone);

test.each([
  ["a phone", phone],
  ["a small phone", small],
  ["a laptop", laptop],
])(
  "on %s the first phrase that ends in ká says why, on one line, and the next one does not",
  async (_, size) => {
    await page.viewport(...size);
    const local = woman();
    const { router } = await mountApp(asksName, { content, local });
    await expect.poll(shown).toEqual([inQuestion]);
    expect(note()?.getBoundingClientRect().height).toBeLessThan(30);
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(innerWidth);
    await expect.poll(() => local.has(highPoliteNoteKey)).toBe(true);

    await router.navigate({ to: "/phrases/$id", params: { id: "and-you" } });
    await heading("And you?");
    expect(shown()).toEqual([]);
    await router.navigate({ to: "/phrases/$id", params: { id: "whats-your-name" } });
    await heading("What's your name?");
    await expect.poll(shown).toEqual([inQuestion]);
  },
);

test("on a very short phone the note about names leaves its room, so that nothing scrolls, and comes back", async () => {
  await page.viewport(...small);
  const { close } = await mountApp(asksName, { content, local: woman() });
  await expect.poll(shown).toEqual([inQuestion]);
  const goodToKnow = page.getByRole("button", { name: /^Good to know/ });
  await expect.element(goodToKnow).not.toBeInTheDocument();
  await expect.poll(scrolls).toBe(0);
  await close();
  await mountApp(asksName, { content, local: woman([[highPoliteNoteKey, "told"]]) });
  await expect.element(goodToKnow).toBeVisible();
  await expect.poll(scrolls).toBe(0);
});

test.each<PageSize>([
  [1200, 640],
  [1280, 720],
])("in a low laptop window of %i x %i the note about names stands beside it", async (...size) => {
  await page.viewport(...size);
  await mountApp(asksName, { content, local: woman() });
  await expect.poll(shown).toEqual([inQuestion]);
  const goodToKnow = page.getByRole("button", { name: /^Good to know/ });
  await expect.element(goodToKnow).toBeVisible();
  const [why, names] = [note(), goodToKnow.element()].map((one) => one?.getBoundingClientRect());
  expect(names?.left).toBeGreaterThan(why?.right ?? Infinity);
  expect(names?.top).toBeLessThan(why?.bottom ?? 0);
});

test("it does not come back when the app opens again", async () => {
  await mountApp(asksName, { content, local: woman([[highPoliteNoteKey, "told"]]) });
  await heading("What's your name?");
  expect(shown()).toEqual([]);
});

test("a phrase that ends in kâ says nothing and leaves it for later", async () => {
  const local = woman();
  await mountApp("/phrases/thank-you", { content, local });
  await heading("Thank you");
  expect([shown(), local.has(highPoliteNoteKey)]).toEqual([[], false]);
});

test("after ná it says so", async () => {
  await mountApp("/phrases/im-off-see-you", { content, local: woman() });
  await expect.poll(shown).toEqual(["After ná, kâ becomes ká."]);
});

test("somebody who says kráp does not see it", async () => {
  const local = new Map([[politeWordKey, "krap"]]);
  await mountApp(asksName, { content, local });
  await heading("What's your name?");
  expect([shown(), local.has(highPoliteNoteKey)]).toEqual([[], false]);
});

test.each([
  ["said all lines to Bee", talkedKey, "lines", []],
  ["left the talk after the question", placeKey, "learn name", []],
  ["left the talk before the question", placeKey, "learn own-name", [inQuestion]],
])("whoever %s sees it only where the talk did not say it", async (_, key, place, expected) => {
  await mountApp(asksName, { content, local: woman([[key, place]]) });
  await heading("What's your name?");
  await expect.poll(shown).toEqual(expected);
});

test.each([
  ["a phone", phone, "/earlier", "Play your line"],
  ["a laptop", laptop, "/", "Play: What's your name?"],
])("on %s an old phrase says it once its words are there", async (_, size, path, play) => {
  await page.viewport(...size);
  const last = daysAfter(-1).toISOString().slice(0, 10);
  const id = "whats-your-name";
  const local = woman([
    [placesKey, JSON.stringify({ opened: [id], recent: [id] })],
    [metDaysKey, JSON.stringify({ last, lines: [[id, { days: 1, last }]] })],
  ]);
  const app = await mountApp(path, { content, local });
  await heading("What's your name?");
  await expect.element(page.getByText("Say it aloud in Thai, then press Play.")).toBeVisible();
  expect([shown(), local.has(highPoliteNoteKey)]).toEqual([[], false]);
  await playAloud(app, play);
  await expect.poll(shown).toEqual([inQuestion]);
  expect(local.has(highPoliteNoteKey)).toBe(true);
});

test("on Home of a laptop it stands over the player until the answer comes", async () => {
  await page.viewport(...laptop);
  const first = await firstInHighTone();
  const opened = courseUpTo(content, first.id).filter((id) => id !== first.id);
  const last = daysAfter(0).toISOString().slice(0, 10);
  const local = woman([
    [placesKey, JSON.stringify({ opened, recent: opened })],
    [metDaysKey, JSON.stringify({ last, lines: opened.map((id) => [id, { days: 1, last }]) })],
  ]);
  await mountApp("/", { content, local });
  await heading(first.meaning);
  await expect.poll(shown).toEqual([inQuestion]);
  await expect.element(page.getByText(/^Each line shows/)).not.toBeInTheDocument();
});

/** The first phrase of the course that a woman ends in ká, wherever it stands. */
async function firstInHighTone(): Promise<PhraseCard> {
  for (const { id } of content.phrases) {
    const card = await content.getPhrase(id);
    if (card?.lines.female.syllables.at(-1)?.soundSpelling === "ká") return card;
  }
  throw new Error("no phrase of the course ends in ká");
}

function scrolls(): number {
  return document.documentElement.scrollHeight - innerHeight;
}

function woman(more: readonly (readonly [string, string])[] = []): Map<string, string> {
  return new Map([[politeWordKey, "ka"], ...more]);
}

async function playAloud({ audio }: MountedApp, name: string): Promise<void> {
  await page.getByRole("button", { name }).click();
  await expect.poll(() => audio.started.length).toBeGreaterThan(0);
}

async function heading(name: string): Promise<void> {
  await expect
    .poll(() => [...document.querySelectorAll("main :is(h1, h2)")].filter(isHere).map(textOf))
    .toContainEqual(expect.stringMatching(new RegExp(`^${name.replace("?", "\\?")}\\.?$`)));
}

/** The sentences about ká that somebody can see now. */
function shown(): readonly string[] {
  return notes().map(textOf);
}

function note(): Element | undefined {
  return notes()[0];
}

function notes(): readonly Element[] {
  return [...document.querySelectorAll("main :is(p, span)")].filter(
    (one) => one.childElementCount === 0 && textOf(one).endsWith("becomes ká.") && isHere(one),
  );
}

function isHere(one: Element): boolean {
  return (
    one.closest("[inert], [aria-hidden=true]") === null &&
    one.checkVisibility({ visibilityProperty: true })
  );
}

function textOf({ textContent }: Element): string {
  return textContent.trim();
}
