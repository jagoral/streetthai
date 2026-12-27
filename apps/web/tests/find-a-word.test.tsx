import { createContentCatalog, type ContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { beforeEach, expect, onTestFinished, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { foodMemoryKey } from "../src/features/food/food-memory.ts";
import { notEverything } from "../src/features/food/dish-words.ts";
import { placesKey } from "../src/features/topics/places.ts";
import { WordField } from "../src/features/words/word-field.tsx";
import { mountApp, useAppPage, type AppSetup, type MountedApp } from "./app-harness.tsx";
import { daysAfter, learner } from "./billing-harness.ts";
import { frozenCatalog } from "./frozen-pack.ts";
import {
  boxOf,
  expectNoHorizontalOverflow,
  expectReadable,
  expectTargets,
  settle,
} from "./screen-checks.ts";
import {
  clipOf,
  manySetsCatalog,
  manyWholeSets,
  withLists,
  wordSetCatalog,
} from "./word-set-library.ts";
import { resetZoom, zoomText } from "./zoom-text.ts";

const withPass: AppSetup = {
  content: manySetsCatalog,
  signedInAs: learner,
  serve: (server) => server.passUntil(daysAfter(30)),
};

const wholeLibrary = createContentCatalog("internal", committedLibrary);

const { dishes: frozenDishes } = await frozenCatalog.loadLists();

const withDishes: ContentCatalog = {
  ...withLists(manySetsCatalog, { wordSets: manyWholeSets, dishes: frozenDishes }),
  getDish: frozenCatalog.getDish,
  listDishes: frozenCatalog.listDishes,
};

useAppPage("find-a-word-test", [390, 844]);

beforeEach(async () => {
  await resetZoom();
});

test("a word plays in place and says its set, and a second tap stops it", async () => {
  const { audio } = await open(withPass);
  await field().fill("co");
  const coconut = page.getByRole("button", { name: /^coconut, .*, Fruit$/ });
  await expect.element(coconut).toBeVisible();
  expect(headings()).toEqual(["Words", "Sets", "Topics"]);
  await expect.element(page.getByRole("status")).toHaveTextContent("2 words, 1 set, 1 topic");
  await expect.element(page.getByRole("link", { name: "Colours, 10 words" })).toBeVisible();
  await coconut.click();
  expect(audio.started).toEqual([clipOf("word-coconut")]);
  await expect.element(coconut).toHaveAttribute("aria-current", "true");
  await coconut.click();
  await expect.element(coconut).not.toHaveAttribute("aria-current");
});

test("a locked word shows no Thai and opens the Thailand Pass page", async () => {
  const loaded: string[] = [];
  const content: ContentCatalog = {
    ...manySetsCatalog,
    loadWordSet: (id) => {
      loaded.push(id);
      return manySetsCatalog.loadWordSet(id);
    },
  };
  const app = await open({ content });
  await field().fill("co");
  const coconut = page.getByRole("link", { name: "coconut, Fruit, locked" });
  await expect.element(coconut).toBeVisible();
  expect(document.querySelector('[data-slot^="tone-syllable"]')).toBeNull();
  expect(loaded).toEqual([]);
  await coconut.click();
  await expect.poll(app.address).toBe("/plans?set=fruits");
});

test("nothing found says so, and Clear and Escape bring the list back", async () => {
  await open(withPass);
  await field().fill("elephant");
  await expect
    .element(page.getByRole("status"))
    .toHaveTextContent(
      "Nothing found for “elephant”. Try another word. Dishes are found by name, such as Pad Thai, or by words such as soup and noodles, not by what is in them.",
    );
  expect(headings().length).toBeGreaterThan(1);
  await page.getByRole("button", { name: "Clear" }).click();
  await expect.element(field()).toHaveFocus();
  await expect.element(field()).toHaveValue("");
  expect(headings().length).toBeGreaterThan(1);
  await field().fill("elephant");
  await userEvent.keyboard("{Escape}");
  await expect.element(field()).toHaveValue("");
  await userEvent.keyboard("ma{Enter}");
  await expect.element(field()).not.toHaveFocus();
});

test.each([390, 1280])(
  "at %i px a dish opens from the search, and Back leads to what was looked for",
  async (width) => {
    await page.viewport(width, 844);
    const app = await open({ content: withDishes });
    await field().fill("khao soi");
    const dish = page.getByRole("link", { name: /^Khao soi, Northern coconut curry soup/ });
    await dish.click();
    await expect.poll(app.address).toBe("/food/khao-soi?list=words");
    await page.getByRole("link", { name: "Back to Words", exact: true }).click();
    await expect.element(field()).toHaveValue("khao soi");
    await expect.element(dish).toHaveFocus();
  },
);

test.each([
  ["over locked words", {}, ["How to order", "Words"]],
  ["under words that are open", withPass, ["Words", "How to order"]],
])("dishes stand %s", async (_where, setup, order) => {
  const dishes = frozenDishes.slice(0, 1).map((dish) => ({ ...dish, name: "Coconut" }));
  await open({ ...setup, content: withLists(withDishes, { wordSets: manyWholeSets, dishes }) });
  await field().fill("coconut");
  await expect.poll(headings).toEqual(order);
});

test("a food finds its word, and no dish that has it in its description", async () => {
  await open({ ...withPass, content: withDishes });
  await field().fill("coconut");
  await expect.poll(headings).toEqual(["Words"]);
  const howFound = page.getByText(
    "Dishes are found by name, such as Pad Thai, or by words such as soup and noodles, not by what is in them.",
  );
  await expect.element(ofFoods()).toBeVisible();
  await expect.element(page.getByText(notEverything, { exact: true })).toBeVisible();
  await expect.element(howFound).not.toBeInTheDocument();
  await field().fill("coconut curry");
  await expect
    .element(page.getByRole("status"))
    .toHaveTextContent(
      `Nothing found for “coconut curry”. Try another word. This search cannot tell you what is in a dish. It finds dishes by name, such as Pad Thai, or by words such as soup and noodles. ${notEverything}`,
    );
  await field().fill("curry");
  await expect.poll(headings).toEqual(["How to order"]);
  await expect.element(howFound).not.toBeInTheDocument();
  await field().fill("numbers");
  await expect.poll(headings).toEqual(["Sets"]);
  await expect.element(howFound).not.toBeInTheDocument();
  await field().fill("num");
  await expect.poll(headings).toEqual(["Sets"]);
  await expect.element(howFound).toBeVisible();
  const boxes = (heading: string, line = howFound) => ({
    line: boxOf(line.element()),
    heading: boxOf(page.getByRole("heading", { level: 2, name: heading }).element()),
  });
  const last = boxes("Sets");
  expect(last.line.top).toBeGreaterThan(last.heading.bottom);
  await field().fill("coconut");
  await expect.poll(headings).toEqual(["Words"]);
  const first = boxes("Words", ofFoods());
  expect(first.line.bottom, "a food has the line first").toBeLessThanOrEqual(first.heading.top);
  const main = page.getByRole("main").element();
  const colour = getComputedStyle(ofFoods().element()).color;
  expect(colour, "it is no grey print").toBe(getComputedStyle(main).color);
});

test("on a small phone with large text the line about allergies stands in full over the first dish", async () => {
  await page.viewport(320, 568);
  await open({ ...withPass, content: withDishes });
  await field().fill("curry");
  await expect.poll(headings).toEqual(["How to order"]);
  await zoomText(2);
  const main = page.getByRole("main").element();
  const line = page.getByText(notEverything).element();
  const dish = page.getByRole("link", { name: /curry/ }).first().element();
  expect(line.compareDocumentPosition(dish)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  expect(boxOf(line).bottom).toBeLessThanOrEqual(boxOf(dish).top);
  expectReadable(main);
  expectNoHorizontalOverflow(main);
});

test.each([390, 1280])(
  "at %i px a search for the menu leads to all dishes in Food, and coconut does not",
  async (width) => {
    await page.viewport(width, 844);
    const app = await open({ ...withPass, content: withDishes });
    const all = page.getByRole("link", { name: `All dishes, ${frozenDishes.length} in Food` });
    await field().fill("coconut");
    await expect.element(page.getByText("1 word", { exact: true })).toBeInTheDocument();
    await expect.element(all).not.toBeInTheDocument();
    await field().fill("menu");
    await expect.element(all).toBeVisible();
    expect(headings()[0]).toBe("Dishes");
    await expect.element(page.getByText("all dishes in Food", { exact: true })).toBeInTheDocument();
    await all.click();
    await expect.poll(app.address).toBe("/food");
  },
);

test.each([390, 1280])(
  "at %i px a taste leads to Food with that choice made, under the warning",
  async (width) => {
    await page.viewport(width, 844);
    const app = await open({ ...withPass, content: withDishes });
    await field().fill("not spicy");
    const row = page.getByRole("link", { name: /^Not spicy, \d+ dishes in Food$/ });
    await expect.element(row).toBeVisible();
    expect(headings()[0]).toBe("Dishes");
    const warning = page.getByText(notEverything, { exact: true });
    expect(boxOf(warning.element()).bottom).toBeLessThanOrEqual(boxOf(row.element()).top);
    await expect.element(page.getByText(/^Dishes are found by name/)).not.toBeInTheDocument();
    await row.click();
    await expect.poll(app.address).toBe("/food");
    await expect
      .element(page.getByRole("button", { name: "Not spicy" }))
      .toHaveAttribute("aria-pressed", "true");
    await expect
      .element(page.getByRole("heading", { level: 2, name: /^Not spicy: \d+ dishes$/ }))
      .toBeVisible();
  },
);

test.each([
  ["spicy food", /^Spicy, \d+ dishes in Food$/, ["spicy"]],
  ["menu", /^All dishes, \d+ in Food$/, []],
])(
  "for this visit the search for %s wins over the remembered taste, and does not change it",
  async (searched, name, pressed) => {
    const local = new Map([[foodMemoryKey, "not-spicy less-oil"]]);
    const app = await open({ ...withPass, content: withDishes, local });
    await field().fill(searched);
    await page.getByRole("link", { name }).click();
    await expect.poll(app.address).toBe("/food");
    await expect.poll(pressedTastes).toEqual(pressed);
    await expect.element(page.getByText(/^Where it fits, you ask for: less oil\./)).toBeVisible();
    expect(local.get(foodMemoryKey)).toBe("not-spicy less-oil");
  },
);

test("a food that finds a dish has the warning once, over the dish", async () => {
  const dishes = frozenDishes.slice(0, 1).map((dish) => ({ ...dish, name: "Coconut" }));
  await open({ ...withPass, content: withLists(withDishes, { wordSets: manyWholeSets, dishes }) });
  await field().fill("coconut");
  await expect.poll(headings).toEqual(["Words", "How to order"]);
  await expect.element(ofFoods()).toBeVisible();
  expect(page.getByText(notEverything).elements()).toHaveLength(1);
});

test("while the access is unknown a paid phrase that was found has no arrow", async () => {
  const { topics } = frozenCatalog;
  const phrases = frozenCatalog.phrases.map((phrase) => ({ ...phrase, access: "pass" as const }));
  const content = { ...manySetsCatalog, phrases, topics };
  await open({ content, signedInAs: learner, neverAnswers: true });
  await field().fill("spicy");
  await expect.poll(headings).toContain("Phrases");
  const row = page.getByRole("link", { name: /spicy/i }).first();
  expect(row.element().querySelector("svg")).toBeNull();
});

test("a food that finds only phrases says how dishes are found", async () => {
  const { phrases, topics } = frozenCatalog;
  await open({ content: { ...withDishes, phrases, topics } });
  await field().fill("fried egg");
  await expect.poll(headings).toEqual(["Phrases"]);
  await expect
    .element(
      page.getByText(
        "This search cannot tell you what is in a dish. It finds dishes by name, such as Pad Thai, or by words such as soup and noodles.",
      ),
    )
    .toBeVisible();
});

test("for “no” the phrase that says it stands over the words, also when they are open", async () => {
  const wordSets = manyWholeSets.map((set) => ({
    ...set,
    words: set.words.map((word) => ({ ...word, meaning: `${word.meaning} (not this)` })),
  }));
  const phrases = frozenCatalog.phrases
    .slice(0, 1)
    .map((phrase) => ({ ...phrase, id: "it-isnt", meaning: "No, not this." }));
  const { topics } = frozenCatalog;
  const library = withLists(manySetsCatalog, { wordSets, dishes: [] });
  await open({ ...withPass, content: { ...library, phrases, topics } });
  await field().fill("not");
  await expect.poll(headings).toEqual(["Words", "Phrases"]);
  await field().fill("no");
  await expect.poll(headings).toEqual(["Phrases", "Words"]);
});

test("what was looked for is still there on the way back from a set, and gone after Phrases", async () => {
  const app = await open(withPass);
  await field().fill("col");
  await page.getByRole("link", { name: "Colours, 10 words" }).click();
  await expect.element(page.getByRole("heading", { level: 1, name: "Colours" })).toBeVisible();
  await page.getByRole("link", { name: "Back to Words" }).click();
  await expect.element(field()).toHaveValue("col");
  await expect.element(page.getByRole("link", { name: "Colours, 10 words" })).toHaveFocus();
  await page.getByRole("link", { name: "Back to Phrases" }).click();
  await expect.poll(app.address).toBe("/phrases");
  await page.getByRole("link", { name: /^Words/ }).click();
  await expect.element(field()).toHaveValue("");
});

test("words that did not load lead to their set, and Try again brings their Thai", async () => {
  let isOffline = true;
  const content: ContentCatalog = {
    ...manySetsCatalog,
    loadWordSet: (id) =>
      isOffline ? Promise.reject(new Error("offline")) : manySetsCatalog.loadWordSet(id),
  };
  await open({ ...withPass, content });
  await field().fill("mango");
  await expect.element(page.getByText("The Thai words did not load.")).toBeVisible();
  await expect.element(page.getByRole("link", { name: "mango, Fruit" })).toBeVisible();
  isOffline = false;
  await page.getByRole("button", { name: "Try again" }).click();
  await expect.element(page.getByRole("button", { name: /^mango, má high tone, / })).toBeVisible();
  await expect.element(page.getByRole("heading", { level: 2, name: "Words" })).toHaveFocus();
});

test("letters typed before the app has started stay in the field", async () => {
  const container = document.createElement("div");
  document.body.append(container);
  container.innerHTML = renderToString(<LonelyField />);
  const input = container.querySelector("input");
  if (input === null) throw new Error("the page has no field");
  input.value = "coc";
  const root = hydrateRoot(container, <LonelyField />);
  onTestFinished(() => {
    root.unmount();
    container.remove();
  });
  await expect.element(page.getByText("looks for coc")).toBeVisible();
  expect(input.value).toBe("coc");
});

test("the browser's own Back to Phrases empties the field too", async () => {
  const app = await mountApp("/phrases", withPass);
  await page.getByRole("link", { name: /^Words/ }).click();
  await field().fill("col");
  app.router.history.back();
  await expect.poll(app.address).toBe("/phrases");
  await page.getByRole("link", { name: /^Words/ }).click();
  await expect.element(field()).toHaveValue("");
});

test("the line for a screen reader is there before the first letter", async () => {
  await open(withPass);
  const line = document.querySelector('[role="status"]');
  expect(line?.textContent).toBe("");
  await field().fill("co");
  await expect.poll(() => line?.textContent).toBe("2 words, 1 set, 1 topic");
  expect(line?.isConnected).toBe(true);
});

test("on the way back the Thai is there at once and the page has not moved", async () => {
  const app = await open(withPass);
  await field().fill("col");
  await expect.element(page.getByRole("button", { name: /^orange \(colour\)/ })).toBeVisible();
  const row = page.getByRole("link", { name: "Colours, 10 words" });
  const before = boxOf(row.element());
  await row.click();
  await expect.element(page.getByRole("heading", { level: 1, name: "Colours" })).toBeVisible();
  const waiting: number[] = [];
  const watch = new MutationObserver(() =>
    waiting.push(document.querySelectorAll('[data-slot="waiting-word-row"]').length),
  );
  watch.observe(document.body, { childList: true, subtree: true });
  onTestFinished(() => watch.disconnect());
  app.router.history.back();
  await expect.element(row).toHaveFocus();
  expect(Math.max(...waiting)).toBe(0);
  expect(boxOf(row.element())).toEqual(before);
});

test("only Thai that came late fades in, not a row that comes back with a letter less", async () => {
  await open(withPass);
  const orange = page.getByRole("button", { name: /^orange \(colour\)/ });
  await field().fill("co");
  await expect.element(orange).toBeVisible();
  expect(fadesIn(orange.element())).toBe(true);
  await field().fill("coc");
  await expect.element(orange).not.toBeInTheDocument();
  await field().fill("co");
  await expect.element(orange).toBeVisible();
  expect(fadesIn(orange.element())).toBe(false);
});

test("Back from a locked word gives the focus to it", async () => {
  const app = await open({ content: manySetsCatalog });
  await field().fill("coco");
  const coconut = page.getByRole("link", { name: "coconut, Fruit, locked" });
  await coconut.click();
  await expect.poll(app.address).toBe("/plans?set=fruits");
  app.router.history.back();
  await expect.element(coconut).toHaveFocus();
});

test("a tap on a found word puts the keyboard of a phone away", async () => {
  const { audio } = await open(withPass);
  await field().fill("mango");
  await page.getByRole("button", { name: /^mango,/ }).click();
  await expect.element(field()).not.toHaveFocus();
  expect(audio.started).toHaveLength(1);
});

const twoOfUs = "There are two of us, Greetings and small talk";

test("a phrase is found, opens large, and Back leads to what was looked for", async () => {
  const app = await open({ content: manySetsCatalog });
  await field().fill("two of");
  await expect.element(page.getByRole("status")).toHaveTextContent("1 phrase");
  expect(headings()).toEqual(["Phrases"]);
  await page.getByRole("link", { name: twoOfUs }).click();
  await expect.element(page.getByRole("button", { name: "Play your line" })).toBeVisible();
  expect(app.address()).toBe("/phrases/table-for-two?list=words");
  await expect.element(page.getByRole("link", { name: /^Next/ })).not.toBeInTheDocument();
  await page.getByRole("link", { name: "Back to Words" }).click();
  await expect.element(field()).toHaveValue("two of");
  await expect.element(page.getByRole("link", { name: twoOfUs })).toHaveFocus();
});

test("Done leads back to what was looked for too", async () => {
  const app = await open({ content: manySetsCatalog });
  await field().fill("two of");
  await page.getByRole("link", { name: twoOfUs }).click();
  await page.getByRole("link", { name: /^Done/ }).click();
  await expect.element(page.getByRole("link", { name: twoOfUs })).toHaveFocus();
  expect(app.address()).toBe("/phrases/words");
});

test("a phrase that was found does not move the Learner's place", async () => {
  const local = new Map([[placesKey, JSON.stringify({ opened: [], recent: [] })]]);
  await open({ content: manySetsCatalog, local });
  await field().fill("two of");
  await page.getByRole("link", { name: twoOfUs }).click();
  await expect.element(page.getByRole("button", { name: "Play your line" })).toBeVisible();
  expect(local.get(placesKey)).not.toContain("table-for-two");
});

test.each([
  [390, "/phrases"],
  [1280, "/phrases"],
  [390, "/phrases/words"],
])("at %i px a Thai word in Latin letters finds its phrase in %s", async (width, path) => {
  await page.viewport(width, 844);
  const app = await mountApp(path, { content: wholeLibrary });
  await field().fill("sawatdee krap");
  await expect.element(page.getByRole("status")).toHaveTextContent("1 phrase");
  expect(headings().slice(0, 1)).toEqual(["Phrases"]);
  expect(document.body.textContent).not.toMatch(/sawatdee/i);
  await page.getByRole("link", { name: /^Hello!, / }).click();
  await expect.poll(app.address).toMatch(/^\/phrases\/hello/);
});

test.each([
  [390, "/phrases"],
  [1280, "/phrases"],
])(
  "at %i px “tones” leads to How to read the sounds, and Back to the search",
  async (width, path) => {
    await page.viewport(width, 844);
    const app = await mountApp(path, { content: wholeLibrary });
    await field().fill("tones");
    const sounds = page.getByRole("link", { name: "How to read the sounds, 1 min" });
    await sounds.click();
    await expect.poll(app.address).toBe("/sounds");
    app.router.history.back();
    await expect.element(field()).toHaveValue("tones");
    await expect.element(sounds).toHaveFocus();
  },
);

test("a locked phrase says so, opens the Thailand Pass page, and Back gives the focus to it", async () => {
  const app = await open({ content: manySetsCatalog });
  await field().fill("mango best");
  const mango = page.getByRole("link", { name: /^I like mango best, .*, locked$/ });
  await mango.click();
  await expect.poll(app.address).toBe("/plans?phrase=like-mango-best&list=words");
  app.router.history.back();
  await expect.element(mango).toHaveFocus();
});

test("on a desktop the found row takes the focus back, also when the open set was found too", async () => {
  await page.viewport(1280, 800);
  const app = await open({ content: manySetsCatalog });
  await page.getByRole("link", { name: /^Fruit, \d+ words/ }).click();
  await expect.poll(app.address).toBe("/phrases/words/fruits");
  app.router.history.back();
  await field().fill("fru");
  await expect.element(page.getByRole("link", { name: /^Fruit, \d+ words/ })).toBeVisible();
  const orange = page.getByRole("link", { name: "orange (fruit), Fruit, locked" });
  await orange.click();
  await expect.poll(app.address).toBe("/plans?set=fruits");
  app.router.history.back();
  await expect.element(orange).toHaveFocus();
});

test("on a desktop the open set steps back while it is not a result, and is clear once it is one", async () => {
  await page.viewport(1280, 800);
  await open(withPass);
  expect(stageOpacity()).toBe(1);
  await field().fill("mango");
  await expect.poll(stageOpacity).toBe(0.5);
  await expect.element(page.getByText("Enter", { exact: true })).not.toBeVisible();
  await field().fill("elephant");
  await expect.poll(stageOpacity).toBe(1);
  await field().fill("colours");
  await expect.poll(stageOpacity).toBe(0.5);
  await page.getByRole("link", { name: /^Colours, 10 words/ }).click();
  await expect.element(page.getByRole("heading", { name: "Colours" }).first()).toBeVisible();
  await expect.poll(stageOpacity).toBe(1);
  await field().fill("mango");
  await expect.poll(stageOpacity).toBe(0.5);
  await field().fill("sky blue");
  await expect.poll(stageOpacity).toBe(1);
});

test("on a phone, Close of the Thailand Pass page leads back to the locked phrase", async () => {
  const app = await open({ content: manySetsCatalog });
  await field().fill("mango best");
  const mango = page.getByRole("link", { name: /^I like mango best, .*, locked$/ });
  await mango.click();
  await page.getByRole("button", { name: "Close" }).click();
  await expect.element(mango).toHaveFocus();
  expect(app.address()).toBe("/phrases/words");
});

test("the address of a found phrase leads back to Words after a reload", async () => {
  await mountApp("/phrases/table-for-two?list=words", { content: manySetsCatalog });
  await page.getByRole("link", { name: "Back to Words" }).click();
  await expect.element(field()).toHaveValue("");
});

test("an open phrase stands over locked words, and one line says what the lock means", async () => {
  const content: ContentCatalog = {
    ...manySetsCatalog,
    phrases: manySetsCatalog.phrases.map((phrase) =>
      phrase.id === "table-for-two" ? { ...phrase, meaning: "A mango for us." } : phrase,
    ),
  };
  await open({ content });
  const lock = page.getByText("Words and phrases with a lock need the paid Thailand Pass.");
  await field().fill("for us");
  await expect.element(page.getByRole("link", { name: /^A mango for us/ })).toBeVisible();
  await expect.element(lock).not.toBeInTheDocument();
  await field().fill("mango");
  await expect.element(lock).toBeVisible();
  expect(headings()).toEqual(["Phrases", "Words"]);
});

test("a set with the text in its name stands over a word that has it only in its explanation", async () => {
  await open(withPass);
  await field().fill("fruits");
  await expect.element(page.getByRole("status")).toHaveTextContent("1 word, 1 set, 1 topic");
  expect(headings()).toEqual(["Topics", "Sets", "Words"]);
});

test.each([
  [390, "/phrases"],
  [1280, "/phrases"],
  [390, "/phrases/words"],
  [1280, "/phrases/words"],
])(
  "at %i px a title in %s finds its Topic first, locked too, and Back leads to what was looked for",
  async (width, path) => {
    await page.viewport(width, 844);
    const app = await mountApp(path, { content: manySetsCatalog });
    await field().fill(" FRUIT ");
    const topic = page.getByRole("link", { name: /^Fruit, \d+ phrases?, locked$/ });
    await expect.element(topic).toBeVisible();
    expect(headings()[0]).toBe("Topics");
    await expect.element(page.getByText(/^Topics.* with a lock need/)).toBeVisible();
    await topic.click();
    await expect.poll(app.address).toBe("/topics/fruit");
    app.router.history.back();
    await expect.element(field()).toHaveValue(" FRUIT ");
    await expect.element(topic).toHaveFocus();
  },
);

test("with the Pass a Topic that was found has no lock, and Back on its page leads to the search", async () => {
  const app = await mountApp("/phrases", withPass);
  await field().fill("fruit");
  const topic = page.getByRole("link", { name: /^Fruit, \d+ phrases?$/ });
  await topic.click();
  await expect.poll(app.address).toBe("/topics/fruit");
  await page.getByRole("link", { name: "Back to Phrases" }).click();
  await expect.element(field()).toHaveValue("fruit");
  await expect.element(topic).toHaveFocus();
});

test("a Scene is found by its title and leads to its Topic", async () => {
  const [scene] = manySetsCatalog.topics.flatMap((topic) =>
    topic.id === "fruit" ? topic.scenes.map(({ title }) => ({ title, topic: topic.title })) : [],
  );
  if (scene === undefined) throw new Error("the Topic has no Scene");
  const app = await mountApp("/phrases", withPass);
  await field().fill(scene.title);
  await page.getByRole("link", { name: `${scene.title}, ${scene.topic}`, exact: true }).click();
  await expect.poll(app.address).toBe("/topics/fruit");
});

test("words stand first, then sets, then phrases", async () => {
  await open({ content: manySetsCatalog });
  await field().fill("mango");
  await expect.element(page.getByRole("status")).toHaveTextContent("2 words, 1 phrase");
  expect(headings()).toEqual(["Words", "Phrases"]);
});

test("on a desktop a found phrase plays beside its Topic, and Escape leads back to the search", async () => {
  await page.viewport(1280, 800);
  const { audio, address } = await open({ content: manySetsCatalog });
  await field().fill("two of");
  await userEvent.keyboard("{Enter}");
  const found = page.getByRole("link", { name: twoOfUs });
  await expect.element(found).toHaveFocus();
  await userEvent.keyboard("{Enter}");
  await expect.poll(address).toBe("/phrases/table-for-two?list=words");
  await expect.poll(() => audio.started).toHaveLength(1);
  await expect.element(page.getByRole("link", { name: "Back to Words" })).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await expect.poll(address).toBe("/phrases/words");
  await expect.element(field()).toHaveValue("two of");
  await expect.element(found).toHaveFocus();
});

test("with fewer than 20 sets there is no field", async () => {
  await mountApp("/phrases/words", { ...withPass, content: wordSetCatalog });
  await expect.element(page.getByRole("heading", { level: 1, name: "Words" })).toBeVisible();
  await expect.element(field()).not.toBeInTheDocument();
});

test.each([
  [390, 1],
  [360, 2],
])("at %i px and text times %i all fits and is large enough", async (width, zoom) => {
  await page.viewport(width, 844);
  await zoomText(zoom);
  await open(withPass);
  await field().fill("bl");
  await expect.element(page.getByRole("button", { name: /^dark blue/ })).toBeVisible();
  const main = page.getByRole("main").element();
  await settle(main);
  expectNoHorizontalOverflow(main);
  expectTargets(main);
  expectReadable(main);
});

test("on a desktop the list finds words beside the open set, and the arrows go through them", async () => {
  await page.viewport(1280, 800);
  const { audio, address } = await open(withPass);
  await field().click();
  await userEvent.keyboard("mang{ArrowDown}");
  const mango = page.getByRole("button", { name: /^mango,.*Fruit$/ });
  await expect.element(mango).toHaveFocus();
  expect(audio.started).toEqual([]);
  await userEvent.keyboard("{Enter}");
  expect(audio.started).toEqual([clipOf("word-mango")]);
  await userEvent.keyboard("{ArrowDown}");
  await expect.element(page.getByRole("button", { name: /^mangosteen,.*Fruit$/ })).toHaveFocus();
  await userEvent.keyboard("{ArrowUp}{ArrowUp}");
  await expect.element(field()).toHaveFocus();
  expect(audio.started).toHaveLength(1);
  expect(address()).toBe("/phrases/words");
  await userEvent.keyboard("{Escape}");
  await expect.element(field()).toHaveValue("");
  expect(address()).toBe("/phrases/words");
  await userEvent.keyboard("{Escape}{Escape}");
  await expect.poll(address).toBe("/phrases");
});

test("on a desktop a found word ends Play all, also during the Learner's turn", async () => {
  await page.viewport(1280, 800);
  const { audio, clock } = await open(withPass);
  await field().fill("mang");
  const mango = page.getByRole("button", { name: /^mango,.*Fruit$/ });
  await expect.element(mango).toBeVisible();
  await page.getByRole("button", { name: "Play all words" }).click();
  const release = clock.hold();
  audio.finish();
  await expect.poll(() => shownTurns()).toBe(1);
  await mango.click();
  await expect.element(page.getByRole("button", { name: "Play all words" })).toBeVisible();
  release();
  expect(audio.started.at(-1)).toBe(clipOf("word-mango"));
  await expect.element(mango).toHaveAttribute("aria-current", "true");
});

test("on a desktop Enter opens a found set, and Escape on a result leads back to the field", async () => {
  await page.viewport(1280, 800);
  const { audio, address } = await open(withPass);
  await field().fill("colours");
  const colours = page.getByRole("link", { name: /^Colours, 10 words/ });
  await expect.element(colours).toBeVisible();
  await userEvent.keyboard("{Enter}");
  await expect.element(colours).toHaveFocus();
  await userEvent.keyboard("{Escape}");
  await expect.element(field()).toHaveFocus();
  await expect.element(field()).toHaveValue("colours");
  await userEvent.keyboard("{Enter}{Enter}");
  await expect.poll(address).toBe("/phrases/words/colours");
  expect(audio.started).toEqual([]);
});

test("on a desktop the list is back at its place once the field is empty", async () => {
  await page.viewport(1280, 800);
  await open(withPass);
  const list = document.querySelector('[data-scroll-restoration-id="Words"]');
  if (list === null) throw new Error("there is no list");
  list.scrollTop = 300;
  await field().fill("c");
  expect(list.scrollTop).toBe(300);
  await field().fill("co");
  await expect.poll(() => list.scrollTop).toBe(0);
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => list.scrollTop).toBe(300);
});

test.each([390, 1280])("at %i px a row keeps its height when its Thai comes", async (width) => {
  await page.viewport(width, 844);
  const gate = Promise.withResolvers<void>();
  const content: ContentCatalog = {
    ...manySetsCatalog,
    loadWordSet: async (id) => {
      if (id === "fruits") await gate.promise;
      return manySetsCatalog.loadWordSet(id);
    },
  };
  const { clock } = await open({ ...withPass, content });
  clock.hold();
  await field().fill("mang");
  await expect.poll(() => heights("waiting-word-row")).toHaveLength(2);
  const before = heights("waiting-word-row");
  gate.resolve();
  await expect.element(page.getByRole("button", { name: /^mango,.*Fruit$/ })).toBeVisible();
  expect(foundHeights()).toEqual(before);
});

async function open(setup: AppSetup): Promise<MountedApp> {
  const app = await mountApp("/phrases/words", setup);
  await expect.element(field()).toBeVisible();
  return app;
}

/** The line that stands first when somebody looks for a food. */
function ofFoods() {
  return page.getByText(
    "This search cannot tell you what is in a dish. It finds dishes by name, such as Pad Thai, or by words such as soup and noodles.",
  );
}

function field() {
  return page.getByRole("searchbox", { name: "Find a word, phrase or dish" });
}

function stageOpacity(): number {
  const stage = document.querySelector("main")?.lastElementChild;
  if (!(stage instanceof HTMLElement)) throw new Error("there is no stage");
  return Number(getComputedStyle(stage).opacity);
}

function headings(): (string | null)[] {
  return [...document.querySelectorAll("main h2")]
    .filter((heading) => heading.checkVisibility())
    .map(({ textContent }) => textContent);
}

function shownTurns(): number {
  return [...document.querySelectorAll('[data-slot="your-turn"]')].filter(
    (line) => getComputedStyle(line).visibility === "visible",
  ).length;
}

function LonelyField() {
  const [text, setText] = useState("");
  return (
    <>
      <WordField text={text} onChange={setText} onEnter={noop} />
      <p>looks for {text}</p>
    </>
  );
}

function fadesIn(word: Element): boolean {
  const thai = word.closest("li")?.querySelector(".word-lanes-thai");
  return thai?.classList.contains("transition-opacity") === true;
}

function noop(): void {}

function heights(slot: string): number[] {
  return [...document.querySelectorAll(`[data-slot="${slot}"]`)].map((row) => boxOf(row).height);
}

function foundHeights(): number[] {
  return [...document.querySelectorAll('button[aria-label$=", Fruit"]')].map(
    (word) => boxOf(word.closest("li") ?? word).height,
  );
}

function pressedTastes(): readonly string[] {
  const pressed = document.querySelectorAll('[data-taste-choice][aria-pressed="true"]');
  return [...pressed].map((button) => button.textContent.replace("×", "").trim().toLowerCase());
}
