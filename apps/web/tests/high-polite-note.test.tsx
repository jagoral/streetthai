import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { politeWordKey } from "../src/db/learner-voice-store.ts";
import { placeKey, talkedKey } from "../src/features/about-you/conversation-store.ts";
import { highPoliteNoteKey } from "../src/features/learner/high-polite-note.ts";

import { mountApp, useAppPage } from "./app-harness.tsx";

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

function woman(more: readonly (readonly [string, string])[] = []): Map<string, string> {
  return new Map([[politeWordKey, "ka"], ...more]);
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
