import { createContentCatalog, libraryFrom, parseStudioPack } from "@streetthai/content";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { placesKey } from "../src/features/topics/places.ts";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { learnedToday } from "./home-source.ts";
import { boxOf, expectNoHorizontalOverflow } from "./screen-checks.ts";
import { topicLibrary } from "./topic-library.ts";
import { manySetsCatalog } from "./word-set-library.ts";

/** The small library, whose phrase "I'll take it to go, please" has the id of the call for help. */
const packs: unknown = JSON.parse(
  JSON.stringify(topicLibrary).replaceAll('"takeaway"', '"help-me"'),
);
const content = createContentCatalog(
  "internal",
  libraryFrom((Array.isArray(packs) ? packs : []).map(parseStudioPack)),
);
const warning = "Only for real danger";
const title = "I'll take it to go, please";

useAppPage("phrase-warning-lists-test", [360, 640]);

test.each([
  [360, 640],
  [320, 568],
])("at %i x %i the row of the Topic says it between title and strokes", async (width, height) => {
  await page.viewport(width, height);
  await mountApp("/topics/greetings", { content });
  const words = page.getByText(warning, { exact: true });
  await expect.element(words).toBeVisible();
  const row = words.element().closest('[data-slot="phrase-row"]');
  const strokes = row?.querySelector('[data-slot="tone-syllables"]');
  if (!strokes) throw new Error("the warning is in no row with strokes");
  expect(boxOf(words.element()).bottom).toBeLessThanOrEqual(boxOf(strokes).top);
  const play = page.getByRole("button", { name: `Play: ${title}. ${warning}.` });
  await expect.element(play).toBeInTheDocument();
  expect(page.getByRole("link", { name: `Open: ${title}. ${warning}.` }).elements()).toHaveLength(
    1,
  );
  expect(page.getByText(warning, { exact: true }).elements()).toHaveLength(1);
  expectNoHorizontalOverflow(page.getByRole("main").element());
});

test("Saved says it on a phone", async () => {
  await mountApp("/saved", { content, saved: ["help-me", "how-much"] });
  await expect.element(page.getByText(warning, { exact: true })).toBeVisible();
});

test("a found phrase says it beside its Topic", async () => {
  const { phrases, topics } = content;
  await mountApp("/phrases/words", { content: { ...manySetsCatalog, phrases, topics } });
  await page.getByRole("searchbox").fill("to go");
  await expect.element(page.getByText(`The Topic greetings. ${warning}`)).toBeVisible();
});

test("on a laptop the Topic, the list beside the phrase and Saved say it", async () => {
  await page.viewport(1280, 720);
  const opened = ["help-me"];
  const local = new Map([[placesKey, JSON.stringify({ opened, recent: opened })]]);
  const app = await mountApp("/topics/greetings", { content, local, saved: ["help-me"] });
  const row = page.getByRole("link", { name: `${title}. Done before. ${warning}.` });
  await expect.element(row).toBeVisible();
  expect(row.element().textContent).toContain(warning);
  await app.router.navigate({ to: "/phrases/$id", params: { id: "how-much" } });
  const beside = page.getByRole("link", { name: `${title}, done before, ${warning}` });
  await expect.element(beside).toBeVisible();
  await app.router.navigate({
    to: "/phrases/$id",
    params: { id: "help-me" },
    search: { list: "saved" },
  });
  await expect
    .element(page.getByRole("link", { name: `${title}, ${warning}, open` }))
    .toBeVisible();
});

test.each([
  [1280, 720],
  [1024, 640],
])(
  "Home says it at %i x %i, where the phrase plays, and nothing scrolls",
  async (width, height) => {
    await page.viewport(width, height);
    const opened = ["how-much"];
    const local = new Map([
      [placesKey, JSON.stringify({ opened, recent: opened })],
      learnedToday(opened),
    ]);
    await mountApp("/", { content, local });
    const heading = page.getByRole("heading", { level: 2, name: `${title}.` });
    const words = page.getByText(warning, { exact: true });
    await expect.element(words).toBeVisible();
    await expect.poll(() => syllables().length).toBeGreaterThan(0);
    const [strokes] = syllables();
    if (strokes === undefined) throw new Error("Home shows no Thai");
    expect(boxOf(words.element()).top).toBeGreaterThanOrEqual(boxOf(heading.element()).bottom);
    expect(boxOf(words.element()).bottom).toBeLessThanOrEqual(boxOf(strokes).top);
    const main = page.getByRole("main").element();
    expect(main.scrollHeight).toBeLessThanOrEqual(main.clientHeight);
  },
);

function syllables(): NodeListOf<Element> {
  return document.querySelectorAll('[data-slot="stage-syllable"]');
}
