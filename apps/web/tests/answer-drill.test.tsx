import { afterEach, expect, test } from "vitest";
import { cdp, page, userEvent } from "vitest/browser";
import { howItWorks } from "../src/features/answer-drill/answers-words.ts";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import {
  answer,
  askedIds,
  cardsOf,
  choice,
  choiceNames,
  choices,
  choiceStates,
  finishRound,
  heading,
  hear,
  heardMeaning,
  mountAnswers,
  next,
  play,
} from "./answer-harness.tsx";
import { slot, useRidePage } from "./ball-ride-harness.tsx";
import { FakeRideMotion } from "./fake-ride-motion.ts";
import {
  boxOf,
  expectCoversNothing,
  expectNoHorizontalOverflow,
  expectReadable,
  expectTargets,
  framesPassed,
  pressButton,
  changeSize,
  settle,
} from "./screen-checks.ts";
import { zoomText } from "./zoom-text.ts";

/** A shorter round, for what does not depend on its length. */
const threeIds = ["takeaway", "check-bill", "pay-cash"];

useRidePage();

afterEach(async () => {
  await setMotion("reduce");
});

test.each([
  [320, 568],
  [375, 553],
  [375, 629],
  [390, 664],
])("at %i x %i the hint about silent mode covers nothing", async (width, height) => {
  await page.viewport(width, height);
  const { audio, motion } = mountAnswers();
  await play().click();
  await expect.element(play()).toHaveAttribute("aria-pressed", "true");
  for (const position of [0.05, 0.1, 0.15]) {
    audio.setClipTime({ position, length: 4 });
    motion.advance(50);
  }
  const hint = page.getByText("Can't hear it? Check volume or silent mode");
  await expect.element(hint).toBeVisible();
  expectCoversNothing(hint.element());
});

test.each([false, true])(
  "a phrase for real danger says so here as on its own page, on a desktop: %s",
  async (onStage) => {
    if (onStage) await page.viewport(1280, 800);
    const [first, ...others] = cardsOf(askedIds);
    if (first === undefined) throw new Error("no phrase to ask about");
    const met = [{ ...first, id: "help-me", meaning: "Please help me!" }, ...others];
    const mounted = mountAnswers({ source: { met, starters: [] }, onStage });
    const warning = page.getByText("Only for real danger");
    await expect.element(heading("Please help me!")).toBeVisible();
    await expect.element(warning).toBeVisible();
    await answer(mounted);
    await next().click();
    await expect.element(heading("Please help me!")).not.toBeInTheDocument();
    await expect.element(warning).not.toBeInTheDocument();
  },
);

test("the first answer waits silently, and nothing gives it away", async () => {
  const { audio, motion } = mountAnswers();
  await expect.element(heading("Where is the restroom?")).toBeVisible();
  await expect.element(page.getByText("You ask", { exact: true })).toBeVisible();
  await expect.element(page.getByText("1 of 6")).toBeVisible();
  motion.advance();
  motion.advance(5000);
  expect(audio.started).toEqual([]);
  expect(mainOf().querySelector(spoken)).toBeNull();
  expect(choiceStates()).toEqual(["dim", "dim", "dim"]);
  await expect.element(page.getByRole("group", { name: howItWorks })).toBeVisible();
  await choice(choiceNames()[0] ?? "").click({ force: true });
  expect(choiceStates()).toEqual(["dim", "dim", "dim"]);
});

test("the choices wake when the clip ends, and a screen reader hears so", async () => {
  const mounted = mountAnswers();
  await expect.element(play()).toBeVisible();
  const status = page.getByRole("status");
  await expect.element(status).toHaveTextContent("");
  for (const one of choices()) expect(one.getAttribute("aria-disabled")).toBe("true");
  await hear(mounted);
  for (const one of choices()) expect(one.getAttribute("aria-disabled")).toBe("false");
  await expect.element(status).toHaveTextContent("Now pick what it means.");
});

test("a right pick shows the words with their meanings, and Next plays the next answer", async () => {
  await page.viewport(390, 844);
  const mounted = mountAnswers();
  const { audio, motion } = mounted;
  const meaning = await hear(mounted);
  await settle(mainOf());
  const before = places();
  await choice(meaning).click();
  await expect
    .poll(() => document.activeElement?.textContent)
    .toContain(`They answered: ${meaning}`);
  await settle(mainOf());
  expect(places()).toEqual(before);
  expect(choiceNames()).toContain(`${meaning} Correct answer`);
  expect(choiceStates().toSorted()).toEqual(["out", "out", "right"]);
  expect(mainOf().querySelectorAll(spoken).length).toBeGreaterThan(0);
  expect(audio.started).toHaveLength(1);

  await pressButton(next());
  await expect.element(page.getByText("2 of 6")).toBeVisible();
  await expect.element(page.getByRole("group", { name: "What did they answer?" })).toBeVisible();
  expect(audio.started).toHaveLength(1);
  motion.advance();
  motion.advance(700);
  await expect.poll(() => audio.started.length).toBe(2);
  await expect
    .element(page.getByRole("button", { name: "Play the answer, male voice" }))
    .toHaveAttribute("aria-pressed", "true");
});

test("a tap on Stop leaves choices to pick, also in the first hearing", async () => {
  const { audio } = mountAnswers();
  await pressButton(play());
  await expect.element(play()).toHaveAttribute("aria-pressed", "true");
  expect(choiceStates()).not.toContain("live");
  await pressButton(play());
  await expect.element(play()).toHaveAttribute("aria-pressed", "false");
  await expect.poll(choiceStates).toEqual(["live", "live", "live"]);
  expect(audio.started).toHaveLength(1);
});

test("a wrong pick says what they answered and what was picked", async () => {
  const mounted = mountAnswers();
  const meaning = await hear(mounted);
  const picked = choiceNames().find((name) => name !== meaning) ?? "";
  await choice(picked).click();
  await expect
    .poll(() => document.activeElement?.querySelector(".sr-only")?.textContent)
    .toBe(`Not quite. They answered: ${meaning} You picked: ${picked}`);
  expect(choiceStates().toSorted()).toEqual(["out", "picked", "right"]);
  expect(choiceNames()).toContain(`${picked} Your pick, not right`);
  await expect.element(page.getByText("You picked", { exact: true })).toBeVisible();
  await expect.element(page.getByText("The answer", { exact: true })).toBeVisible();
  expect(mounted.missed.read()).toEqual([["where-toilet", meaning]]);
});

test("after the pick the own line of the Learner shows in Thai sounds, and plays in their voice", async () => {
  const mounted = mountAnswers();
  const { audio } = mounted;
  const own = page.getByRole("button", { name: /^Play your line: / });
  await page.viewport(390, 844);
  await expect.element(play()).toBeVisible();
  await expect.element(own).not.toBeInTheDocument();
  await answer(mounted);
  await expect.element(own).toBeVisible();
  const said = page.getByRole("heading", { level: 1 }).element().textContent;
  const card = cardsOf(askedIds).find(({ meaning }) => meaning === said);
  const sounds = card?.lines.male.syllables.map(({ soundSpelling }) => soundSpelling).join("");
  expect(own.element().textContent?.replaceAll("-", "")).toBe(sounds);
  await own.click();
  await expect.element(own).toHaveAttribute("aria-pressed", "true");
  expect(audio.started.at(-1)).toBe(card?.lines.male.clip?.url);
  audio.finish();
  await expect.element(own).toHaveAttribute("aria-pressed", "false");
});

test.each([
  [320, 568],
  [390, 664],
])("on a low %i x %i screen the own line stands under the choices", async (width, height) => {
  await page.viewport(width, height);
  await answer(mountAnswers());
  const own = page.getByRole("button", { name: /^Play your line: / });
  await expect.poll(() => own.query()?.textContent ?? "").toMatch(/^You (ask|say)/);
  await expect
    .poll(() => choices().every((one) => boxOf(one).bottom <= boxOf(own.element()).top))
    .toBe(true);
});

test("Slower plays the answer slowly at once, before the pick too, and goes off when it ends", async () => {
  const mounted = mountAnswers();
  const { audio } = mounted;
  const slower = page.getByRole("button", { name: "Slower" });
  await expect.element(play()).toBeVisible();
  await slower.click();
  expect(audio.speed).toBe(0.75);
  expect(audio.started).toHaveLength(1);
  audio.finish();
  await expect.element(slower).toHaveAttribute("aria-pressed", "false");
  await expect.poll(choiceStates).toEqual(["live", "live", "live"]);
  await choice(heardMeaning(audio)).click();
  await expect.element(next()).toBeVisible();
  const heard = audio.started.length;
  const clip = audio.started.at(-1);
  await pressButton(slower);
  await expect.element(slower).toHaveAttribute("aria-pressed", "true");
  expect(audio.started.slice(heard)).toEqual([clip]);
  expect(audio.speed).toBe(0.75);
  await pressButton(slower);
  expect(audio.speed).toBe(1);
  await pressButton(slower);
  expect(audio.speed).toBe(0.75);
  expect(audio.started.slice(heard)).toEqual([clip, clip]);
  audio.finish();
  await expect.element(slower).toHaveAttribute("aria-pressed", "false");
  await pressButton(play());
  expect(audio.speed).toBe(1);
  audio.finish();
  await pressButton(next());
  await answer(mounted, true);
  expect(audio.speed).toBe(1);
  await expect.element(slower).toHaveAttribute("aria-pressed", "false");
});

test("a clip that cannot load offers Try again and Skip, and a skipped answer leaves the count", async () => {
  const { audio } = mountAnswers();
  await pressButton(play());
  audio.fail(new ClipPlaybackError("clip"));
  await expect.element(page.getByRole("alert")).toHaveTextContent("Couldn't play this answer.");
  await page.getByRole("button", { name: "Try again" }).click();
  expect(audio.started).toHaveLength(2);
  audio.fail(new ClipPlaybackError("clip"));
  await page.getByRole("button", { name: "Skip" }).click();
  await expect.element(page.getByText("1 of 5")).toBeVisible();
});

test("the end lists the missed answers, plays them, and asks only them again in another order and voice", async () => {
  const mounted = mountAnswers();
  const { audio, missed } = mounted;
  const meanings = await finishRound(mounted, 6, new Set([1, 4]));
  await expect.element(heading("Two to hear again")).toHaveFocus();
  expect(missed.read().length).toBe(2);
  expect(document.querySelectorAll('[data-slot="missed-answer"]')).toHaveLength(2);
  expect(answerStates()).toEqual(statesWith("missed"));
  const row = page.getByRole("button", { name: new RegExp(`^Play: ${escaped(meanings[1])}`) });
  await row.click();
  await expect.element(row).toHaveAttribute("aria-pressed", "true");
  expect(heardMeaning(audio)).toBe(meanings[1]);
  const missedClip = audio.started.at(-1);

  await page.getByRole("button", { name: "Try 2 again" }).click();
  await expect.element(page.getByText("1 of 2")).toBeVisible();
  expect(await answer(mounted)).toBe(meanings[4]);
  await pressButton(next());
  expect(await answer(mounted)).toBe(meanings[1]);
  expect(audio.started.at(-1)).not.toBe(missedClip);
  await pressButton(next());
  await expect.element(heading("You got all six. Two of them needed another try.")).toHaveFocus();
  await expect.element(page.getByText("You will hear these two again later.")).toBeVisible();
  expect(answerStates()).toEqual(statesWith("later"));
  expect(missed.read().length).toBe(2);
  await expect
    .element(page.getByRole("link", { name: "Done" }))
    .toHaveAttribute("href", "/phrases");

  expect(document.querySelectorAll('[data-slot="missed-answer"]')).toHaveLength(2);
});

test("a tap on Slower before the clip starts by itself does not stop it", async () => {
  const mounted = mountAnswers();
  const { audio, motion } = mounted;
  await answer(mounted);
  await expect.element(page.getByText("They answered", { exact: true })).toBeVisible();
  await pressButton(next());
  await expect.element(page.getByText("2 of 6")).toBeVisible();
  await expect.element(page.getByText("They answered", { exact: true })).not.toBeInTheDocument();
  const before = audio.started.length;
  await page.getByRole("button", { name: "Slower" }).click();
  motion.advance();
  motion.advance(700);
  await expect.element(play()).toHaveAttribute("aria-pressed", "true");
  expect(audio.started).toHaveLength(before + 1);
  expect(audio.speed).toBe(0.75);
});

test.each([false, true])(
  "at the end More answers leads on while there are new phrases, on a desktop: %s",
  async (onStage) => {
    const met = cardsOf([...askedIds, "less-sweet"]);
    const mounted = mountAnswers({ onStage, source: { met, starters: [] } });
    await finishRound(mounted, 6);
    const more = page.getByRole("button", { name: /^More answers/ });
    await expect.element(more).toBeVisible();
    const done = page.getByRole("link", { name: /^Done/ });
    expect(more.element().compareDocumentPosition(done.element())).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    await more.click();
    await expect.element(page.getByText("1 of 6")).toBeVisible();
  },
);

test("the next visit after a bad run asks the other answers, and the missed ones stay on the list", async () => {
  const mounted = mountAnswers({ source: { met: cardsOf(threeIds), starters: [] } });
  const { audio, missed, routes } = mounted;
  const first = await finishRound(mounted, 3, new Set([0, 1, 2]));
  await page.getByRole("button", { name: "Try 3 again" }).click();
  await finishRound(mounted, 3);
  await expect.element(heading("You got all three after another try")).toHaveFocus();
  const started = audio.started.length;
  await expect
    .element(page.getByRole("link", { name: "Go to your next phrase" }))
    .toHaveAttribute("href", "/");
  await expect.element(page.getByRole("button", { name: "More answers" })).not.toBeInTheDocument();
  await page.getByRole("link", { name: "Done" }).click();
  await expect.element(page.getByText("Phrases", { exact: true })).toBeVisible();
  routes.router.history.push("/answers");
  await expect.element(page.getByText("1 of 3")).toBeVisible();
  expect(audio.started).toHaveLength(started);
  const second = await finishRound(mounted, 3);
  expect(second.filter((meaning) => first.includes(meaning))).toEqual([]);
  await expect.element(heading("All three were right")).toHaveFocus();
  expect(
    missed
      .read()
      .map(([, meaning]) => meaning)
      .toSorted(),
  ).toEqual(first.toSorted());
});

test("a double tap on the last Next stays at the end", async () => {
  const mounted = mountAnswers({ source: { met: cardsOf(threeIds), starters: [] } });
  for (const place of [2, 3]) {
    await answer(mounted);
    await pressButton(next());
    await expect.element(page.getByText(`${place} of 3`)).toBeVisible();
  }
  await answer(mounted);
  await next().dblClick();
  await expect.element(heading("All three were right")).toBeVisible();
  expect(mounted.routes.router.state.location.pathname).toBe("/answers");
});

test("with reduced motion the ball stays on Play", async () => {
  const { audio, motion } = mountAnswers({ motion: new FakeRideMotion(true) });
  await pressButton(play());
  await expect.element(play()).toHaveAttribute("aria-pressed", "true");
  audio.setClipTime({ position: 0.5, length: 2 });
  motion.advance(50);
  await expect.poll(() => slot("sound-ring")).toBeDefined();
  await expect.element(play()).toHaveAttribute("data-ball", "home");
});

test("an exercise that was left goes on at the same answer, silently, and a finished one starts again", async () => {
  const mounted = mountAnswers({
    source: { met: cardsOf(threeIds), starters: [] },
  });
  const { audio, routes } = mounted;
  await answer(mounted);
  await pressButton(next());
  await expect.element(page.getByText("2 of 3")).toBeVisible();
  const asked = page.getByRole("heading", { level: 1 }).element().textContent;
  const started = audio.started.length;
  routes.router.history.push("/phrases");
  await expect.element(page.getByText("Phrases", { exact: true })).toBeVisible();
  routes.router.history.push("/answers");
  await expect.element(page.getByText("2 of 3")).toBeVisible();
  await expect.element(heading(asked)).toBeVisible();
  expect(audio.started).toHaveLength(started);
  await pressButton(play());
  audio.finish();
  await expect.poll(choiceStates).toEqual(["live", "live", "live"]);
  await pressButton(choice(heardMeaning(audio)));
  await pressButton(next());
  await expect.element(page.getByText("3 of 3")).toBeVisible();
  await answer(mounted);
  await pressButton(next());
  routes.router.history.push("/phrases");
  await expect.element(page.getByText("Phrases", { exact: true })).toBeVisible();
  routes.router.history.push("/answers");
  await expect.element(page.getByText("1 of 3")).toBeVisible();
});

test("a Learner who met too few phrases reads what to do first, and can go there or close", async () => {
  mountAnswers({ source: { met: cardsOf(["takeaway"]), starters: cardsOf(askedIds) } });
  await expect.element(page.getByText(/^You say something, a Thai person answers/)).toBeVisible();
  await expect
    .element(page.getByRole("link", { name: "Go to your next phrase" }))
    .toHaveAttribute("href", "/");
  await expect
    .element(page.getByRole("link", { name: "Close" }))
    .toHaveAttribute("href", "/phrases");
});

test.each([
  [360, 740, 1],
  [390, 664, 1],
  [375, 553, 1],
  [390, 844, 2],
  [320, 640, 2],
])("at %ix%i and %ix text everything fits, in both themes", async (width, height, zoom) => {
  await page.viewport(width, height);
  const mounted = mountAnswers({ source: { met: cardsOf(askedIds.toReversed()), starters: [] } });
  if (zoom > 1) await zoomText(zoom);
  await expect.element(play()).toBeVisible();
  await settle(mainOf());
  expectNoHorizontalOverflow(mainOf());
  const meaning = await answer(mounted, true);
  await settle(mainOf());
  expectNoHorizontalOverflow(mainOf());
  expectTargets(mainOf());
  expectReadable(mainOf(), large);
  document.documentElement.classList.add("dark");
  expectReadable(mainOf(), large);
  await expect.element(next()).toBeInViewport();
  const footer = boxOf(slot("screen-footer")).top;
  const shown = zoom === 1 ? choice(`${meaning} Correct answer`).element() : slot("large-result");
  expect(boxOf(shown).top).toBeGreaterThanOrEqual(0);
  expect(boxOf(shown).bottom).toBeLessThanOrEqual(footer);
});

test("an answer with ká says why, once in a run, over the buttons on a low phone", async () => {
  await page.viewport(390, 664);
  const mounted = mountAnswers();
  const told: string[] = [];
  const room: number[] = [];
  for (let index = 0; index < 6; index += 1) {
    await expect.element(page.getByText(`${index + 1} of 6`)).toBeVisible();
    await answer(mounted);
    await settle(mainOf());
    for (const why of page.getByText(/women say ká\.$/).elements()) {
      told.push(why.textContent);
      room.push(boxOf(why).top, boxOf(slot("screen-footer")).top - boxOf(why).bottom);
    }
    await pressButton(next());
  }
  expect(told).toEqual(["After ná, women say ká."]);
  expect(Math.min(...room)).toBeGreaterThanOrEqual(0);
});

test("at 200% zoom the result is still in sight once the page is quiet, with motion", async () => {
  await setMotion("no-preference");
  await page.viewport(195, 422);
  const mounted = mountAnswers();
  let place = 0;
  for (const [width, height] of [
    [195, 422],
    [180, 360],
    [160, 320],
  ] as const) {
    await changeSize(width, height);
    for (const isWrong of [false, true]) {
      place += 1;
      await expect.element(page.getByText(`${place} of 6`)).toBeVisible();
      await answer(mounted, isWrong);
      for (const movement of mainOf().getAnimations({ subtree: true })) movement.finish();
      await settle(mainOf());
      await framesPassed();
      const result = boxOf(slot("large-result"));
      expect(result.top, `${width} x ${height}`).toBeGreaterThanOrEqual(0);
      expect(result.bottom, `${width} x ${height}`).toBeLessThanOrEqual(
        boxOf(slot("screen-footer")).top,
      );
      await pressButton(next());
    }
  }
});

test("with large text the page goes to the result in one movement", async () => {
  await page.viewport(320, 640);
  const mounted = mountAnswers({ motion: new FakeRideMotion(true) });
  await zoomText(2);
  await hear(mounted);
  await framesPassed();
  const tops: number[] = [];
  const keepTop = () => {
    const [result] = mainOf().querySelectorAll('[data-slot="large-result"]');
    if (result !== undefined) tops.push(boxOf(result).top);
  };
  document.addEventListener("scroll", keepTop);
  await choice(choiceNames()[0] ?? "").click();
  await expect.element(next()).toBeVisible();
  await framesPassed();
  await framesPassed();
  document.removeEventListener("scroll", keepTop);
  expect(tops.length).toBeGreaterThan(0);
  for (const top of tops) expect(top).toBeGreaterThanOrEqual(0);
});

async function setMotion(value: "reduce" | "no-preference") {
  await cdp().send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value }],
  });
}

/** What shows the words of an answer. */
const spoken = '[lang="th"], [data-slot="tone-syllable-text"]';

test("on a short phone the right choice stands over the buttons after every pick, wherever it is", async () => {
  await page.viewport(375, 553);
  const seen = new Set<number>();
  const mounted = mountAnswers({ random: counting() });
  for (let index = 0; index < 6; index += 1) {
    await expect.element(page.getByText(`${index + 1} of 6`)).toBeVisible();
    const meaning = await answer(mounted, true);
    const right = choice(`${meaning} Correct answer`).element();
    seen.add(choices().indexOf(right));
    await settle(mainOf());
    await expect
      .poll(() => boxOf(right).bottom)
      .toBeLessThanOrEqual(boxOf(slot("screen-footer")).top);
    expect(boxOf(right).top).toBeGreaterThanOrEqual(0);
    await pressButton(next());
  }
  expect(seen).toEqual(new Set([0, 1, 2]));
});

test.each([
  [390, 664],
  [360, 600],
  [375, 553],
  [320, 568],
])(
  "at %ix%i a wrong pick stands beside the right choice, both over the buttons",
  async (width, height) => {
    await page.viewport(width, height);
    const met = cardsOf(askedIds).map((card) => ({
      ...card,
      meaning: "A phrase that is so long that it needs three whole rows here, please.",
    }));
    const mounted = mountAnswers({ random: counting(), source: { met, starters: [] } });
    const hidden: string[] = [];
    for (let index = 0; index < 6; index += 1) {
      await expect.element(page.getByText(`${index + 1} of 6`)).toBeVisible();
      const meaning = await hear(mounted);
      const others = choiceNames().filter((name) => name !== meaning);
      await pressButton(choice(others[index % 2] ?? ""));
      await expect.element(next()).toBeVisible();
      await settle(mainOf());
      await framesPassed();
      const pair = [
        choice(`${meaning} Correct answer`).element(),
        mainOf().querySelector('[data-result="picked"]'),
      ];
      for (const one of pair) {
        if (one === null) throw new Error("the page does not show what was picked");
        const { top, bottom } = boxOf(one);
        if (top < 0 || bottom > clearOfButtons()) hidden.push(`${index + 1}: ${one.textContent}`);
      }
      await pressButton(next());
    }
    expect(hidden).toEqual([]);
  },
);

test.each([
  [390, 664, 1.5],
  [320, 568, 2],
])(
  "at %ix%i and %sx text the choices come into sight once the answer was heard",
  async (width, height, zoom) => {
    await page.viewport(width, height);
    const mounted = mountAnswers({ motion: new FakeRideMotion(true) });
    await zoomText(zoom);
    await expect.element(play()).toBeVisible();
    expect(firstChoice().bottom).toBeGreaterThan(buttonsTop());
    expect(choices().map(isCentred)).toEqual([true, true, true]);
    await hear(mounted);
    await expect.poll(() => firstChoice().bottom <= buttonsTop()).toBe(true);
    expect(firstChoice().top).toBeGreaterThanOrEqual(0);
  },
);

test("the focus follows the buttons when a clip fails, before and after the pick", async () => {
  const mounted = mountAnswers();
  const { audio } = mounted;
  await pressButton(play());
  audio.fail(new ClipPlaybackError("clip"));
  const again = page.getByRole("button", { name: "Try again" });
  await expect.element(again).toHaveFocus();
  await pressButton(again);
  await expect.element(play()).toHaveFocus();
  audio.fail(new ClipPlaybackError("clip"));
  await expect.element(again).toHaveFocus();
  await pressButton(again);
  audio.finish();
  await expect.poll(choiceStates).toEqual(["live", "live", "live"]);
  await pressButton(choice(heardMeaning(audio)));
  await pressButton(play());
  audio.fail(new ClipPlaybackError("clip"));
  await expect.element(again).toHaveFocus();
});

test("with six missed answers each one that takes the focus stands over the buttons", async () => {
  await page.viewport(375, 553);
  const mounted = mountAnswers();
  await finishRound(mounted, 6, new Set([0, 1, 2, 3, 4, 5]));
  await expect.element(heading("Six to hear again")).toHaveFocus();
  for (let index = 0; index < 6; index += 1) {
    await userEvent.keyboard("{Tab}");
    const row = document.activeElement?.closest('[data-slot="missed-answer"]');
    if (row === null || row === undefined) throw new Error("the focus is not on a missed answer");
    expect(boxOf(row).bottom).toBeLessThanOrEqual(boxOf(slot("screen-footer")).top);
    expect(boxOf(row).top).toBeGreaterThanOrEqual(0);
  }
});

const large = '[data-slot="tone-syllable-text"], h1';

function mainOf(): Element {
  return page.getByRole("main").element();
}

/** Whether the text of a choice has the same space over and under it. */
function isCentred(one: Element): boolean {
  const [text] = one.children;
  if (text === undefined) throw new Error("the choice has no text");
  const [inner, outer] = [boxOf(text), boxOf(one)];
  return Math.abs(inner.top - outer.top - (outer.bottom - inner.bottom)) < 2;
}

function firstChoice() {
  return boxOf(choices()[0] ?? mainOf());
}

function buttonsTop(): number {
  return boxOf(slot("screen-footer")).top;
}

/** Where the page ends for the eye: over the fade above the buttons, which goes at the end of the page. */
function clearOfButtons(): number {
  const { scrollHeight, clientHeight, scrollTop } = document.documentElement;
  return buttonsTop() - (scrollHeight - clientHeight - scrollTop < 1 ? 0 : fade);
}

const fade = 24;

function places(): number[][] {
  return [page.getByRole("heading", { level: 1 }).element(), ...choices()].map((part) => {
    const { left, top, height } = boxOf(part);
    return [left, top, height].map(Math.round);
  });
}

function statesWith(state: "missed" | "later") {
  return ["understood", state, "understood", "understood", state, "understood"];
}

function answerStates() {
  return [...document.querySelectorAll("[data-answer]")].map((bar) =>
    bar.getAttribute("data-answer"),
  );
}

function escaped(text = ""): string {
  return text.replaceAll(/[.?]/g, String.raw`\$&`);
}

/** Numbers that jump about and are the same in every run of the test. */
function counting(): () => number {
  let seed = 0;
  return () => (seed = (seed + 0.618) % 1);
}
