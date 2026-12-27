import type { ContentCatalog } from "@streetthai/content";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import { mountApp, useAppPage, type AppSetup, type MountedApp } from "./app-harness.tsx";
import { daysAfter, learner } from "./billing-harness.ts";
import { buildUpCatalog } from "./build-up-library.ts";
import { boxOf, expectNoOverlap, expectReadable, settle } from "./screen-checks.ts";
import {
  catalogOf,
  clipOf,
  wholeSets,
  withLists,
  wordSetCatalog,
  wordSetPacks,
} from "./word-set-library.ts";

const withPass: AppSetup = {
  signedInAs: learner,
  serve: (server) => server.passUntil(daysAfter(30)),
};

useAppPage("words-desktop-test", [1280, 800]);

test("Words opens the first set beside all others, and a click opens another at its own address", async () => {
  const app = await open("/phrases/words");
  await expect.element(heading("Numbers")).toBeVisible();
  await expect.element(link("Fruit, 11 words, locked")).toBeVisible();
  await expect.element(link("Numbers, 14 words, open")).toHaveAttribute("aria-current", "true");
  await link("Fruit, 11 words, locked").click();
  await expect.element(heading("Fruit")).toBeVisible();
  expect(app.address()).toBe("/phrases/words/fruits");
  await expect.element(link("Fruit, 11 words, locked, open")).toHaveFocus();
});

test("Up and Down in the list go from set to set in silence and add no step to Back", async () => {
  const app = await open("/phrases", withPass);
  await link("Words. 4 sets").click();
  await expect.element(link("Numbers, 14 words, open")).toHaveFocus();
  await userEvent.keyboard("{ArrowDown}{ArrowDown}");
  await expect.poll(app.address).toBe("/phrases/words/fruits");
  await expect.element(link("Fruit, 11 words, open")).toHaveFocus();
  expect(app.audio.started).toEqual([]);
  app.router.history.back();
  await expect.poll(app.address).toBe("/phrases");
});

test("Enter on the row of another set opens that set, and plays nothing", async () => {
  const app = await open("/phrases/words/numbers");
  await expect.element(button("Play all words")).toBeVisible();
  const row = link("Fruit, 11 words, locked").element();
  if (row instanceof HTMLElement) row.focus();
  await userEvent.keyboard("{Enter}");
  await expect.poll(app.address).toBe("/phrases/words/fruits");
  await expect.element(link("Fruit, 11 words, locked, open")).toHaveFocus();
  expect(app.audio.started).toEqual([]);
});

test.each(["Escape", "the arrow"])("%s leads back to Phrases and to its row", async (way) => {
  const app = await open("/phrases");
  await link("Words. 4 sets, 1 free").click();
  await expect.element(heading("Numbers")).toBeVisible();
  if (way === "Escape") await userEvent.keyboard("{Escape}");
  else await link("Back to Phrases").click();
  await expect.poll(app.address).toBe("/phrases");
  await expect.element(link("Words. 4 sets, 1 free")).toHaveFocus();
});

test("a Topic has its sets after its Scenes, and Back leads to the Topic, also from the phrase", async () => {
  const { id, title } = topicOf("numbers");
  const app = await open(`/topics/${id}`);
  const numbers = link("Numbers, 14 words");
  await expect.element(numbers).toBeVisible();
  expect(headings(3).at(-1)).toBe("Words");
  await numbers.click();
  await closingRow().click();
  await expect.element(link("Back to Numbers")).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await expect.element(closingRow()).toHaveFocus();
  await link(`Back to ${title}`).click();
  await expect.poll(app.address).toBe(`/topics/${id}`);
  await expect.element(numbers).toHaveFocus();
});

test.each([1280, 1440])(
  "at %i px no title of a Topic stands higher than its first Scene, and no two boxes touch",
  async (width) => {
    await page.viewport(width, 900);
    const [first, second] = buildUpCatalog.topics.flatMap(({ scenes }) => scenes);
    const topic = buildUpCatalog.topics.find(({ id }) => id === "first-days");
    if (topic === undefined || first === undefined || second === undefined) {
      throw new Error("the fixture has too few Scenes");
    }
    const content: ContentCatalog = {
      ...buildUpCatalog,
      topics: [{ ...topic, scenes: [first, second] }],
      wordSets: wordSetCatalog.wordSets.map((set) => ({ ...set, topicId: topic.id })),
    };
    await open("/topics/first-days", { content });
    await expect.element(link("Numbers, 14 words")).toBeVisible();
    expect(headings(3)).toEqual([first.title, second.title, "Words"]);
    const tops = page
      .getByRole("heading", { level: 3 })
      .elements()
      .map((title) => boxOf(title).top);
    expect(tops[1], "both Scenes start at one height").toBe(tops[0]);
    expect(Math.min(...tops)).toBe(tops[0]);
    const boxes = [...document.querySelectorAll('[data-slot="build-up-row"] a')].map(boxOf);
    const [left, right] = [boxes[0], boxes.at(-1)];
    if (left === undefined || right === undefined) throw new Error("the page has no boxes");
    expect(right.left - left.right).toBeGreaterThanOrEqual(12);
  },
);

test("where the sets of a Topic stand under its Scenes, its head leads down to them", async () => {
  await page.viewport(1280, 500);
  await open(`/topics/${topicOf("numbers").id}`);
  const words = page.getByRole("heading", { level: 3, name: "Words" });
  await expect.element(words).not.toBeInViewport();
  await page.getByRole("button", { name: /^\d+ word sets?$/ }).click();
  await expect.element(words).toBeInViewport({ ratio: 1 });
  await expect.element(words).toHaveFocus();
});

test("an app without sets shows no way in", async () => {
  const content = catalogOf(wordSetPacks.filter(({ wordSet }) => wordSet === undefined));
  await open(`/topics/${topicOf("numbers").id}`, { content });
  await expect.element(heading(topicOf("numbers").title)).toBeVisible();
  await expect.element(page.getByRole("link", { name: /^Words/ })).not.toBeInTheDocument();
  expect(headings(3)).not.toContain("Words");
});

test("the words read down and then across, and twelve of them fit without a scroll", async () => {
  await openFruit();
  const [mango, banana] = [rowOf("mango"), rowOf("banana")];
  const mangosteen = rowOf("mangosteen");
  expect(boxOf(banana).left).toBe(boxOf(mango).left);
  expect(boxOf(banana).top - boxOf(mango).top).toBe(86);
  expect(boxOf(mangosteen).top).toBe(boxOf(mango).top);
  expect(boxOf(mangosteen).left).toBeGreaterThan(boxOf(mango).right);
  const { scrollHeight, clientHeight } = stage();
  expect(scrollHeight).toBe(clientHeight);
});

test("two words that belong together stay in one column", async () => {
  const set = wholeSets.find(({ id }) => id === "fruits");
  if (set === undefined) throw new Error("the library has no Fruit");
  const pairs = { ...set, id: "opposites", title: "Opposites", words: set.words.slice(0, 10) };
  const content = withLists(wordSetCatalog, { wordSets: [...wholeSets, pairs], dishes: [] });
  await open("/phrases/words/opposites", { content });
  await expect.element(heading("Opposites")).toBeVisible();
  const lefts = [...document.querySelectorAll('[data-slot="text-word-row"]')].map(
    (row) => boxOf(row).left,
  );
  expect(lefts).toHaveLength(10);
  const perColumn = lefts.filter((left) => left === lefts[0]).length;
  expect(perColumn).toBe(6);
});

test.each([
  [1024, 950],
  [1280, 950],
  [1280, 800],
])(
  "at %i x %i the way to the sounds is one line, clear of the line over it",
  async (width, height) => {
    await page.viewport(width, height);
    await open("/phrases/words/numbers");
    const hint = page.getByText(/a word to hear it/);
    await expect.element(hint).toBeVisible();
    const words = page.getByRole("link", { name: /^How to read / }).element().firstElementChild;
    if (words === null) throw new Error("the link has no words");
    expect(boxOf(words).height).toBeLessThan(30);
    expect(boxOf(words).top - boxOf(hint.element()).bottom).toBeGreaterThan(4);
  },
);

test("the words stand in one column until 1240 px", async () => {
  await page.viewport(1239, 800);
  await openFruit();
  await expect.poll(hasTwoColumns).toBe(false);
  await page.viewport(1240, 800);
  await expect.poll(hasTwoColumns).toBe(true);
});

test("the title and the button stay while more words scroll between them", async () => {
  await open("/phrases/words/numbers");
  await expect.element(button("Play all words")).toBeVisible();
  const [title, act] = [
    boxOf(heading("Numbers").element()),
    boxOf(button("Play all words").element()),
  ];
  stage().scrollTop = 60;
  await settle(stage());
  expect(stage().scrollTop).toBeGreaterThan(20);
  expect(boxOf(heading("Numbers").element())).toEqual(title);
  expect(boxOf(button("Play all words").element())).toEqual(act);
  expect(boxOf(closingRow().element()).bottom).toBeLessThan(window.innerHeight);
});

test.each(["/phrases/words/numbers", "topic"])(
  "on %s nothing shows beside the bar that covers the rows",
  async (path) => {
    const { id } = topicOf("numbers");
    await open(path === "topic" ? `/topics/${id}` : path);
    await expect
      .element(heading(path === "topic" ? topicOf("numbers").title : "Numbers"))
      .toBeVisible();
    const foot = document.querySelector('[data-slot="screen-footer"]');
    if (foot === null) throw new Error("the stage has no bar");
    const { left, top } = boxOf(foot);
    expect(foot.contains(document.elementFromPoint(left - 12, top + 2))).toBe(true);
  },
);

test("Enter is Play all and then Stop, with the focus on the button", async () => {
  const { audio } = await openFruit();
  await userEvent.keyboard("{Enter}");
  await expect.element(button("Stop")).toHaveFocus();
  expect(audio.started).toEqual([clipOf("word-mango")]);
  await userEvent.keyboard("{Enter}");
  await expect.element(button("Play all words")).toHaveFocus();
  expect(audio.stops).toBe(1);
});

test("Down and Up start at the first and the last word, move the focus and play", async () => {
  const { audio } = await openFruit();
  await userEvent.keyboard("{ArrowDown}");
  await expect.element(word(/^mango,/)).toHaveFocus();
  await userEvent.keyboard("{ArrowDown}");
  await expect.element(word(/^banana/)).toHaveFocus();
  await userEvent.keyboard("{ArrowUp}{ArrowUp}");
  await expect.element(word(/^mango,/)).toHaveFocus();
  expect(audio.started).toEqual(["mango", "banana", "mango"].map((id) => clipOf(`word-${id}`)));
  await userEvent.keyboard(" ");
  await expect.poll(marked).toEqual([]);
  await userEvent.keyboard("{Enter}");
  expect(audio.started).toHaveLength(4);
});

test("Up starts at the last word", async () => {
  await openFruit();
  await userEvent.keyboard("{ArrowUp}");
  await expect.element(word(/^orange/)).toHaveFocus();
});

test("a held key moves on in silence, and the word it lands on plays", async () => {
  const { audio } = await openFruit();
  await userEvent.keyboard("{ArrowDown>4}");
  await expect.element(word(/^watermelon/)).toHaveFocus();
  expect(audio.started).toEqual([clipOf("word-mango")]);
  await userEvent.keyboard("{/ArrowDown}");
  await expect.poll(() => audio.started.at(-1)).toBe(clipOf("word-watermelon"));
  expect(audio.started).toHaveLength(2);
});

test("during Play all the arrows choose the word it goes on from, and Stop keeps the focus", async () => {
  const { audio } = await openFruit();
  await userEvent.keyboard("{Enter}");
  await userEvent.keyboard("{ArrowDown}{ArrowDown}");
  await expect.poll(() => audio.started.at(-1)).toBe(clipOf("word-pineapple"));
  await expect.element(button("Stop")).toHaveFocus();
  audio.finish();
  await expect.poll(() => audio.started.at(-1)).toBe(clipOf("word-watermelon"));
});

test("a click on a word leaves Enter to Play all, and Down goes on from that word", async () => {
  const { audio } = await open("/phrases/words", withPass);
  await link("Fruit, 11 words").click();
  await word(/^pineapple/).click();
  expect(marked()).toEqual(["pineapple, sàp low tone, bpà low tone, rót high tone"]);
  await userEvent.keyboard("{ArrowDown}");
  await expect.element(word(/^watermelon/)).toHaveFocus();
  await word(/^mango,/).click();
  await expect.element(word(/^watermelon/)).toHaveFocus();
  expect(audio.started).toHaveLength(3);
});

test("Down goes on from the word that had the focus or was clicked last", async () => {
  const { audio } = await openFruit();
  await userEvent.keyboard("{ArrowDown}");
  await word(/^banana/).click();
  await userEvent.keyboard("{ArrowDown}");
  await expect.element(word(/^pineapple/)).toHaveFocus();
  expect(audio.started.at(-1)).toBe(clipOf("word-pineapple"));
  await expect.poll(marked).toEqual([word(/^pineapple/).element().ariaLabel]);
});

test("after all words have played, Down starts at the first word again", async () => {
  const { audio } = await openFruit();
  await button("Play all words").click();
  await word(/^orange/).click();
  audio.finish();
  await expect.element(button("Play all words")).toBeVisible();
  await userEvent.keyboard("{ArrowDown}");
  await expect.element(word(/^mango,/)).toHaveFocus();
  expect(audio.started.at(-1)).toBe(clipOf("word-mango"));
});

test("an arrow during Play all brings the focus back to Stop", async () => {
  await openFruit();
  await userEvent.keyboard("{Enter}");
  word(/^banana/)
    .element()
    .focus();
  await userEvent.keyboard("{ArrowDown}");
  await expect.element(button("Stop")).toHaveFocus();
  await expect.poll(marked).toEqual([word(/^pineapple/).element().ariaLabel]);
});

test("a held key during Play all moves the mark in silence, and the word it lands on plays", async () => {
  const { audio } = await openFruit();
  await userEvent.keyboard("{Enter}");
  await userEvent.keyboard("{ArrowDown>4}");
  await expect.poll(marked).toEqual([word(/^coconut/).element().ariaLabel]);
  expect(audio.started).toHaveLength(2);
  await userEvent.keyboard("{/ArrowDown}");
  await expect.poll(() => audio.started.at(-1)).toBe(clipOf("word-coconut"));
  expect(audio.started).toHaveLength(3);
});

test("holding Enter starts Play all once", async () => {
  const { audio } = await openFruit();
  await userEvent.keyboard("{Enter>5/}");
  await expect.element(button("Stop")).toHaveFocus();
  expect(audio.started).toHaveLength(1);
  expect(audio.stops).toBe(0);
});

test.each([700, 900])(
  "%i px high, an arrow during Play all keeps the word in sight, and the list follows on",
  async (height) => {
    await page.viewport(1100, height);
    const { audio } = await open("/phrases/words/numbers");
    await expect.element(button("Play all words")).toBeVisible();
    await userEvent.keyboard("{Enter}{ArrowDown}");
    for (let more = 0; more < 8; more += 1) {
      const heard = audio.started.length;
      audio.finish();
      await expect.poll(() => audio.started).toHaveLength(heard + 1);
    }
    await expect.poll(marked).toEqual([word(/^nine,/).element().ariaLabel]);
    expectClear("nine");
    for (const name of ["eight", "seven", "six", "five", "four"]) {
      await userEvent.keyboard("{ArrowUp}");
      await expect.poll(marked).toEqual([word(new RegExp(`^${name},`)).element().ariaLabel]);
      expectClear(name);
    }
  },
);

test("in a low window Play all keeps the word in sight between the title and the button", async () => {
  await page.viewport(1280, 700);
  const { audio } = await open("/phrases/words/numbers");
  await expect.element(button("Play all words")).toBeVisible();
  await userEvent.keyboard("{Enter}");
  expect(stage().scrollTop).toBe(0);
  const last = word(/^six,/);
  for (let index = 1; index < 7; index += 1) {
    audio.finish();
    await expect.poll(() => audio.started).toHaveLength(index + 1);
  }
  await expect.poll(marked).toEqual([last.element().ariaLabel]);
  expectClear("six");
  expect(window.scrollY).toBe(0);
});

test("a word that did not play is counted beside the number of words", async () => {
  const { audio } = await openFruit();
  await button("Play all words").click();
  await word(/^orange/).click();
  audio.fail(new ClipPlaybackError("offline"));
  await expect.element(page.getByText("1 word did not play.")).toBeInViewport();
});

test.each(["Enter", "a click"])(
  "%s on a locked set opens the Pass page beside the sets, and Back finds it again",
  async (way) => {
    const app = await open("/phrases/words/fruits");
    const pass = link("See the Thailand Pass");
    await expect.element(pass).toBeVisible();
    await expect.element(button("Play all words")).not.toBeInTheDocument();
    if (way === "Enter") await userEvent.keyboard("{Enter}");
    else await pass.click();
    await expect.poll(app.address).toBe("/plans?set=fruits");
    await expect.element(link("Fruit, 11 words, locked, open")).toBeVisible();
    if (way === "Enter") await userEvent.keyboard("{Escape}");
    else app.router.history.back();
    await expect.poll(app.address).toBe("/phrases/words/fruits");
    await expect.element(pass).toHaveFocus();
  },
);

test("words that did not load say so, and Enter asks for them again", async () => {
  let isOffline = true;
  const content: ContentCatalog = {
    ...wordSetCatalog,
    loadWordSet: async (id: string) => {
      if (isOffline) throw new Error("offline");
      return wordSetCatalog.loadWordSet(id);
    },
  };
  await open("/phrases/words/numbers", { content });
  await expect
    .element(page.getByRole("status"))
    .toHaveTextContent("The Thai words did not load. Check your connection and try again.");
  isOffline = false;
  await userEvent.keyboard("{Enter}");
  await expect.element(button("Play all words")).toBeVisible();
});

test.each([
  [1024, 768],
  [1280, 640],
  [1280, 800],
  [1920, 1080],
])("at %i x %i nothing overlaps and all text is readable", async (width, height) => {
  await page.viewport(width, height);
  await openFruit("colours");
  await settle(stage());
  expect(document.documentElement.scrollWidth).toBe(width);
  expect(stage().scrollWidth).toBe(stage().clientWidth);
  expectReadable(document.body);
  const head = [...(heading("Colours").element().closest("[class*=grid]")?.children ?? [])];
  expect(head.length).toBeGreaterThan(2);
  expectNoOverlap(head);
});

/** The row stands between the title and the foot of the stage. */
function expectClear(meaning: string): void {
  const row = boxOf(rowOf(meaning));
  const [head, foot] = ["stage-head", "screen-footer"].map((slot) =>
    stage().querySelector(`[data-slot="${slot}"]`),
  );
  if (!head || !foot) throw new Error("the stage has no title or no foot");
  expect(row.top).toBeGreaterThanOrEqual(boxOf(head).bottom);
  expect(row.bottom).toBeLessThanOrEqual(boxOf(foot).top);
}

async function open(path: string, setup: AppSetup = {}): Promise<MountedApp> {
  return mountApp(path, { content: wordSetCatalog, ...setup });
}

async function openFruit(id = "fruits"): Promise<MountedApp> {
  const app = await open(`/phrases/words/${id}`, withPass);
  await expect.element(button("Play all words")).toBeVisible();
  return app;
}

function topicOf(setId: string) {
  const { topicId } = wordSetCatalog.wordSets.find(({ id }) => id === setId) ?? {};
  const topic = wordSetCatalog.topics.find(({ id }) => id === topicId);
  if (topic === undefined) throw new Error(`${setId} has no Topic`);
  return topic;
}

function stage(): Element {
  const scroller = document.querySelector("[data-ride-scroller]");
  if (scroller === null) throw new Error("no stage is open");
  return scroller;
}

function rowOf(meaning: string): Element {
  const row = word(new RegExp(`^${meaning},`))
    .element()
    .closest("li");
  if (row === null) throw new Error(`${meaning} is in no row`);
  return row;
}

function hasTwoColumns(): boolean {
  return boxOf(rowOf("mangosteen")).left > boxOf(rowOf("mango")).right;
}

function closingRow() {
  return page.getByRole("link", { name: /in a phrase/ });
}

function heading(name: string) {
  return page.getByRole("heading", { level: 2, name, exact: true });
}

function headings(level: number): (string | null)[] {
  return [...document.querySelectorAll(`h${level}`)].map(({ textContent }) => textContent);
}

function link(name: string) {
  return page.getByRole("link", { name, exact: true });
}

function button(name: string) {
  return page.getByRole("button", { name, exact: true });
}

function word(name: RegExp) {
  return page.getByRole("button", { name });
}

function marked(): (string | null)[] {
  return [...document.querySelectorAll('button[aria-current="true"]')].map((row) => row.ariaLabel);
}
