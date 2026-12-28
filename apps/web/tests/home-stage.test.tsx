import {
  lineWords,
  type ContentCatalog,
  type PhraseLine,
  type PhraseSummary,
} from "@streetthai/content";
import { useState } from "react";
import { afterEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import { createSlowerStore } from "../src/audio/slower-store.ts";
import { loadHomeContent } from "../src/features/home/home-content.ts";
import { HomeStage } from "../src/features/home/home-stage.tsx";
import { nextOnHome } from "../src/features/topics/next-phrase.ts";
import type { PlaceStore } from "../src/features/topics/places.ts";
import { createFocusReturn } from "../src/lib/focus-return.ts";
import { StageWords } from "../src/stage/stage-words.tsx";
import {
  centreOf,
  expectNear,
  expectPhase,
  mountPaths,
  phraseCard,
  playTo,
  pointAt,
  slot,
  sound,
  useRidePage,
} from "./ball-ride-harness.tsx";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { FakeRideMotion } from "./fake-ride-motion.ts";
import { courseUpTo, homeSource } from "./home-source.ts";
import { frozenCatalog, frozenPack } from "./frozen-pack.ts";
import { DEFAULT_REPLY_VOICE } from "../src/features/phrases/phrase-voices.tsx";
import { asTitle } from "../src/lib/as-title.ts";
import { createStageMemory } from "../src/stage/stage-memory.ts";
import { boxOf, expectReadable, saidAfterSound, settle, soundBegins } from "./screen-checks.ts";
import { noWays } from "./no-ways.ts";

const content = await loadHomeContent(frozenCatalog);

useRidePage([1280, 800]);

afterEach(() => {
  document.documentElement.style.removeProperty("font-size");
});

test("Home opens with the first phrase of the Scene, silent, and the words on one line", async () => {
  const { audio } = mountHome();
  await expect.element(phrase("Not spicy, please.")).toBeVisible();
  expect(audio.started).toEqual([]);
  const tops = [...document.querySelectorAll('[data-slot="tone-syllable-text"]')].map(
    (word) => word.getBoundingClientRect().top,
  );
  expect(tops).toHaveLength(firstPhrase().lines.male.syllables.length);
  expect(new Set(tops.map(Math.round)).size).toBe(1);
  await expect.element(page.getByText("Breakfast at Lek's")).toBeVisible();
  await expect.element(page.getByText("1 of 5")).toBeInTheDocument();
});

test("Space plays and stops, and the ball rides the strokes at the large size", async () => {
  const { audio, motion } = mountHome();
  await expect.element(phrase("Not spicy, please.")).toBeVisible();
  const line = firstPhrase().lines.male;
  await userEvent.keyboard(" ");
  await expectPhase("waiting");
  sound({ audio, motion, line });
  await expectPhase("leaving");
  playTo({ audio, motion, line, position: 0.8 });
  await expectPhase("riding");
  expectNear(centreOf(slot("ball")), pointAt(line, 0.8), 2);

  await userEvent.keyboard(" ");
  await expect.element(play("Not spicy, please.")).toHaveAttribute("aria-pressed", "false");
  expect(audio.started).toHaveLength(1);
});

test("Next phrase opens and plays the next one, through every free Scene, and starts again after the last", async () => {
  const { audio, places } = mountHome();
  const free = frozenCatalog.phrases.filter(({ access }) => access === "free");
  const inOrder = freeTopicPhrases();
  expect(inOrder).toHaveLength(free.length);
  const next = page.getByRole("button", { name: "Next phrase" });
  for (const [index, { id, meaning }] of [...inOrder.slice(1), ...inOrder.slice(0, 1)].entries()) {
    await next.click();
    await expect.element(phrase(meaning)).toBeVisible();
    await expect.poll(() => audio.started.at(-1)).toBe(phraseCard(id).lines.male.clip?.url);
    expect(places.read().recent.at(-1)).toBe(inOrder[index]?.id);
  }
  expect(audio.started).toHaveLength(inOrder.length);
});

test("Previous phrase goes back and plays, and Next phrase then leads through the same ones", async () => {
  const { audio, places } = mountHome();
  const [first, second, third, fourth] = freeTopicPhrases();
  if (!first || !second || !third || !fourth) throw new Error("the free Topics are too short");
  await expect.element(phrase(first.meaning)).toBeVisible();
  await expect.element(previousPhrase()).not.toBeInTheDocument();
  const place = boxOf(nextPhrase().element());

  await nextPhrase().click();
  await nextPhrase().click();
  await expect.element(phrase(third.meaning)).toBeVisible();
  await previousPhrase().click();
  await expect.element(phrase(second.meaning)).toBeVisible();
  await expect.poll(() => audio.started.at(-1)).toBe(clipOf(second));
  await previousPhrase().click();
  await expect.element(phrase(first.meaning)).toBeVisible();
  await expect.poll(() => audio.started.at(-1)).toBe(clipOf(first));
  await expect.element(previousPhrase()).not.toBeInTheDocument();
  expect(boxOf(nextPhrase().element())).toEqual(place);
  expect(places.read().opened).toEqual([first, second].map(({ id }) => id));
  expect(coloured().slice(0, 4)).toEqual([true, true, false, false]);
  await expect.element(page.getByText("2 of 5 done", { exact: true })).toBeVisible();

  for (const { meaning } of [second, third, fourth]) {
    await nextPhrase().click();
    await expect.element(phrase(meaning)).toBeVisible();
  }
  expect(places.read().opened).toEqual([first, second, third].map(({ id }) => id));
});

test("the arrow keys go back and on, and the focus never gets lost with the way back", async () => {
  mountHome();
  const [first, second] = freeTopicPhrases();
  if (!first || !second) throw new Error("the free Topics are too short");
  await expect.element(phrase(first.meaning)).toBeVisible();
  await userEvent.keyboard("{ArrowLeft}");
  await expect.element(phrase(first.meaning)).toBeVisible();
  await userEvent.keyboard("{ArrowRight}");
  await expect.element(phrase(second.meaning)).toBeVisible();
  await userEvent.keyboard("{ArrowLeft}");
  await expect.element(phrase(first.meaning)).toBeVisible();

  await userEvent.keyboard("{ArrowRight}");
  await expect.element(phrase(second.meaning)).toBeVisible();
  previousPhrase().element().focus();
  await userEvent.keyboard("{Enter}");
  await expect.element(phrase(first.meaning)).toBeVisible();
  await expect.element(nextPhrase()).toHaveFocus();
});

test.each(["{Enter}", "{ArrowLeft}"])(
  "with the focus on Previous, %s goes back twice and then the focus goes to Next phrase",
  async (key) => {
    mountHome();
    const [first, second, third] = freeTopicPhrases();
    if (!first || !second || !third) throw new Error("the free Topics are too short");
    await nextPhrase().click();
    await nextPhrase().click();
    await expect.element(phrase(third.meaning)).toBeVisible();
    previousPhrase().element().focus();
    await userEvent.keyboard(key);
    await expect.element(phrase(second.meaning)).toBeVisible();
    await expect.element(previousPhrase()).toHaveFocus();
    await userEvent.keyboard(key);
    await expect.element(phrase(first.meaning)).toBeVisible();
    await expect.element(nextPhrase()).toHaveFocus();
  },
);

test("Enter held down on Previous goes back once", async () => {
  mountHome();
  const [, second, third] = freeTopicPhrases();
  if (!second || !third) throw new Error("the free Topics are too short");
  await nextPhrase().click();
  await nextPhrase().click();
  await expect.element(phrase(third.meaning)).toBeVisible();
  previousPhrase().element().focus();
  await userEvent.keyboard("{Enter>5/}");
  await expect.element(phrase(second.meaning)).toBeVisible();
  await expect.element(previousPhrase()).toHaveFocus();
});

test("a screen reader hears the name of the phrase that Next brought, after its Thai and not over it", async () => {
  const { audio } = mountHome();
  const [, second, third] = frozenCatalog.phrases;
  await expect.element(phrase("Not spicy, please.")).toBeVisible();
  expect(saidAfterSound()).toBe("");
  const next = page.getByRole("button", { name: "Next phrase" });
  for (const [place, shown] of [
    [2, second],
    [3, third],
  ] as const) {
    if (shown === undefined) throw new Error("the library is too small");
    await next.click();
    await expect.element(phrase(shown.meaning)).toBeVisible();
    await expect.poll(() => audio.started).toHaveLength(place - 1);
    expect(saidAfterSound()).toBe("");
    audio.finish();
    await expect.poll(saidAfterSound).toBe(`Phrase ${place} of 5: ${asTitle(shown.meaning)}`);
  }
  await page.getByRole("button", { name: "Previous phrase" }).click();
  expect(saidAfterSound()).toBe("");
  await expect.poll(() => audio.started).toHaveLength(3);
  audio.finish();
  await expect.poll(saidAfterSound).toBe(`Phrase 2 of 5: ${asTitle(second?.meaning ?? "")}`);
});

test("a phrase is done once it was heard, and the ball stays with it", async () => {
  const { audio, places } = mountHome();
  await expect.element(phrase("Not spicy, please.")).toBeVisible();
  await userEvent.keyboard(" ");
  await expect.poll(() => audio.started).toHaveLength(1);
  expect(places.read().opened).toEqual([]);
  await soundBegins(audio);
  audio.finish();
  await expect.element(page.getByText("1 of 5 done", { exact: true })).toBeVisible();
  expect(places.read().opened).toEqual(["not-spicy"]);
  await expect.element(phrase("Not spicy, please.")).toBeVisible();
  await expect.element(page.getByText("1 of 5")).toBeInTheDocument();
});

test("in a new visit Previous leads to the opened phrase directly before, and Next phrase on again", async () => {
  const { audio, places } = mountHome({ opened: courseUpTo(frozenCatalog, "takeaway") });
  await expect.element(phrase("Less sweet, please.")).toBeVisible();
  const { opened } = places.read();
  await previousPhrase().click();
  await expect.element(phrase("I'll take it to go, please.")).toBeVisible();
  await expect.poll(() => audio.started).toHaveLength(1);
  expect(places.read().opened).toEqual(opened);
  await expect.element(page.getByText("2 of 5 done", { exact: true })).toBeVisible();
  expect(coloured()).toEqual([true, true, false, false, false]);
  await nextPhrase().click();
  await expect.element(phrase("Less sweet, please.")).toBeVisible();
});

test("a phrase that only stands on Home is not done, until it was heard or Next phrase leaves it", async () => {
  const { audio, places } = mountHome();
  const count = page.getByText(/^\d of 5 done$/);
  await expect.element(nextPhrase()).toBeVisible();
  expect(count.elements()).toEqual([]);
  expect(coloured()).toEqual([false, false, false, false, false]);
  await userEvent.keyboard(" ");
  await soundBegins(audio);
  await userEvent.keyboard(" ");
  await expect.element(count).toHaveTextContent("1 of 5 done");
  await nextPhrase().click();
  await expect.element(count).toHaveTextContent("1 of 5 done");
  await nextPhrase().click();
  await expect.element(count).toHaveTextContent("2 of 5 done");
  await previousPhrase().click();
  await expect.element(count).toHaveTextContent("2 of 5 done");
  expect(places.read().opened).toHaveLength(2);
});

test("a sentence that a Build-up ended in counts as done, and does not move Home", async () => {
  const { places } = mountHome({ opened: courseUpTo(frozenCatalog, "how-much") });
  await expect.element(phrase("I'll take it to go, please.")).toBeVisible();
  await expect.element(page.getByText("1 of 5 done", { exact: true })).toBeVisible();
  places.build({ id: "pay-by-scan" });
  await expect.element(page.getByText("2 of 5 done", { exact: true })).toBeVisible();
  expect(coloured()).toEqual([true, false, false, true, false]);
  await expect.element(phrase("I'll take it to go, please.")).toBeVisible();
});

test("Next phrase counts the phrase it leaves, also one that never played", async () => {
  const opened = courseUpTo(frozenCatalog, "how-much");
  const { places } = mountHome({ opened });
  const [, left, shown] = freeTopicPhrases().slice(
    freeTopicPhrases().findIndex(({ id }) => id === "how-much"),
  );
  if (left === undefined || shown === undefined) throw new Error("the Topic has no more phrases");
  await expect.element(phrase(left.meaning)).toBeVisible();
  expect(places.read().opened).toEqual(opened);
  await page.getByRole("button", { name: "Next phrase" }).click();
  await expect.element(phrase(shown.meaning)).toBeVisible();
  expect(places.read().opened).toEqual([...opened, left.id]);
});

test("without a signal Next phrase goes on and on, and the phrases that failed are new again in the next visit", async () => {
  const { audio, places } = mountHome();
  const [first, second, third] = freeTopicPhrases();
  if (!first || !second || !third) throw new Error("the Topic is too short");
  await expect.element(phrase(first.meaning)).toBeVisible();
  await userEvent.keyboard(" ");
  for (const { meaning } of [second, third]) {
    audio.fail(new ClipPlaybackError("clip"));
    await expect.element(page.getByRole("alert")).toBeVisible();
    await nextPhrase().click();
    await expect.element(phrase(meaning)).toBeVisible();
  }
  expect(places.read().opened).toEqual([]);
  expect(nextOnHome(frozenCatalog.topics, places.read(), false)?.phrase.id).toBe(first.id);
});

test("on Home the replies load after the phrase, and the phrase of Next phrase after them", async () => {
  const { audio } = mountHome();
  const [first, second] = freeTopicPhrases().map(({ id }) => phraseCard(id));
  if (!first || !second) throw new Error("the Topic is too short");
  const clips = [first, second].flatMap(({ lines, replyVariants }) => [
    lines.male.clip?.url,
    ...replyVariants.map((reply) => reply.lines[DEFAULT_REPLY_VOICE].clip?.url),
  ]);
  await expect.poll(() => [...new Set(audio.loaded)]).toEqual(clips);
  expect(audio.started).toEqual([]);
});

test("Home goes on where the Learner was, with colour for the opened phrases only", async () => {
  mountHome({ opened: courseUpTo(frozenCatalog, "takeaway") });
  await expect.element(phrase("Less sweet, please.")).toBeVisible();
  expect(coloured()).toEqual([true, true, false, false, false]);
  await expect
    .poll(() => document.querySelectorAll('[data-slot="tone-syllable-text"]').length)
    .toBe(phraseCard("less-sweet").lines.male.syllables.length);
});

test("a phrase opened ahead has its colour, and Home stays before it with the first one that is new", async () => {
  mountHome({ opened: [...courseUpTo(frozenCatalog, "how-much"), "pay-cash"] });
  await expect.element(phrase("I'll take it to go, please.")).toBeVisible();
  expect(coloured()).toEqual([true, false, false, false, true]);
  await expect.element(page.getByText("2 of 5 done", { exact: true })).toBeVisible();
});

test("the polite word changes the words without playing, and a click on it keeps Space for Play", async () => {
  const { audio } = mountHome({ asksVoice: true });
  await page.getByRole("button", { name: "kâ" }).click();
  await expect.poll(() => slot("stage-words").textContent).toContain("kâ");
  expect(audio.started).toEqual([]);
  await userEvent.keyboard(" ");
  expect(audio.started).toEqual([firstPhrase().lines.female.clip?.url]);
});

test("a clip that cannot load says so beside Play, and Space tries again", async () => {
  const { audio } = mountHome();
  await expect.element(phrase("Not spicy, please.")).toBeVisible();
  await userEvent.keyboard(" ");
  audio.fail(new ClipPlaybackError("clip"));
  await expect
    .element(page.getByRole("alert"))
    .toHaveTextContent("This clip didn't play. Check your connection and try again.");
  await userEvent.keyboard(" ");
  await expect.element(page.getByRole("alert")).not.toBeInTheDocument();
  expect(audio.started).toHaveLength(2);
});

test("a larger browser font breaks a long line where the same layout breaks at the default font", async () => {
  const { syllables, thai } = phraseCard("leave-at-lobby").lines.male;
  const rowsAt = async (fontSize: number) => {
    document.documentElement.style.fontSize = `${fontSize}px`;
    const { unmount } = mountPaths({
      initialPath: "/",
      routes: [
        {
          path: "/",
          component: () => (
            <div style={{ width: "36rem", height: "20rem", display: "flex" }}>
              <StageWords syllables={syllables} thai={thai} largest={72} largestInTwoRows={56} />
            </div>
          ),
        },
      ],
    });
    await expect.poll(() => document.querySelector('[data-slot="stage-row"]')).not.toBeNull();
    const { length } = document.querySelectorAll('[data-slot="stage-row"]');
    unmount();
    return length;
  };
  expect([await rowsAt(16), await rowsAt(24)]).toEqual([2, 2]);
});

test("what a screen reader has to say after a phrase is still there when the program of today comes late", async () => {
  const { audio, programComes } = mountHome({ isLate: true });
  await play("Not spicy, please.").click();
  await expect.poll(() => audio.started).toHaveLength(1);
  audio.setClipTime({ position: 0.5, length: 1 });
  audio.finish();
  await expect.poll(said).toMatch(/^They may say: ./);
  const before = [said(), document.querySelector("main")];
  programComes();
  await expect.poll(() => document.querySelector("main") === before[1]).toBe(false);
  expect(said()).toBe(before[0]);
});

test("Learn has no link to Food, and reads the line as Thai", async () => {
  mountHome();
  const main = page.getByRole("main");
  await expect.element(phrase("Not spicy, please.")).toBeVisible();
  const ways = main
    .getByRole("link")
    .elements()
    .map((link) => link.getAttribute("href"));
  expect(ways).not.toContain("/food");
  expect(main.element().querySelector('p[lang="th"]')?.textContent).toBe(
    firstPhrase().lines.male.thai,
  );
});

test.each([
  { name: "What they may say back, and a tip", tip: "Say it early.", replies: 2 },
  { name: "Tip", tip: "Say it early.", replies: 0 },
  { name: "What they may say back", tip: "", replies: 2 },
])("the link to the page of the phrase says what is there: $name", async (more) => {
  mountHome({ catalog: withPage(more) });
  await expect.element(play("Not spicy, please.")).toBeVisible();
  const link = page.getByRole("link", { name: /: Not spicy, please\.$/ });
  await expect.element(link).toHaveTextContent(more.name);
  await expect.element(link).toHaveAttribute("href", "/phrases/not-spicy");
  const element = link.element();
  if (element instanceof HTMLElement) element.focus();
  await userEvent.keyboard("{Tab}");
  await expect.element(play("Not spicy, please.")).toHaveFocus();
});

test("a phrase with neither a Tip nor replies has no link, and its title and words stand in the same place", async () => {
  const catalog: ContentCatalog = {
    ...frozenCatalog,
    peekPhrase(id) {
      const card = phraseCard(id);
      return id === "not-spicy" ? card : { ...card, tip: "", replyVariants: [] };
    },
  };
  mountHome({ catalog });
  const links = page.getByRole("main").getByRole("link", { name: /^What they may say back/ });
  await expect.element(links).toBeVisible();
  const title = boxOf(phrase("Not spicy, please.").element());
  const words = boxOf(slot("tone-syllable-text"));
  await nextPhrase().click();
  await expect.element(phrase("No chili, please.")).toBeVisible();
  expect(links.query()).toBeNull();
  const after = boxOf(phrase("No chili, please.").element());
  expect([after.left, after.top, after.height]).toEqual([title.left, title.top, title.height]);
  expect(boxOf(slot("tone-syllable-text")).top).toBeCloseTo(words.top, 0);
});

test("at 1024 px the link stands beside or under the longest title, and inside the margin", async () => {
  await page.viewport(1024, 768);
  const inOrder = freeTopicPhrases();
  const [longest] = inOrder.toSorted((a, b) => b.meaning.length - a.meaning.length);
  if (longest === undefined) throw new Error("the free Topics have no phrase");
  mountHome({ opened: inOrder.slice(0, inOrder.indexOf(longest)).map(({ id }) => id) });
  const link = page.getByRole("main").getByRole("link", { name: /^What they may say back/ });
  await expect.element(link).toBeVisible();
  const [title, way] = [boxOf(phrase(longest.meaning).element()), boxOf(link.element())];
  expect(way.left >= title.right || way.top >= title.bottom).toBe(true);
  expect(way.right).toBeLessThanOrEqual(boxOf(nextPhrase().element()).right);
});

test("what each word means stands under it, and the key W hides it, also for the next phrase", async () => {
  const { audio } = mountHome({ catalog: withMeanings });
  const meanings = page.getByRole("list", { name: "Word meanings" });
  await expect.element(meanings).toBeInTheDocument();
  expect(page.getByRole("button", { name: "Word meanings" }).query()).toBeNull();
  await userEvent.keyboard("w");
  await expect.element(meanings).not.toBeInTheDocument();
  expect(audio.started).toEqual([]);
  await userEvent.keyboard("{ArrowRight}");
  await expect.element(phrase("Not spicy, please.")).not.toBeInTheDocument();
  expect(meanings.query()).toBeNull();
  await userEvent.keyboard("w");
  await expect.element(meanings).toBeInTheDocument();
});

test.each([1024, 1280, 1920])(
  "at %i px Next phrase stands at the right margin, also beside a sound error",
  async (width) => {
    await page.viewport(width, 800);
    const { audio } = mountHome();
    await expect.element(nextPhrase()).toBeVisible();
    const before = boxOf(nextPhrase().element());
    const main = page.getByRole("main").element();
    const margin = Number.parseFloat(getComputedStyle(main).paddingRight);
    expect(before.right).toBeCloseTo(boxOf(main).right - margin, 0);
    await userEvent.keyboard(" ");
    audio.fail(new ClipPlaybackError("clip"));
    const error = page.getByRole("alert");
    await expect.element(error).toBeVisible();
    expect(boxOf(nextPhrase().element())).toEqual(before);
    const slower = boxOf(page.getByRole("button", { name: "Slower" }).element());
    expect(boxOf(error.element()).left).toBeGreaterThanOrEqual(slower.right);
    expect(boxOf(error.element()).right).toBeLessThan(before.left);
  },
);

test("on Home Slower plays the phrase slowly at once, and turned off it plays nothing", async () => {
  const { audio } = mountHome();
  const slower = page.getByRole("button", { name: "Slower" });
  await slower.click();
  await expect.element(slower).toHaveAttribute("aria-pressed", "true");
  expect([audio.started.length, audio.speed]).toEqual([1, 0.75]);
  audio.finish();
  await slower.click();
  await expect.element(slower).toHaveAttribute("aria-pressed", "false");
  expect(audio.started).toHaveLength(1);
});

test("Tab goes from Play to Slower to Next phrase", async () => {
  mountHome({ catalog: withMeanings });
  await expect.element(phrase("Not spicy, please.")).toBeVisible();
  const stop = play("Not spicy, please.").element();
  if (stop instanceof HTMLElement) stop.focus();
  await userEvent.keyboard("{Tab}");
  await expect.element(page.getByRole("button", { name: "Slower" })).toHaveFocus();
  await userEvent.keyboard("{Tab}");
  await expect.element(nextPhrase()).toHaveFocus();
});

test.each([
  [1024, 768],
  [1280, 660],
  [1280, 800],
  [1920, 1080],
])("at %ix%i the longest free phrase fits without scrolling", async (width, height) => {
  await page.viewport(width, height);
  const inOrder = freeTopicPhrases();
  const [longest] = inOrder.slice(1).toSorted((a, b) => syllablesOf(b) - syllablesOf(a));
  if (longest === undefined) throw new Error("the free Topics have one phrase");
  mountHome({ opened: inOrder.slice(0, inOrder.indexOf(longest)).map(({ id }) => id) });
  await expect.element(phrase(longest.meaning)).toBeVisible();
  await expect
    .poll(() => document.querySelectorAll('[data-slot="tone-syllable-text"]').length)
    .toBe(syllablesOf(longest));
  const main = page.getByRole("main").element();
  await settle(main);
  expect(main.scrollHeight).toBeLessThanOrEqual(main.clientHeight);
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width);
  expectReadable(main, '[data-slot="tone-syllable-text"], h2');
});

/** What a screen reader says once a phrase was heard to its end. */
function said() {
  return document.querySelector('[data-slot="said-answer"]')?.textContent;
}

interface LateProgram {
  comes?: () => void;
}

interface MountedHome {
  audio: FakeAudioPlayer;
  motion: FakeRideMotion;
  places: PlaceStore;
  /** The program of today has loaded, and the page is built again with it. */
  programComes: () => void;
}

interface HomeSetup {
  /** The phrases the Learner has opened, the last one last. */
  opened?: readonly string[];
  catalog?: ContentCatalog;
  /** Whether the Learner has never chosen a polite word. */
  asksVoice?: boolean;
  /** Whether the program of today is still to come. */
  isLate?: boolean;
}

function mountHome({
  opened = [],
  catalog = frozenCatalog,
  asksVoice = false,
  isLate = false,
}: HomeSetup = {}): MountedHome {
  const source = homeSource(catalog, opened);
  const audio = new FakeAudioPlayer();
  const motion = new FakeRideMotion();
  const slower = createSlowerStore();
  const focusReturn = createFocusReturn();
  const memory = createStageMemory();
  const program: LateProgram = {};
  mountPaths({
    initialPath: "/",
    routes: [
      {
        path: "/",
        component: function Home() {
          const [voice, setVoice] = useState<"male" | "female">("male");
          const [isBeforeProgram, setIsBeforeProgram] = useState(isLate);
          program.comes = () => setIsBeforeProgram(false);
          return (
            <HomeStage
              key={String(isBeforeProgram)}
              isBeforeProgram={isBeforeProgram}
              {...source}
              ways={noWays}
              {...content}
              audio={audio}
              slower={slower}
              voice={voice}
              asksVoice={asksVoice}
              onVoiceChange={setVoice}
              focusReturn={focusReturn}
              memory={memory}
              motion={motion}
            />
          );
        },
      },
    ],
  });
  return { audio, motion, places: source.places, programComes: () => program.comes?.() };
}

const explainedCards = new Map(
  frozenPack.phrases.map((card) => {
    const { male, female } = card.lines;
    const lines = { male: explained(male), female: explained(female) };
    return [card.id, { ...card, lines }] as const;
  }),
);

/** The frozen library, with a meaning for each word of the learner's lines. */
const withMeanings: ContentCatalog = {
  ...frozenCatalog,
  peekPhrase: (id) => explainedCards.get(id),
};

interface PageOf {
  tip: string;
  replies: number;
}

/** The frozen library, with this Tip and so many replies on every phrase. */
function withPage({ tip, replies }: PageOf): ContentCatalog {
  return {
    ...frozenCatalog,
    peekPhrase(id) {
      const card = phraseCard(id);
      return { ...card, tip, replyVariants: card.replyVariants.slice(0, replies) };
    },
  };
}

function explained(line: PhraseLine): PhraseLine {
  const words = lineWords(line).filter(({ isParticle }) => !isParticle);
  return { ...line, wordMeanings: words.map((_, index) => `word ${index + 1}`) };
}

function firstPhrase() {
  if (content.first === undefined) throw new Error("Home has no phrases");
  return content.first;
}

function syllablesOf({ id }: PhraseSummary): number {
  return phraseCard(id).lines.male.syllables.length;
}

function freeTopicPhrases(): readonly PhraseSummary[] {
  return frozenCatalog.topics
    .filter(({ access }) => access === "free")
    .flatMap(({ scenes }) => scenes.flatMap(({ phrases }) => phrases));
}

function phrase(meaning: string) {
  return page.getByRole("heading", { level: 2, name: asTitle(meaning), exact: true });
}

function play(meaning: string) {
  return page.getByRole("button", { name: `Play: ${meaning}` });
}

/** Which strokes of the Scene have their colour. */
function coloured(): readonly boolean[] {
  return [...document.querySelectorAll('[data-slot="scene-mark-stroke"]')].map(
    (stroke) => !stroke.classList.contains("stroke-stroke-locked"),
  );
}

function clipOf({ id }: PhraseSummary): string | undefined {
  return phraseCard(id).lines.male.clip?.url;
}

function previousPhrase() {
  return page.getByRole("button", { name: "Previous phrase" });
}

function nextPhrase() {
  return page.getByRole("button", { name: "Next phrase" });
}
