import type { ContentCatalog, TopicSummary } from "@streetthai/content";
import { beforeEach, describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import { mountApp, useAppPage, type AppSetup } from "./app-harness.tsx";
import { daysAfter, learner } from "./billing-harness.ts";
import {
  boxOf,
  expectNoHorizontalOverflow,
  expectNoOverlap,
  expectReadable,
  expectTargets,
  settle,
} from "./screen-checks.ts";
import { catalogOf, clipOf, wordSetCatalog, wordSetPacks } from "./word-set-library.ts";
import { resetZoom, zoomText } from "./zoom-text.ts";

const withPass: AppSetup = {
  signedInAs: learner,
  serve: (server) => server.passUntil(daysAfter(30)),
};

useAppPage("word-sets-test");

beforeEach(async () => {
  await resetZoom();
  await page.viewport(390, 844);
});

describe("the list of sets", () => {
  test("free sets stand first, the others have a lock and open too", async () => {
    const app = await open("/phrases/words");
    await expect.element(link("Fruit, 11 words, locked")).toBeVisible();
    expect(headings(2)).toEqual(["Free", "With the Thailand Pass"]);
    expect(rowNames()).toEqual([
      "Numbers, 14 words",
      "Fruit, 11 words, locked",
      "Colours, 10 words, locked",
      "Clock times, 9 words, locked",
    ]);
    await link("Fruit, 11 words, locked").click();
    await expect.element(heading("Fruit")).toBeVisible();
    expect(app.address()).toBe("/phrases/words/fruits");
  });

  test("with a Pass all sets are one list without headings and locks", async () => {
    await open("/phrases/words", withPass);
    await expect.element(link("Fruit, 11 words", true)).toBeVisible();
    expect(headings(2)).toEqual([]);
  });

  test("a build without sets has no such page", async () => {
    const app = await open("/phrases/words", {
      content: catalogOf(wordSetPacks.filter(({ wordSet }) => wordSet === undefined)),
    });
    await expect.poll(app.address).toBe("/phrases");
  });
});

describe("the ways in", () => {
  test("Home has a third shortcut, and Back leads Home again, also from a phrase", async () => {
    const app = await open("/");
    const words = link("Words", true);
    await words.click();
    await expect.element(heading("Words")).toBeVisible();
    await link("Numbers, 14 words").click();
    await page.getByRole("link", { name: /in a phrase/ }).click();
    await link("Back to Numbers").click();
    await link("Back to Words").click();
    await link("Back to Home").click();
    await expect.poll(app.address).toBe("/");
    await expect.element(words).toHaveFocus();
  });

  test("Back leads to the same place on Home when the text is large", async () => {
    await page.viewport(360, 640);
    await zoomText(1.3);
    await open("/");
    const words = link("Words", true);
    await expect.element(words).toBeVisible();
    words.element().scrollIntoView({ block: "center" });
    await expect.poll(() => window.scrollY).toBeGreaterThan(50);
    const place = window.scrollY;
    await words.click();
    await link("Back to Home").click();
    await expect.element(words).toBeInTheDocument();
    await expect.poll(() => Math.abs(window.scrollY - place)).toBeLessThan(2);
  });

  test("Phrases has a row with the number of sets, and Back leads there again", async () => {
    const app = await open("/phrases");
    const row = link("Words. 4 sets, 1 free", true);
    await row.click();
    await expect.poll(app.address).toBe("/phrases/words");
    await link("Back to Phrases").click();
    await expect.element(row).toHaveFocus();
  });

  test("a Topic shows its sets before its first Scene, and Back leads to the Topic, also from a phrase", async () => {
    await page.viewport(390, 640);
    const { id, title } = topicOf("numbers");
    const app = await open(`/topics/${id}`);
    const numbers = link("Numbers, 14 words", true);
    await expect.element(numbers).toBeVisible();
    expect(headings(2)[0]).toBe("Words");
    numbers.element().scrollIntoView({ block: "center" });
    await expect.poll(() => window.scrollY).toBeGreaterThan(20);
    const place = window.scrollY;
    await numbers.click();
    await page.getByRole("link", { name: /in a phrase/ }).click();
    await page.getByRole("link", { name: /They may say/ }).click();
    await link("Back to the phrase").click();
    await link("Back to Numbers").click();
    await link(`Back to ${title}`).click();
    await expect.poll(app.address).toBe(`/topics/${id}`);
    await expect.element(numbers).toHaveFocus();
    await expect.poll(() => Math.abs(window.scrollY - place)).toBeLessThan(2);
  });

  test.each([
    ["Fruit, 11 words, locked", {}],
    ["Fruit, 11 words", withPass],
  ])("in a paid Topic the set is called %s", async (name, setup) => {
    await open(`/topics/${topicOf("fruits").id}`, setup);
    await expect.element(link(name, true)).toBeVisible();
  });

  test("a Topic without sets, and an app without sets, show no way in", async () => {
    const setup = { content: catalogOf(wordSetPacks.filter(({ wordSet }) => !wordSet)) };
    const app = await open("/phrases", setup);
    await expect.element(link(topicOf("numbers").title).first()).toBeVisible();
    await expect.element(link("Words")).not.toBeInTheDocument();
    await app.router.navigate({ to: "/topics/$id", params: { id: topicOf("numbers").id } });
    await expect.element(heading(topicOf("numbers").title)).toBeVisible();
    expect(headings(2)).not.toContain("Words");
    await app.router.navigate({ to: "/" });
    await expect.element(link("Prices", true)).toBeVisible();
    await expect.element(link("Words")).not.toBeInTheDocument();
  });

  test("a set has its picture in the list, or the sign of Word Sets while it is not drawn", async () => {
    const packs = wordSetPacks.map((pack) =>
      pack.id === "colours" ? { ...pack, id: "not-drawn" } : pack,
    );
    await open("/phrases/words", { content: catalogOf(packs) });
    for (const [name, slot] of [
      ["Numbers, 14 words", "topic-picture"],
      ["Colours, 10 words, locked", "set-sign"],
    ] as const) {
      await expect.element(link(name)).toBeVisible();
      const slots = [...link(name).element().querySelectorAll("[data-slot]")].map((element) =>
        element.getAttribute("data-slot"),
      );
      expect(slots.filter((found) => found === "topic-picture" || found === "set-sign")).toEqual([
        slot,
      ]);
    }
  });
});

describe("one set", () => {
  test("a tap plays the word in the Learner's voice, and a second tap stops it", async () => {
    const { audio } = await open("/phrases/words/fruits", withPass);
    const mango = word("mango, high tone, falling tone");
    await mango.click();
    expect(audio.started).toEqual([clipOf("word-mango")]);
    await expect.element(mango).toHaveAttribute("aria-current", "true");
    await mango.click();
    await expect.element(mango).not.toHaveAttribute("aria-current");
    expect(audio.stops).toBe(1);
  });

  test("no ring waits on a word, and the row that plays moves nothing", async () => {
    const { audio } = await open("/phrases/words/fruits", withPass);
    const mango = word("mango, high tone, falling tone");
    await expect.element(mango).toBeVisible();
    const before = rowBoxes();
    await mango.click();
    await word("banana, falling tone").click();
    await expect.element(word("banana, falling tone")).toHaveAttribute("aria-current", "true");
    await expect.element(mango).not.toHaveAttribute("aria-current");
    const balls = [...document.querySelectorAll('[data-slot="ball"]')];
    expect(balls.map((ball) => ball.closest("li"))).toEqual([
      word("banana, falling tone").element().closest("li"),
    ]);
    expect(document.querySelector('[data-slot="ring"]')).toBeNull();
    expect(rowBoxes()).toEqual(before);
    expect(audio.started).toEqual([clipOf("word-mango"), clipOf("word-banana")]);
  });

  test("a clip that fails says so under its row, until another word plays", async () => {
    const { audio } = await open("/phrases/words/fruits", withPass);
    const banana = word("banana, falling tone");
    await banana.click();
    audio.fail(new ClipPlaybackError("offline"));
    const alert = page.getByRole("alert");
    await expect.element(alert).toBeVisible();
    await expect.element(banana).toHaveAccessibleDescription(/This clip didn't play/);
    expect(alert.element().closest("li")).toBe(banana.element().closest("li"));
    await word("mango, high tone, falling tone").click();
    await expect.element(alert).not.toBeInTheDocument();
  });

  test("the last row opens the phrase, and Back returns to the same place, also from its replies", async () => {
    const app = await open("/phrases/words/fruits", withPass);
    const last = page.getByRole("link", { name: /^Use “mango” in a phrase/ });
    await expect.element(last).toBeVisible();
    last.element().scrollIntoView({ block: "center" });
    await expect.poll(() => window.scrollY).toBeGreaterThan(200);
    const place = window.scrollY;
    await last.click();
    await expect.element(heading("I like mango best")).toBeVisible();
    await page.getByRole("link", { name: /They may say/ }).click();
    await page.getByRole("link", { name: "Back to the phrase" }).click();
    await page.getByRole("link", { name: "Back to Fruit" }).click();
    await expect.element(heading("Fruit")).toBeInTheDocument();
    expect(app.address()).toBe("/phrases/words/fruits");
    await expect.poll(() => Math.abs(window.scrollY - place)).toBeLessThan(2);
  });

  test("the way to the sounds names the letters of the set, and stays one name for a screen reader", async () => {
    const app = await open("/phrases/words/fruits", withPass);
    const sounds = page.getByRole("link", {
      name: "How to read ɛ and ɔ, how to read the sounds",
    });
    await sounds.click();
    await expect.poll(app.address).toBe("/sounds");
  });

  test("a colour has a rounded square with an edge beside its name, never a circle", async () => {
    await open("/phrases/words/colours", withPass);
    await expect.element(word(/^red,/)).toBeVisible();
    const found = [...document.querySelectorAll('[data-slot="swatch"]')];
    expect(found).toHaveLength(10);
    for (const swatch of found) {
      const { width, height } = boxOf(swatch);
      const { borderTopWidth, borderTopLeftRadius } = getComputedStyle(swatch);
      expect([width, height, borderTopWidth]).toEqual([32, 32, "1px"]);
      expect(Number.parseFloat(borderTopLeftRadius)).toBeLessThan(width / 2);
    }
    const note = page.getByText("sǐi", { exact: true }).first();
    await expect.element(note).toBeVisible();
  });

  test("a locked set shows its English words alone and leads to the Thailand Pass, with its name on top", async () => {
    const app = await open("/phrases/words/fruits");
    const pass = page.getByRole("link", { name: "See the Thailand Pass" });
    await expect.element(pass).toBeVisible();
    const main = page.getByRole("main").element();
    expect(main.querySelectorAll('[data-slot="text-word-row"]')).toHaveLength(11);
    expect(main.querySelector('[data-slot="tone-syllables"], li button')).toBeNull();
    expect(main.textContent).not.toMatch(/Use “mango”|Preview Audio/);
    expect(app.audio.loaded).toEqual([]);
    await pass.click();
    await expect.poll(app.address).toBe("/plans?set=fruits");
    await expect.element(page.getByText("Fruit", { exact: true }).first()).toBeVisible();
  });

  test("an unknown access shows the English words without a lock", async () => {
    await open("/phrases/words/fruits", { signedInAs: learner, neverAnswers: true });
    await expect.element(page.getByText("mangosteen")).toBeVisible();
    await expect.element(page.getByText("11 words", { exact: true })).toBeVisible();
    await expect
      .element(page.getByRole("link", { name: "See the Thailand Pass" }))
      .not.toBeInTheDocument();
  });

  test("while the Thai loads the English is there, and nothing moves when it comes", async () => {
    const gate = Promise.withResolvers<void>();
    const content: ContentCatalog = {
      ...wordSetCatalog,
      loadWordSet: async (id) => {
        await gate.promise;
        return wordSetCatalog.loadWordSet(id);
      },
    };
    const app = await open("/phrases/words", { ...withPass, content });
    const release = app.clock.hold();
    await link("Fruit, 11 words", true).click();
    release();
    app.clock.hold();
    await expect.element(page.getByRole("status")).toHaveTextContent("Loading the Thai words.");
    const before = tops("waiting-word-row");
    expect(before).toHaveLength(11);
    gate.resolve();
    await expect.element(word("mango, high tone, falling tone")).toBeVisible();
    await settle(page.getByRole("main").element());
    expect(tops("word-row")).toEqual(before);
  });

  test("a tap on a free set is answered at once, also when its Thai is slow", async () => {
    const content: ContentCatalog = { ...wordSetCatalog, loadWordSet: () => new Promise(() => {}) };
    const app = await open("/phrases/words", { content });
    const release = app.clock.hold();
    await link("Numbers, 14 words").click();
    release();
    app.clock.hold();
    await expect.element(heading("Numbers")).toBeVisible();
    await expect.element(page.getByRole("status")).toHaveTextContent("Loading the Thai words.");
  });

  test.each([
    ["numbers", "two, rising tone", {}],
    ["fruits", "mango, high tone, falling tone", withPass],
  ] as const)("when the Thai of %s did not load, Try again brings it", async (id, first, setup) => {
    let isOnline = false;
    const content: ContentCatalog = {
      ...wordSetCatalog,
      loadWordSet: async (name) => {
        if (!isOnline) throw new ClipPlaybackError("offline");
        return wordSetCatalog.loadWordSet(name);
      },
    };
    await open(`/phrases/words/${id}`, { ...setup, content });
    const status = page.getByRole("status");
    await expect
      .element(status)
      .toHaveTextContent("The Thai words did not load. Check your connection and try again.");
    isOnline = true;
    const again = page.getByRole("button", { name: "Try again" });
    again.element().focus();
    await userEvent.keyboard("{Enter}");
    await expect.element(word(first)).toBeVisible();
    expect(document.activeElement).toBe(status.element());
  });

  test("the keyboard goes from word to word and plays with Enter", async () => {
    const { audio } = await open("/phrases/words/fruits", withPass);
    const mango = word("mango, high tone, falling tone");
    await expect.element(mango).toBeVisible();
    mango.element().focus();
    await userEvent.keyboard("{Tab}{Enter}");
    expect(document.activeElement).toBe(word("banana, falling tone").element());
    expect(audio.started).toEqual([clipOf("word-banana")]);
  });
});

describe.each([
  ["fruits", 390, 1],
  ["times", 360, 1],
  ["colours", 360, 1],
  ["times", 360, 2],
  ["colours", 360, 2],
] as const)("%s at %s px and zoom %s", (id, width, zoom) => {
  test("nothing is cut or covers something else, and it can be read in both themes", async () => {
    await page.viewport(width, 740);
    await zoomText(zoom);
    await open(`/phrases/words/${id}`, withPass);
    await expect
      .poll(() => document.querySelectorAll('[data-slot="word-row"]').length)
      .toBeTruthy();
    const main = page.getByRole("main").element();
    await settle(main);
    expectNoHorizontalOverflow(main);
    expectTargets(main);
    expectReadable(main);
    for (const row of main.querySelectorAll('[data-slot="word-row"]')) {
      const [english, thai] = [...row.querySelectorAll(".word-lanes > div")];
      if (english === undefined || thai === undefined) throw new Error("a row without its words");
      expectNoOverlap([english, thai]);
      const isBeside = boxOf(english).top + 20 * zoom > boxOf(thai).top;
      expect(isBeside).toBe(zoom === 1);
    }
    document.documentElement.classList.add("dark");
    expectReadable(main);
  });
});

describe.each([
  ["/", 360, 1],
  ["/", 360, 2],
  ["/", 320, 2],
  ["/phrases", 360, 2],
  ["/phrases", 320, 2],
  ["/topics/greetings", 360, 2],
] as const)("the way in on %s at %s px and zoom %s", (path, width, zoom) => {
  test("nothing is cut, and it can be read in both themes", async () => {
    await page.viewport(width, 640);
    await zoomText(zoom);
    await open(path);
    await expect
      .element(link(path.startsWith("/topics") ? "Numbers" : "Words").first())
      .toBeVisible();
    const main = page.getByRole("main").element();
    await settle(main);
    expectNoHorizontalOverflow(main);
    expectTargets(main);
    expectReadable(main);
    document.documentElement.classList.add("dark");
    expectReadable(main);
  });
});

test("on a small phone Home shows all three shortcuts without scrolling", async () => {
  await page.viewport(360, 640);
  await open("/");
  await expect.element(link("Words", true)).toBeVisible();
  expect(document.documentElement.scrollHeight).toBeLessThanOrEqual(640);
});

test("the names of the sets stay whole words with text twice as large", async () => {
  await page.viewport(360, 740);
  await zoomText(2);
  await open("/phrases/words");
  const row = link("Numbers, 14 words");
  await expect.element(row).toBeVisible();
  const range = document.createRange();
  range.selectNodeContents(row.getByText("Numbers", { exact: true }).element());
  expect(range.getClientRects()).toHaveLength(1);
  const main = page.getByRole("main").element();
  expectNoHorizontalOverflow(main);
  expectTargets(main);
});

async function open(path: string, setup: AppSetup = {}) {
  return mountApp(path, { content: wordSetCatalog, ...setup });
}

/** The Topic that a Word Set belongs to. */
function topicOf(setId: string): TopicSummary {
  const { wordSets, topics } = wordSetCatalog;
  const set = wordSets.find(({ id }) => id === setId);
  const topic = topics.find(({ id }) => id === set?.topicId);
  if (topic === undefined) throw new Error(`no Topic has the Word Set ${setId}`);
  return topic;
}

function link(name: string, exact = false) {
  return page.getByRole("link", { name, exact });
}

function word(name: string | RegExp) {
  return page.getByRole("button", { name });
}

function heading(name: string) {
  return page.getByRole("heading", { level: 1, name });
}

function headings(level: number): string[] {
  return [...document.querySelectorAll(`h${level}`)].map(({ textContent }) => textContent ?? "");
}

function rowNames(): (string | null)[] {
  return [...document.querySelectorAll('[data-slot="set-row"] a')].map((row) =>
    row.getAttribute("aria-label"),
  );
}

function tops(slot: string): number[] {
  return [...document.querySelectorAll(`[data-slot="${slot}"]`)].map((row) =>
    Math.round(boxOf(row).top + window.scrollY),
  );
}

function rowBoxes(): number[][] {
  return [...document.querySelectorAll('[data-slot="word-row"], [data-tone]')].map((element) => {
    const { left, top, width, height } = boxOf(element);
    return [left, top + window.scrollY, width, height];
  });
}
