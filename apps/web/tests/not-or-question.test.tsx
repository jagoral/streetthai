import type { ContentCatalog } from "@streetthai/content";
import { notOrQuestion } from "@streetthai/content/not-or-question";
import { verbUsesOf } from "@streetthai/content/verb-lines";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import frozenLines from "../../../src/content/fixtures/not-or-question.json";
import { politeWordKey } from "../src/db/learner-voice-store.ts";
import { mountApp, useAppPage, type AppSetup, type MountedApp } from "./app-harness.tsx";
import { daysAfter, learner } from "./billing-harness.ts";
import { boxOf, expectNoOverlap, framesPassed } from "./screen-checks.ts";
import { catalogOf, wordSetPacks } from "./word-set-library.ts";
import { resetZoom, zoomText } from "./zoom-text.ts";

useAppPage("not-or-question-test", [390, 844]);

/** The two lines with their approved texts of 27 December 2026, under the words of a free Word Set. */
const usesOf = verbUsesOf(frozenLines, () => true);
const content: ContentCatalog = {
  ...catalogOf(
    wordSetPacks.map((pack) =>
      pack.id === "numbers" ? { ...pack, id: notOrQuestion.setId } : pack,
    ),
  ),
  getVerbUses: (id) => Promise.resolve(usesOf(id)),
};
const withoutLines: ContentCatalog = {
  ...content,
  getVerbUses: () => Promise.reject(new Error("offline")),
};
const card = '[data-slot="not-or-question"]';

test("a guest sees both words with their meanings, and only the two lines play", async () => {
  await open();
  const marked = [...document.querySelectorAll('[data-slot="marked-word"]')];
  expect(marked.map((one) => one.querySelector("p")?.textContent)).toEqual(["not", "yes or no?"]);
  const buttons = [...document.querySelectorAll(`${card} button`)];
  expect(buttons.map((one) => one.getAttribute("aria-label"))).toEqual([
    expect.stringContaining("Would you like a bag?"),
    expect.stringContaining("I don't want a bag."),
  ]);
  expect(document.querySelectorAll(`${card} a`)).toHaveLength(0);
});

test.each([
  ["krap", "male"],
  ["ka", "female"],
])(
  "with %s one tap plays a line once in that voice, and a second tap stops it",
  async (word, voice) => {
    const app = await open({ local: new Map([[politeWordKey, word]]) });
    await line("Would you like a bag?").click();
    expect(app.audio.started).toEqual([`/take-two-answer-2-${voice}.mp3`]);
    await line("I don't want a bag.").click();
    await expect.element(line("I don't want a bag.")).toHaveAttribute("aria-current");
    await line("I don't want a bag.").click();
    await expect.element(line("I don't want a bag.")).not.toHaveAttribute("aria-current");
    expect(app.audio.started).toEqual([`/take-two-answer-2-${voice}.mp3`, `/no-bag-${voice}.mp3`]);
  },
);

test("a line stops Play all words", async () => {
  await open();
  await page.getByRole("button", { name: "Play all words" }).click();
  await expect.element(page.getByRole("button", { name: /^Stop/ }).first()).toBeVisible();
  await line("I don't want a bag.").click();
  await expect.element(page.getByRole("button", { name: "Play all words" })).toBeVisible();
  await expect.element(line("I don't want a bag.")).toHaveAttribute("aria-current");
});

test.each([
  ["another Word Set", "fruits", content],
  ["a phone that could not load the lines", notOrQuestion.setId, withoutLines],
])("on the page of %s all words are there and the note is not", async (_page, id, catalog) => {
  const app = await mountApp(`/phrases/words/${id}`, {
    content: catalog,
    signedInAs: learner,
    serve: (server) => server.passUntil(daysAfter(30)),
  });
  await expect.element(page.getByRole("button", { name: "Play all words" }).first()).toBeVisible();
  await framesPassed();
  expect(app.address()).toBe(`/phrases/words/${id}`);
  expect(document.querySelectorAll(card)).toHaveLength(0);
});

test.each([
  [320, 640, 1],
  [320, 640, 2],
  [360, 740, 1],
  [390, 844, 1],
  [1024, 768, 1],
  [1440, 900, 1],
])(
  "at %i by %i px and text times %i nothing overlaps or leaves the note",
  async (width, height, zoom) => {
    await page.viewport(width, height);
    await (zoom === 1 ? resetZoom() : zoomText(zoom));
    await open();
    const box = boxOf(document.querySelector(card) ?? document.body);
    const parts = [
      ...document.querySelectorAll(`${card} :is(h2, h2 + p, [data-slot="marked-word"], .verb-use)`),
    ];
    expect(parts).toHaveLength(6);
    expectNoOverlap(parts);
    const inside = [
      ...document.querySelectorAll(`${card} :is(.verb-use-word, [data-slot="marked-word"] *)`),
    ];
    expect(Math.max(...inside.map((part) => boxOf(part).right))).toBeLessThanOrEqual(box.right);
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width);
    await resetZoom();
  },
);

function line(meaning: string) {
  return page.getByRole("button", { name: new RegExp(`^${RegExp.escape(meaning)}`) });
}

async function open(setup: AppSetup = {}): Promise<MountedApp> {
  const app = await mountApp(`/phrases/words/${notOrQuestion.setId}`, { content, ...setup });
  await expect.element(line("I don't want a bag.")).toBeVisible();
  await framesPassed();
  return app;
}
