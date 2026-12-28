import { afterEach, describe, expect, test } from "vitest";
import { page } from "vitest/browser";
import { asTitle } from "../src/lib/as-title.ts";
import { openedName } from "../src/features/phrases/opened-title.tsx";
import { placesKey } from "../src/features/topics/places.ts";
import { mountApp, useAppPage, type AppSetup } from "./app-harness.tsx";
import { frozenCatalog } from "./frozen-pack.ts";
import {
  boxOf,
  expectNoHorizontalOverflow,
  expectNoOverlap,
  expectReadable,
  soundBegins,
} from "./screen-checks.ts";
import { topicCatalog } from "./topic-library.ts";
import { resetZoom, zoomText } from "./zoom-text.ts";

const begun = ["how-much", "takeaway"];

useAppPage("topic-opened-test", [390, 844]);

afterEach(resetZoom);

describe("on a phone", () => {
  test("the list says how much of a Topic is done, and which one is finished", async () => {
    await open("/phrases", [...begun, "pay-cash"]);
    const greetings = link("The Topic greetings, 3 phrases, 2 so far");
    await expect.element(greetings).toBeVisible();
    expect(greetings.element().textContent).toContain("2 of 3 so far");
    const finished = link("The Topic first-days, 1 phrase, finished");
    expect(finished.element().textContent).toContain("Finished");
    expect(link("The Topic shopping, 2 phrases, locked").elements()).toHaveLength(1);
  });

  test("a new Learner sees no mark", async () => {
    await open("/phrases", []);
    await expect.element(link("The Topic greetings, 3 phrases")).toBeVisible();
    expect(document.querySelectorAll('[data-slot="topic-progress"]')).toHaveLength(0);
  });

  test("a Topic says how many phrases are done, and marks these", async () => {
    await open("/topics/greetings", begun);
    await expect.element(page.getByText("2 of 3 phrases so far")).toBeVisible();
    await expect.element(link("Open: How much is this? Done before.")).toBeInTheDocument();
    await expect.element(link("Open: It was really delicious.")).toBeInTheDocument();
    expect(ticks()).toEqual([true, true, false]);
  });

  test("a Topic names the first gap, opens it, and says nothing more once no gap is left", async () => {
    const { audio } = await open("/topics/greetings", ["takeaway"]);
    await expect.element(link("Go to Learn. Next: How much is this?")).toBeVisible();
    await link("Still new: How much is this? and 1 more").click();
    await page.getByRole("button", { name: "Play your line" }).click();
    await soundBegins(audio);
    await link("Back to The Topic greetings").click();
    await expect.element(link("Open: How much is this? Done before.")).toHaveFocus();
    expect(document.querySelector('[data-slot="topic-not-opened"]')).toBeNull();
  });

  test("a mark is no taller than its row, so nothing moves when it comes", async () => {
    const app = await open("/phrases", []);
    const row = link("The Topic greetings, 3 phrases");
    await expect.element(row).toBeVisible();
    const before = boxOf(row.element()).height;
    await app.router.navigate({ to: "/phrases/$id", params: { id: "how-much" } });
    await page.getByRole("button", { name: "Play your line" }).click();
    await soundBegins(app.audio);
    await app.router.navigate({ to: "/phrases" });
    const marked = link("The Topic greetings, 3 phrases, 1 so far");
    await expect.element(marked).toBeVisible();
    expect(boxOf(marked.element()).height).toBe(before);
  });

  test.each([
    [390, 844, 1],
    [320, 568, 1],
    [360, 740, 2],
    [320, 568, 2],
    [1024, 768, 1],
  ])("the marks fit the real library at %i x %i and zoom %i", async (width, height, zoom) => {
    await page.viewport(width, height);
    const opened = frozenCatalog.phrases.map(({ id }) => id).slice(0, -1);
    await open("/phrases", opened, { content: frozenCatalog });
    await expect.poll(() => document.querySelector('[data-slot="topic-progress"]')).not.toBeNull();
    if (zoom > 1) await zoomText(zoom);
    const main = page.getByRole("main").element();
    if (width < 1000) expectNoHorizontalOverflow(main);
    expectReadable(main);
    for (const mark of main.querySelectorAll('[data-slot="topic-progress"]')) {
      const strokes = mark.parentElement?.querySelector('[data-slot="line-strokes"]');
      if (strokes === null || strokes === undefined) throw new Error("the row has no strokes");
      expectNoOverlap([strokes, mark]);
    }
  });
});

test.each([
  [390, 844, 1],
  [320, 568, 1],
  [360, 740, 2],
  [1280, 800, 1],
])(
  "at %i x %i and zoom %i the button of a begun Topic names the longest phrase in full",
  async (width, height, zoom) => {
    await page.viewport(width, height);
    const { topic, phrase, before } = longestFreePhrase();
    await open(`/topics/${topic}`, before, { content: frozenCatalog });
    await expect.poll(() => document.querySelector('[data-slot="topic-act-next"]')).not.toBeNull();
    if (zoom > 1) await zoomText(zoom);
    const next = document.querySelector('[data-slot="topic-act-next"]');
    const button = next?.closest("a");
    if (!next || !button) throw new Error("the button names no phrase");
    expect(next.textContent).toBe(`Next: ${asTitle(phrase)}`);
    expectReadable(button);
    expect(boxOf(next).left).toBeGreaterThanOrEqual(boxOf(button).left);
    expect(boxOf(next).right).toBeLessThanOrEqual(boxOf(button).right);
    expect(boxOf(next).bottom).toBeLessThanOrEqual(boxOf(button).bottom);
  },
);

test.each([
  [320, 568, 1],
  [360, 740, 2],
  [1280, 800, 1],
])("at %i x %i and zoom %i a Topic says how many are still new", async (width, height, zoom) => {
  await page.viewport(width, height);
  const topic = frozenCatalog.topics.find(({ access }) => access === "free");
  const phrases = topic?.scenes.flatMap((scene) => scene.phrases) ?? [];
  const jumped = phrases.at(-2);
  if (topic === undefined || jumped === undefined) throw new Error("no free Topic with a gap");
  await open(`/topics/${topic.id}`, [jumped.id], { content: frozenCatalog });
  await expect.poll(() => document.querySelector('[data-slot="topic-not-opened"]')).not.toBeNull();
  if (zoom > 1) await zoomText(zoom);
  const line = document.querySelector('[data-slot="topic-not-opened"]');
  if (line === null) throw new Error("the Topic does not say what is new");
  expect(line.textContent).toMatch(new RegExp(` and ${phrases.length - 2} more$`));
  expectReadable(page.getByRole("main").element());
  expect(boxOf(line).right).toBeLessThanOrEqual(width);
});

describe("a row comes back to its place on the screen", () => {
  const phrases =
    frozenCatalog.topics
      .find(({ access }) => access === "free")
      ?.scenes.flatMap((scene) => scene.phrases) ?? [];
  const opens = phrases[7];
  const others = phrases.filter((phrase) => phrase !== opens).map(({ id }) => id);

  test.each([
    ["comes", "the arrow", []],
    ["comes", "the browser", []],
    ["goes", "the arrow", others],
    ["goes", "the browser", others],
  ])("when the line over the list %s, with %s", async (_, way, opened) => {
    await page.viewport(390, 640);
    const topic = frozenCatalog.topics.find(({ access }) => access === "free");
    if (topic === undefined || opens === undefined) throw new Error("no free Topic");
    const app = await open(`/topics/${topic.id}`, opened, { content: frozenCatalog });
    const row = () => page.getByRole("link", { name: `Open: ${opens.meaning}` }).element();
    await expect
      .poll(() => document.querySelectorAll('[data-slot="phrase-row"]').length)
      .toBe(phrases.length);
    const hadLine = document.querySelector('[data-slot="topic-not-opened"]') !== null;
    expect(hadLine).toBe(opened.length > 0);
    const scrolled = new Promise((resolve) => {
      document.addEventListener("scroll", () => requestAnimationFrame(resolve), { once: true });
    });
    row().scrollIntoView({ block: "center" });
    await scrolled;
    const place = Math.round(row().getBoundingClientRect().top);
    row().dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    const back = link(`Back to ${topic.title}`);
    await page.getByRole("button", { name: "Play your line" }).click();
    await soundBegins(app.audio);
    if (way === "the arrow") await back.click();
    else app.router.history.back();
    const marked = page.getByRole("link", { name: /Done before\.$/ });
    await expect.element(marked.first()).toBeInTheDocument();
    const hasLine = document.querySelector('[data-slot="topic-not-opened"]') !== null;
    const rowAgain = link(`Open: ${openedName(opens.meaning, true)}`).element();
    await expect.poll(() => Math.round(rowAgain.getBoundingClientRect().top)).toBe(place);
    expect(hasLine).toBe(!hadLine);
  });
});

describe("on a desktop", () => {
  test("the list and the open Topic say the same", async () => {
    await page.viewport(1280, 800);
    await open("/topics/greetings", begun);
    await expect.element(link("The Topic greetings, 3 phrases, 2 so far, open")).toBeVisible();
    await expect.element(page.getByText("2 of 3 phrases so far")).toBeVisible();
    await expect.element(link("Go to Learn. Next: It was really delicious")).toBeVisible();
    await expect.element(link("How much is this? Done before.")).toBeVisible();
    await expect.element(link("It was really delicious")).toBeVisible();
  });

  test("the list beside an open phrase marks the ones that are done too", async () => {
    await page.viewport(1280, 800);
    await open("/phrases/how-much", begun);
    const opened = link("I'll take it to go, please, done before");
    await expect.element(opened).toBeVisible();
    expect(opened.element().querySelector("svg")).not.toBeNull();
    await expect.element(link("It was really delicious")).toBeVisible();
    expect(link("It was really delicious").element().querySelector("svg")).toBeNull();
  });
});

test.each([
  [390, 844],
  [1280, 800],
  [1920, 1080],
])("at %i x %i a finished free Topic keeps its mark beside the strokes", async (width, height) => {
  await page.viewport(width, height);
  const opened = frozenCatalog.phrases.map(({ id }) => id);
  await open("/phrases", opened, { content: frozenCatalog });
  await expect.poll(() => document.querySelector('[data-slot="topic-progress"]')).not.toBeNull();
  const mark = document.querySelector('[data-slot="topic-progress"]');
  const strokes = mark?.parentElement?.querySelector('[data-slot="line-strokes"]');
  if (!mark || !strokes) throw new Error("the row has no mark beside strokes");
  expect(strokes.querySelectorAll(".line-stroke").length).toBeGreaterThanOrEqual(5);
  expect(boxOf(mark).left).toBeGreaterThanOrEqual(boxOf(strokes).right);
});

/** The longest phrase of a free Topic that is not its first one, and the other phrases of that Topic. */
function longestFreePhrase() {
  const candidates = frozenCatalog.topics
    .filter(({ access }) => access === "free")
    .flatMap(({ id, scenes }) => {
      const phrases = scenes.flatMap((scene) => scene.phrases);
      return phrases.slice(1).map((phrase) => ({
        topic: id,
        phrase: phrase.meaning,
        before: phrases.filter((other) => other.id !== phrase.id).map((other) => other.id),
      }));
    })
    .toSorted((one, other) => other.phrase.length - one.phrase.length);
  const [longest] = candidates;
  if (longest === undefined) throw new Error("the library has no free Topic");
  return longest;
}

/** Whether each phrase row shows a tick, in the order of the rows. */
function ticks(): boolean[] {
  return [...document.querySelectorAll('[data-slot="phrase-row"] .phrase-row-line > p')].map(
    (title) => title.querySelector("svg") !== null,
  );
}

function link(name: string) {
  return page.getByRole("link", { name, exact: true });
}

/** Opens the app on a device where the phrases `opened` were opened, in this order. */
function open(path: string, opened: readonly string[], setup: AppSetup = {}) {
  const local = new Map([[placesKey, JSON.stringify({ opened, recent: opened })]]);
  return mountApp(path, { content: topicCatalog, local, ...setup });
}
