import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import { createStageMemory } from "../src/stage/stage-memory.ts";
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
  heardMeaning,
  mountAnswers,
  next,
  play,
} from "./answer-harness.tsx";
import { useRidePage } from "./ball-ride-harness.tsx";
import { boxOf, expectReadable, expectTargets, pressAtOnce, settle } from "./screen-checks.ts";

useRidePage([1280, 800]);

test("number keys wait for the clip, then pick, and Enter goes on to the next answer", async () => {
  const { audio } = mountAnswers({ onStage: true });
  await expect.element(heading("Where is the restroom?")).toBeVisible();
  await expect.poll(() => document.activeElement?.tagName).toBe("SECTION");
  expect(audio.started).toEqual([]);
  await userEvent.keyboard("1");
  await userEvent.keyboard("{Enter}");
  expect(choiceStates()).toEqual(["dim", "dim", "dim"]);
  expect(choices().map(keyOf)).toEqual([null, null, null]);

  await userEvent.keyboard(" ");
  await expect.element(play()).toHaveAttribute("aria-pressed", "true");
  await userEvent.keyboard("1");
  expect(choiceStates()).toEqual(["dim", "dim", "dim"]);
  audio.finish();
  await expect.poll(() => choices().map(keyOf)).toEqual(["1", "2", "3"]);
  await expect.element(page.getByRole("status")).toHaveTextContent("Now pick what it means.");

  const meaning = heardMeaning(audio);
  await userEvent.keyboard(`${choiceNames().indexOf(meaning) + 1}`);
  await expect.poll(resultText).toBe(`Right. They answered: ${meaning}`);
  await userEvent.keyboard("{Enter}");
  await expect.element(page.getByText("2 of 6")).toBeVisible();
  await expect.poll(() => audio.started).toHaveLength(2);
});

test("number keys do nothing while the focus is outside the question", async () => {
  const { audio } = mountAnswers({ onStage: true });
  await play().click();
  audio.finish();
  await expect.poll(choiceStates).toEqual(["live", "live", "live"]);
  const { activeElement } = document;
  page.getByRole("link", { name: "Close" }).element().focus();
  expect(document.activeElement).not.toBe(activeElement);
  await userEvent.keyboard("1");
  expect(choiceStates()).toEqual(["live", "live", "live"]);
});

test("a wrong pick is marked, and the title, choices and Play keep their places", async () => {
  const mounted = mountAnswers({ onStage: true });
  await play().click();
  mounted.audio.finish();
  await expect.poll(choiceStates).toEqual(["live", "live", "live"]);
  await settle(mainOf());
  const before = places();
  const meaning = heardMeaning(mounted.audio);
  const picked = choiceNames().find((name) => name !== meaning) ?? "";
  await choice(picked).click();
  await expect.poll(resultText).toBe(`Not quite. They answered: ${meaning} You picked: ${picked}`);
  await settle(mainOf());
  expect(places()).toEqual(before);
  expect(choiceStates().toSorted()).toEqual(["out", "picked", "right"]);
});

test("Slower plays the answer slowly at once, before the pick too, and goes off when it ends", async () => {
  const mounted = mountAnswers({ onStage: true });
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
  await slower.click();
  await expect.element(slower).toHaveAttribute("aria-pressed", "true");
  expect(audio.started.slice(heard)).toEqual([clip]);
  expect(audio.speed).toBe(0.75);
  await slower.click();
  expect(audio.speed).toBe(1);
  await slower.click();
  expect(audio.speed).toBe(0.75);
  expect(audio.started.slice(heard)).toEqual([clip, clip]);
  audio.finish();
  await expect.element(slower).toHaveAttribute("aria-pressed", "false");
  await play().click();
  expect(audio.speed).toBe(1);
  audio.finish();
  await next().click();
  await answer(mounted, true);
  expect(audio.speed).toBe(1);
  await expect.element(slower).toHaveAttribute("aria-pressed", "false");
});

test("after Slower another voice waits for Play and speaks at its real speed", async () => {
  const mounted = mountAnswers({ onStage: true });
  const { audio } = mounted;
  await answer(mounted);
  await page.getByRole("button", { name: "Slower" }).click();
  audio.finish();
  const started = audio.started.length;
  await page.getByRole("button", { name: "Female", exact: true }).click();
  const other = page.getByRole("button", { name: "Play the answer, female voice" });
  await expect.element(other).toHaveAttribute("aria-pressed", "false");
  expect(audio.started).toHaveLength(started);
  await other.click();
  expect(audio.started).toHaveLength(started + 1);
  expect(audio.speed).toBe(1);
});

test("the other voice says the same answer", async () => {
  const { audio } = mountAnswers({ onStage: true });
  await play().click();
  const meaning = heardMeaning(audio);
  const first = audio.started.at(-1);
  await page.getByRole("button", { name: "Female", exact: true }).click();
  await expect.poll(() => audio.started.at(-1)).not.toBe(first);
  expect(heardMeaning(audio)).toBe(meaning);
  await expect
    .element(page.getByRole("button", { name: "Play the answer, female voice" }))
    .toBeVisible();
});

test("a clip that cannot load says so, Space tries again, and Skip leaves it out", async () => {
  const { audio } = mountAnswers({ onStage: true });
  await play().click();
  audio.fail(new ClipPlaybackError("clip"));
  await expect.element(page.getByRole("alert")).toBeVisible();
  await userEvent.keyboard(" ");
  await expect.poll(() => audio.started).toHaveLength(2);
  audio.fail(new ClipPlaybackError("clip"));
  await page.getByRole("button", { name: "Skip" }).click();
  await expect.element(page.getByText("1 of 5")).toBeVisible();
});

test("Escape closes, and the exercise opens again at the same answer, silently", async () => {
  const mounted = mountAnswers({ onStage: true, memory: createStageMemory() });
  const { audio, routes } = mounted;
  await answer(mounted);
  await userEvent.keyboard("{Enter}");
  await expect.element(page.getByText("2 of 6")).toBeVisible();
  await expect.poll(() => audio.started).toHaveLength(2);
  await userEvent.keyboard("{Escape}");
  await expect.element(page.getByText("Phrases", { exact: true })).toBeVisible();
  routes.router.history.push("/answers");
  await expect.element(page.getByText("2 of 6")).toBeVisible();
  expect(audio.started).toHaveLength(2);
});

test("a run that was left on a phone goes on here in the voice of its open answer", async () => {
  const memory = createStageMemory();
  const phone = mountAnswers({ memory });
  await answer(phone);
  await next().click();
  await expect.element(page.getByText("2 of 6")).toBeVisible();
  phone.routes.unmount();
  mountAnswers({ onStage: true, memory });
  await expect.element(page.getByText("2 of 6")).toBeVisible();
  await expect
    .element(page.getByRole("button", { name: "Male", exact: true }))
    .toHaveAttribute("aria-pressed", "true");
});

test("a kept run with a phrase that is closed by now is dropped", async () => {
  const memory = createStageMemory();
  const { routes } = mountAnswers({ onStage: true, memory });
  await expect.element(page.getByText("1 of 6")).toBeVisible();
  routes.unmount();
  mountAnswers({
    onStage: true,
    memory,
    source: { met: cardsOf(["takeaway", "check-bill", "pay-cash"]), starters: [] },
  });
  await expect.element(page.getByText("1 of 3")).toBeVisible();
});

test("skipping every answer leaves, and the next visit starts a new run", async () => {
  const source = { met: cardsOf(["takeaway", "check-bill", "pay-cash"]), starters: [] };
  const { audio, routes } = mountAnswers({ onStage: true, source });
  await play().click();
  for (const count of ["1 of 3", "1 of 2", "1 of 1"]) {
    await expect.element(page.getByText(count)).toBeVisible();
    await expect.element(play()).toHaveAttribute("aria-pressed", "true");
    audio.fail(new ClipPlaybackError("clip"));
    await page.getByRole("button", { name: "Skip" }).click();
  }
  await expect.element(page.getByText("Phrases", { exact: true })).toBeVisible();
  routes.router.history.push("/answers");
  await expect.element(page.getByText("1 of 3")).toBeVisible();
});

test("another run keeps the voice that the Learner chose", async () => {
  const met = cardsOf([...askedIds, "less-sweet"]);
  const mounted = mountAnswers({ onStage: true, source: { met, starters: [] } });
  await answer(mounted);
  await next().click();
  await page.getByRole("button", { name: "Female", exact: true }).click();
  for (let index = 1; index < 6; index += 1) {
    await expect.element(page.getByText(`${index + 1} of 6`)).toBeVisible();
    await answer(mounted);
    await next().click();
  }
  await page.getByRole("button", { name: /^More answers/ }).click();
  await expect
    .element(page.getByRole("button", { name: "Play the answer, female voice" }))
    .toBeVisible();
});

test("the end names the missed answers and asks them again", async () => {
  const mounted = mountAnswers({ onStage: true });
  const meanings = await finishRound(mounted, 6, new Set([0]));
  await expect.element(heading("One to hear again")).toHaveFocus();
  await expect.element(page.getByText(meanings[0] ?? "", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: /^Try 1 again/ }).click();
  await expect.element(page.getByText("1 of 1")).toBeVisible();
  await expect
    .element(page.getByRole("button", { name: "Play the answer, female voice" }))
    .toBeVisible();
  await answer(mounted);
  await next().click();
  await expect.element(heading("You got all six. One of them needed another try.")).toHaveFocus();
});

test("Enter tries again and then leads to the next phrase, but not right after the last Next", async () => {
  const mounted = mountAnswers({
    onStage: true,
    source: { met: cardsOf(["takeaway", "check-bill", "pay-cash"]), starters: [] },
  });
  const { motion } = mounted;
  await answer(mounted, true);
  await next().click();
  await expect.element(page.getByText("2 of 3")).toBeVisible();
  await answer(mounted);
  await next().click();
  await expect.element(page.getByText("3 of 3")).toBeVisible();
  await answer(mounted);
  await userEvent.keyboard("{Enter}{Enter}");
  await expect.element(heading("One to hear again")).toHaveFocus();
  motion.advance();
  motion.advance(500);
  pressAtOnce("Enter");
  await expect.element(page.getByText("1 of 1")).toBeVisible();
  await answer(mounted);
  await userEvent.keyboard("{Enter}");
  await expect.element(heading("You got all three. One of them needed another try.")).toHaveFocus();
  motion.advance();
  motion.advance(500);
  await expect.element(page.getByRole("link", { name: /^Go to your next phrase/ })).toBeVisible();
  pressAtOnce("Enter");
  await expect.poll(() => mounted.routes.router.state.location.pathname).toBe("/");
});

test.each([
  [1024, 768],
  [1280, 660],
  [1920, 1080],
])("at %ix%i everything fits without scrolling, in both themes", async (width, height) => {
  await page.viewport(width, height);
  const mounted = mountAnswers({ onStage: true });
  await answer(mounted, true);
  const main = mainOf();
  await settle(main);
  expect(main.scrollHeight).toBeLessThanOrEqual(main.clientHeight);
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width);
  expect(main.scrollWidth).toBeLessThanOrEqual(main.clientWidth);
  expectTargets(main);
  expectReadable(main, large);
  document.documentElement.classList.add("dark");
  expectReadable(main, large);
});

const large = '[data-slot="tone-syllable-text"], h1';

function keyOf(one: Element): string | null {
  return one.getAttribute("aria-keyshortcuts");
}

/** What a screen reader reads when the focus moves to the result. */
function resultText(): string | null | undefined {
  return document.activeElement?.querySelector(".sr-only")?.textContent;
}

function mainOf(): Element {
  return page.getByRole("main").element();
}

function places(): number[][] {
  return [heading("Where is the restroom?").element(), ...choices(), play().element()].map(
    (part) => {
      const { left, top, height } = boxOf(part);
      return [left, top, height].map(Math.round);
    },
  );
}
