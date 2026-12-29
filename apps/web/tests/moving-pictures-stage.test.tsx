import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import {
  arrow,
  englishFirstKey,
  hear,
  movements,
  next,
  open,
  placesId,
  playAll,
  setId,
  setMotion,
  shown,
  stage,
  stageWord,
  step,
  useMovingPictures,
  word,
  wordNumber,
  wordsIn,
  yourTurn,
} from "./moving-pictures-harness.tsx";
import { changeSize } from "./screen-checks.ts";
import { holdAnimations } from "./stepped-motion.ts";

useMovingPictures("moving-pictures-stage-test");

test("Play all gives each word the whole screen: one voice, one movement, the Learner's turn, the next word", async () => {
  await setMotion("no-preference");
  const app = await open();
  await hear(app, "fast");
  await holdAnimations();
  const clips = app.audio.started.length;
  for (const [index, { meaning }] of wordsIn(setId).entries()) {
    if (index === 0) await playAll().click();
    await expect.poll(() => app.audio.started.length).toBe(clips + index + 1);
    const release = app.clock.hold();
    await expect.element(wordNumber(index + 1)).toBeVisible();
    expect(shown()).toHaveLength(1);
    expect(stageWord().element().textContent).toContain(meaning);
    expect([step(), next()]).toEqual(["0", "1"]);
    app.audio.setClipTime({ position: 0.02, length: 0.8 });
    await expect.poll(step).toBe("1");
    expect(movements()).not.toEqual([]);
    app.audio.finish();
    await expect.element(yourTurn()).toBeVisible();
    expect(step()).toBe("1");
    expect(app.audio.started).toHaveLength(clips + index + 1);
    release();
  }
  await expect.element(stage()).not.toBeInTheDocument();
  expect(app.audio.started).toHaveLength(clips + wordsIn(setId).length);
  await expect.element(playAll()).toHaveFocus();
});

test("the word follows the width of a phone that is turned during the Learner's turn", async () => {
  await page.viewport(640, 390);
  const app = await open({}, placesId);
  await playAll().click();
  await expect.poll(() => app.audio.started.length).toBe(1);
  app.clock.hold();
  app.audio.finish();
  await expect.element(yourTurn()).toBeVisible();
  expect(sizeOfWord()).toBe("phrase");
  await changeSize(320, 640);
  await expect.poll(sizeOfWord).toBe("long");
  const popup = stage().element();
  expect(popup.scrollWidth).toBeLessThanOrEqual(popup.clientWidth);
});

test("the picture of the first word is there before its voice, which starts without sound inside the tap", async () => {
  const app = await open();
  const release = app.clock.hold();
  await playAll().click();
  await expect.element(stage()).toBeVisible();
  expect(shown()).toHaveLength(1);
  expect(app.audio.prepared).toHaveLength(1);
  expect(app.audio.started).toHaveLength(0);
  await expect.element(stage().getByRole("button", { name: "Stop" })).toHaveFocus();
  release();
  await expect.poll(() => app.audio.started).toEqual(app.audio.prepared);
});

test("a tap on the word of the stage plays it once more with the second step, and not while it sounds", async () => {
  await setMotion("no-preference");
  const app = await open();
  await playAll().click();
  await expect.poll(() => app.audio.started.length).toBe(1);
  app.clock.hold();
  await stageWord().click();
  expect(app.audio.started).toHaveLength(1);
  for (const [taps, wanted] of ["1", "2", "1"].entries()) {
    if (taps > 0) await stageWord().click();
    await expect.poll(() => app.audio.started.length).toBe(taps + 1);
    app.audio.setClipTime({ position: 0.02, length: 0.8 });
    await expect.poll(step).toBe(wanted);
    app.audio.finish();
    await expect.element(yourTurn()).toBeVisible();
  }
  await expect.element(wordNumber(1)).toBeVisible();
});

test("the arrows of the stage lead to the word before and after, and end at the first and the last", async () => {
  const app = await open();
  await playAll().click();
  await expect.poll(() => app.audio.started.length).toBe(1);
  await expect.element(arrow("Word before")).toHaveAttribute("aria-disabled", "true");
  await arrow("Next word").click();
  await expect.poll(() => app.audio.started.length).toBe(2);
  await expect.element(wordNumber(2)).toBeVisible();
  await userEvent.keyboard("{ArrowRight}");
  await expect.poll(() => app.audio.started.length).toBe(3);
  await expect.element(wordNumber(3)).toBeVisible();
  await userEvent.keyboard("{ArrowLeft}");
  await expect.element(wordNumber(2)).toBeVisible();
  for (const at of [3, 4, 5, 6, 7, 8, 9, 10, 10]) {
    await userEvent.keyboard("{ArrowRight}");
    await expect.element(wordNumber(at)).toBeVisible();
  }
  await expect.element(arrow("Next word")).toHaveAttribute("aria-disabled", "true");
});

test.each([
  ["Stop", 390],
  ["Escape", 390],
  ["Escape", 1280],
])("%s at %s px stops the word and leads back to the list", async (way, width) => {
  await page.viewport(width, 800);
  const app = await open();
  await playAll().click();
  await expect.poll(() => app.audio.started.length).toBe(1);
  await (way === "Stop"
    ? stage().getByRole("button", { name: "Stop" }).click()
    : userEvent.keyboard("{Escape}"));
  await expect.element(stage()).not.toBeInTheDocument();
  expect(app.audio.stops).toBe(1);
  expect(app.router.state.location.pathname).toBe(`/phrases/words/${setId}`);
  await expect.element(playAll()).toHaveFocus();
});

test("a word that does not play on the stage is passed over, and the list says so in the end", async () => {
  const app = await open();
  await playAll().click();
  for (const [index] of wordsIn(setId).entries()) {
    await expect.poll(() => app.audio.started.length).toBe(index + 1);
    if (index === 1) app.audio.fail(new ClipPlaybackError("the clip"));
    else app.audio.finish();
  }
  await expect.element(stage()).not.toBeInTheDocument();
  await expect.element(page.getByText("1 word did not play.")).toBeVisible();
});

test("a Learner whose screen reader names the words hears them in the list", async () => {
  localStorage.setItem(englishFirstKey, "on");
  const app = await open();
  await playAll().click();
  await expect.poll(() => app.audio.started.length).toBe(1);
  await expect.element(word("big")).toHaveAttribute("aria-current", "true");
  await expect.element(stage()).not.toBeInTheDocument();
});

function sizeOfWord(): string | null | undefined {
  return stage().element().querySelector('[data-slot="tone-syllables"]')?.getAttribute("data-size");
}
