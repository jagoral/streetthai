import type { TopicPhrase } from "@streetthai/content";
import { useParams } from "@tanstack/react-router";
import { describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import {
  centreOf,
  expectAtRest,
  expectNear,
  expectPhase,
  growth,
  isShown,
  mountPaths,
  phraseCard,
  playTo,
  pointAt,
  running,
  slot,
  sound,
  startRiding,
  strokePoint,
  useRidePage,
  widthOf,
  type Playing,
} from "./ball-ride-harness.tsx";
import { asTitle } from "../src/lib/as-title.ts";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { FakeRideMotion } from "./fake-ride-motion.ts";
import { cardWithClip, seedPhrases } from "./phrase-content.ts";
import {
  boxOf,
  expectNoHorizontalOverflow,
  expectReadable,
  expectTargets,
  loadFonts,
  settle,
} from "./screen-checks.ts";
import { TopicPage } from "./topic-page.tsx";
import { zoomText } from "./zoom-text.ts";

const shortList = ["less-spicy", "pay-by-scan", "order-holy-basil", "turn-left-here"].map(
  phraseCard,
);
const [first, second, longest, last] = shortList;
if (!first || !second || !longest || !last) throw new Error("the list is too short");

/** Lines that took a second row for the polite word alone. */
const phrasesWithTwoRows = [
  ["slower", "chûai pûut cháa cháa nɔ̀i kráp"],
  ["water", "kɔ̌ɔ nám-bplào kùat nʉng kráp"],
  ["safe-trip", "dəən taang bplɔ̀ɔt-pai ná kráp"],
].map(([id = "", spelling = ""]) => saidAs(first, id, spelling));

useRidePage();

test("each row shows its meaning and list-size strokes, with no Thai, search or picker", async () => {
  await mountList();

  const rows = [...document.querySelectorAll('[data-slot="phrase-row"]')];
  expect(rows).toHaveLength(shortList.length);
  for (const [index, card] of shortList.entries()) {
    const row = rows[index];
    expect(row?.querySelector("p")?.textContent).toBe(asTitle(card.meaning));
    const phrase = row?.querySelector<HTMLElement>('[data-slot="tone-syllables"]');
    expect(phrase?.dataset["size"]).toBe("list");
    expect(phrase?.querySelectorAll('[data-slot="tone-stroke"]')).toHaveLength(
      card.lines.male.syllables.length,
    );
  }
  const main = page.getByRole("main").element();
  expect(main.textContent).not.toMatch(/[฀-๿]|solid/u);
  expect(main.querySelector("input, select, a a, a button, button a, button button")).toBeNull();
  expect(
    [...main.querySelectorAll("a, button")].map((control) => control.getAttribute("aria-label")),
  ).toEqual([
    "Back to Phrases",
    ...shortList.flatMap(({ meaning }) => [`Play: ${meaning}`, `Open: ${meaning}`]),
    `Go to Learn. Next: ${asTitle(first.meaning)}`,
  ]);
  await expect.element(page.getByText("AI voice")).toBeVisible();
});

test("a screen reader can ask a row for its sounds and tones", async () => {
  await mountList();

  await expect
    .element(play(first))
    .toHaveAccessibleDescription(
      new RegExp(
        first.lines.male.syllables
          .map(({ soundSpelling, tone }) => `${soundSpelling}\\W*${tone} tone`)
          .join("\\s*"),
        "u",
      ),
    );
});

test("a tap plays the row with a small ball, and another tap stops it", async () => {
  const { audio, motion } = await mountList();
  const row = { audio, motion, line: second.lines.male, tap: () => play(second).click() };

  await startRiding(row);
  playTo({ ...row, position: 0.6 });

  expect(audio.started).toEqual([second.lines.male.clip?.url]);
  await expect.element(play(second)).toHaveAttribute("aria-pressed", "true");
  expect(widthOf(slot("ball"))).toBeLessThan(24);
  expectNear(centreOf(slot("ball")), pointAt(second.lines.male, 0.6));

  await play(second).click();
  await expectPhase("returning");
  await expect.element(play(second)).toHaveAttribute("aria-pressed", "false");
  motion.advance();
  motion.advance(growth);
  await expectPhase("home");
  expectAtRest(motion);
  expect(audio.stops).toBe(1);
});

test("the arrow stands on the first row, then on the last one played, and the words never move", async () => {
  await mountList();
  const layout = rowBoxes();
  expect(arrows()).toEqual([1, 0, 0, 0]);
  expect(isShown("ring")).toBe(true);

  await play(second).click();

  await expect.poll(arrows).toEqual([0, 1, 0, 0]);
  expect(document.querySelectorAll('[data-slot="ring"]')).toHaveLength(1);
  expect(rowBoxes()).toEqual(layout);
  const arrow = boxOf(open(second).element());
  expect([arrow.width, arrow.height]).toEqual([44, 44]);

  await open(second).click();
  await expect.element(page.getByText("card pay-by-scan")).toBeVisible();
});

test("row A, then B, then A again leaves one clip, one ball and one playing row", async () => {
  const { audio, motion } = await mountList();
  const a = { audio, motion, line: first.lines.male, tap: () => play(first).click() };
  const b = { audio, motion, line: second.lines.male, tap: () => play(second).click() };
  await startRiding(a);
  playTo({ ...a, position: 0.6 });

  await startRiding(b);
  await expect.element(play(first)).toHaveAttribute("aria-pressed", "false");
  expect(document.querySelectorAll('[data-slot="ball"]')).toHaveLength(1);
  expectNear(centreOf(slot("ball")), pointAt(second.lines.male, running + growth / 1000));

  await startRiding(a);
  playTo({ ...a, position: 0.5 });
  await expect.element(play(second)).toHaveAttribute("aria-pressed", "false");
  await expect.element(play(first)).toHaveAttribute("aria-pressed", "true");
  expectNear(centreOf(slot("ball")), pointAt(first.lines.male, 0.5));
  expect(audio.started).toEqual([first, second, first].map(({ lines }) => lines.male.clip?.url));

  audio.finish();
  await expectPhase("returning");
  await expect.element(play(first)).toHaveAttribute("aria-pressed", "false");
  motion.advance();
  motion.advance(growth);
  await expectPhase("home");
  expectAtRest(motion);
});

test("taps on several rows before a frame leave only the last one playing", async () => {
  const { audio, motion } = await mountList();
  for (const card of [first, second, first, second, longest]) tapNow(card);

  await expect.element(play(longest)).toHaveAttribute("aria-pressed", "true");
  await expect.poll(pressed).toEqual([longest.meaning]);
  motion.advance();
  await expectPhase("waiting");
  tapNow(longest);
  await expect.poll(pressed).toEqual([]);
  await expectPhase("home");
  motion.advance();
  expectAtRest(motion);
  expect([audio.started.length, audio.stops]).toEqual([5, 1]);
});

test("opening the card mid-ride stops the clip and every frame", async () => {
  const { audio, motion } = await mountList();
  await startRiding({ audio, motion, line: first.lines.male, tap: () => play(first).click() });

  await open(first).click();

  await expect.element(page.getByText("card less-spicy")).toBeVisible();
  expect(audio.stops).toBe(1);
  expect(motion.running).toBe(false);
});

test("the keyboard reaches Play and the open link of every row, also where no arrow shows", async () => {
  const { audio } = await mountList();
  const link = open(second).element();
  play(first).element().focus();
  const reached = [play(first).element().ariaLabel];
  for (let tab = 1; tab < 4; tab += 1) {
    await userEvent.keyboard("{Tab}");
    reached.push(document.activeElement?.ariaLabel ?? null);
  }
  expect(reached).toEqual(
    [first, second].flatMap(({ meaning }) => [`Play: ${meaning}`, `Open: ${meaning}`]),
  );
  expect(document.activeElement).toBe(link);
  await expect.poll(() => getComputedStyle(link).opacity).toBe("1");

  await userEvent.keyboard("{Enter}");
  await expect.element(page.getByText("card pay-by-scan")).toBeVisible();
  expect(audio.started).toEqual([]);
});

test("a clip that fails says so in its row, until another row plays", async () => {
  const { audio } = await mountList();
  await play(second).click();
  audio.fail(new ClipPlaybackError("offline"));

  const alert = page.getByRole("alert");
  await expect.element(alert).toBeVisible();
  expect(alert.element().closest("li")).toBe(play(second).element().closest("li"));
  await expect.element(play(second)).toHaveAttribute("aria-pressed", "false");

  await play(first).click();
  await expect.element(alert).not.toBeInTheDocument();
});

test("a row without a clip has no Play, and the whole row opens its card", async () => {
  const [silent] = seedPhrases();
  if (silent === undefined) throw new Error("the seed has no phrases");
  await mountList([silent, { ...cardWithClip("male", "studio"), id: "studio" }]);

  await expect.element(page.getByText("AI voice")).not.toBeInTheDocument();
  const row = document.querySelector('[data-slot="phrase-row"]');
  expect(row?.querySelector("button")).toBeNull();
  const { left, top } = boxOf(row?.querySelector("p") ?? document.body);
  expect(document.elementFromPoint(left + 4, top + 4)).toBe(row?.querySelector("a"));

  await page
    .getByRole("listitem")
    .first()
    .click({ position: { x: 16, y: 16 } });
  await expect.element(page.getByText(`card ${silent.id}`)).toBeVisible();
});

test("a second line that the button covers scrolls into view when its row plays", async () => {
  const { audio, motion } = await mountList(shortList, new FakeRideMotion(true));
  const row = play(longest).element();
  const bar = page.getByRole("link", { name: /^(Go to Learn|Learn this next)/ }).element();
  window.scrollBy(0, boxOf(row).top - (boxOf(bar).top - 60));
  tapNow(longest);
  await expectPhase("waiting");

  expect(strokePoint(0, 0.5).y).toBeLessThan(boxOf(bar).top);
  const playing: Playing = { audio, motion, line: longest.lines.male };
  tapNow(longest);
  tapNow(longest);
  await expectPhase("waiting");
  sound(playing);
  for (const position of [1, 2, 3]) {
    playTo({ ...playing, position });
    expect(centreOf(slot("ball")).y).toBeLessThan(boxOf(bar).top);
  }
});

test("a line that needs one row stays in one, and one that needs two has them even", async () => {
  await mountList(phrasesWithTwoRows);
  await loadFonts();
  const list = document.querySelector<HTMLElement>("ul:has([data-slot='phrase-row'])");
  const lines = [...document.querySelectorAll('li [data-slot="tone-syllables"]')];
  if (list === null) throw new Error("the page has no list");
  expect(lines).toHaveLength(phrasesWithTwoRows.length);
  for (let width = 280; width <= 400; width += 10) {
    list.style.width = `${width}px`;
    await expect.poll(() => lines.filter(isUneven).map((line) => line.textContent)).toEqual([]);
  }
});

describe.each(["light", "dark"] as const)("in %s at 360px", (theme) => {
  test.each([1, 2])("at zoom %s nothing is cut and every target is 44px", async (zoom) => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    await zoomText(zoom);
    const { audio } = await mountList();
    await play(longest).click();
    audio.fail(new ClipPlaybackError("offline"));
    await expect.element(page.getByRole("alert")).toBeVisible();
    const main = page.getByRole("main").element();
    await settle(main);

    expectNoHorizontalOverflow(main);
    expectTargets(main);
    expectReadable(main);
    const arrow = boxOf(open(longest).element());
    const row = open(longest).element().closest("li");
    for (const word of row?.querySelectorAll('[data-slot="tone-syllable-text"]') ?? []) {
      expect(boxOf(word).right).toBeLessThanOrEqual(arrow.left);
    }
  });
});

function OpenedCard() {
  const { id } = useParams({ strict: false });
  return <p>card {id}</p>;
}

interface MountedList {
  audio: FakeAudioPlayer;
  motion: FakeRideMotion;
}

async function mountList(
  phrases: readonly TopicPhrase[] = shortList,
  motion = new FakeRideMotion(),
): Promise<MountedList> {
  const audio = new FakeAudioPlayer();
  mountPaths({
    initialPath: "/topics/first-days",
    routes: [
      {
        path: "/topics/$id",
        component: () => <TopicPage phrases={phrases} audio={audio} motion={motion} />,
      },
      {
        path: "/phrases/$id",
        component: OpenedCard,
      },
    ],
  });
  await expect.element(page.getByRole("heading", { level: 1, name: "First days" })).toBeVisible();
  return { audio, motion };
}

/** Whether a line has its last word alone in a row, or takes two rows where one is enough. */
function isUneven(line: Element): boolean {
  const words = [...line.querySelectorAll('[data-slot="tone-word"]')].map((word) =>
    word.getBoundingClientRect(),
  );
  const tops = words.map(({ top }) => Math.round(top));
  const rows = new Set(tops).size;
  const inOneRow = words.reduce((total, { width }) => total + width, wordGap * (words.length - 1));
  const full = line.parentElement?.getBoundingClientRect().width ?? 0;
  return (
    rows !== (inOneRow > full ? 2 : 1) || tops.filter((top) => top === tops.at(-1)).length === 1
  );
}

const wordGap = 0.36 * 23;

function saidAs(card: TopicPhrase, id: string, spelling: string): TopicPhrase {
  const syllables = spelling.split(" ").flatMap((word) =>
    word.split("-").map((soundSpelling, index, { length }) => ({
      soundSpelling,
      tone: "mid" as const,
      joinsNext: index < length - 1,
    })),
  );
  const line = { ...card.lines.male, syllables };
  return { ...card, id, meaning: id, lines: { male: line, female: line } };
}

function play({ meaning }: TopicPhrase) {
  return page.getByRole("button", { name: `Play: ${meaning}` });
}

function open({ meaning }: TopicPhrase) {
  return page.getByRole("link", { name: `Open: ${meaning}` });
}

function tapNow(card: TopicPhrase): void {
  const button = play(card).element();
  if (button instanceof HTMLElement) button.click();
}

function pressed(): string[] {
  return shortList
    .filter((card) => play(card).element().getAttribute("aria-pressed") === "true")
    .map(({ meaning }) => meaning);
}

function arrows(): number[] {
  return shortList.map((card) => Number(getComputedStyle(open(card).element()).opacity));
}

function rowBoxes(): number[][] {
  return [...document.querySelectorAll('[data-slot="phrase-row"], [data-tone]')].map((element) => {
    const { left, top, width, height } = boxOf(element);
    return [left, top + window.scrollY, width, height];
  });
}
