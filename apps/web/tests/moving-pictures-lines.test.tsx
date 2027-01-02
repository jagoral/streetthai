import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import { boxOf, expectNoOverlap, framesPassed } from "./screen-checks.ts";
import { holdAnimations } from "./stepped-motion.ts";
import { zoomText } from "./zoom-text.ts";
import {
  actionsId,
  clickWithoutScroll,
  clipOfUse,
  clock,
  content,
  hear,
  line,
  lines,
  next,
  open,
  picture,
  rowOf,
  setId,
  setMotion,
  shown,
  step,
  useMovingPictures,
  withUses,
  word,
} from "./moving-pictures-harness.tsx";

useMovingPictures("moving-pictures-lines-test");

test("the open row of a verb shows its lines, and a tap plays one of them once", async () => {
  const app = await open({ content: withUses }, actionsId);
  await hear(app, "work");
  expect(lines()).toEqual(
    ["What do you do?,", "I work online.,", "What did you do before?,"].map((start) =>
      expect.stringContaining(start),
    ),
  );
  await framesPassed();
  expect(app.audio.started).toHaveLength(1);
  await line("I work online.").click();
  expect(app.audio.started.slice(1)).toEqual([clipOfUse(1)]);
  await expect.element(line("I work online.")).toHaveAttribute("aria-current", "true");
  app.audio.finish();
  await expect.element(line("I work online.")).not.toHaveAttribute("aria-current");
  await framesPassed();
  expect(app.audio.started).toHaveLength(2);
  expect(step()).toBe("1");
});

test("a line that is tapped before the voice of its verb plays alone", async () => {
  const app = await open({ content: withUses }, actionsId);
  clock.until = 0;
  await word("go").click();
  await line("What do you do?").click();
  clock.until = Infinity;
  await framesPassed();
  expect(app.audio.started).toEqual([clipOfUse(0)]);
});

test("a line that is tapped while its verb still loads leaves the picture as it stands", async () => {
  await setMotion("no-preference");
  const app = await open({ content: withUses }, actionsId);
  await word("go").click();
  await expect.poll(() => app.audio.started.length).toBe(1);
  await line("What do you do?").click();
  await expect.element(line("What do you do?")).toHaveAttribute("aria-current", "true");
  await framesPassed();
  expect([step(), next()]).toEqual(["0", "1"]);
});

test("a second tap stops a line, and so do its verb, another line and the head of the row", async () => {
  const app = await open({ content: withUses }, actionsId);
  await hear(app, "work");
  const first = line("What do you do?");
  await first.click();
  await first.click();
  await expect.element(first).not.toHaveAttribute("aria-current");
  await first.click();
  await line("I work online.").click();
  await expect.element(first).not.toHaveAttribute("aria-current");
  await word("work").click();
  await expect.element(line("I work online.")).not.toHaveAttribute("aria-current");
  await expect.element(word("work")).toHaveAttribute("aria-current", "true");
  await first.click();
  const clips = app.audio.started.length;
  await page.getByRole("button", { name: "Close work" }).click();
  expect(lines()).toEqual([]);
  await framesPassed();
  expect(app.audio.started).toHaveLength(clips);
  await expect.element(word("work")).not.toHaveAttribute("aria-current");
});

test("a line that does not play says so under itself", async () => {
  const app = await open({ content: withUses }, actionsId);
  await hear(app, "work");
  await line("I work online.").click();
  app.audio.fail(new ClipPlaybackError("offline"));
  await expect.element(page.getByRole("alert")).toBeVisible();
  await expect.element(line("I work online.")).toHaveAccessibleDescription(/didn't play/);
});

test("a verb without lines opens as before", async () => {
  const app = await open({ content: withUses }, actionsId);
  await hear(app, "sleep");
  expect(shown()).toHaveLength(1);
  expect(lines()).toEqual([]);
});

test.each([
  [actionsId, 320, 640, "a word to hear it and to see how it is used."],
  [actionsId, 1024, 768, "a word to hear it and to see how it is used."],
  [setId, 320, 640, "a word to hear it."],
])("%s at %i px says what a tap brings", async (id, width, height, told) => {
  await page.viewport(width, height);
  await open({ content: withUses }, id);
  const hint = page.getByText(/a word to hear it/);
  await expect.element(hint).toBeVisible();
  expect(hint.element().textContent).toContain(told);
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width);
});

test("the verbs say their own note alone, because the link over it leads to what the lines mean", async () => {
  await open({ content: withUses }, actionsId);
  await expect.element(page.getByText(/^A Thai verb never/)).toBeVisible();
  await expect
    .element(page.getByRole("link", { name: "How to read the lines and letters", exact: true }))
    .toBeVisible();
});

test("“big” and “small” keep the note they had", async () => {
  await open({}, setId);
  await expect.element(page.getByText(/^Say mâi in front/)).toBeVisible();
});

test("lines that do not load leave the words as they are", async () => {
  const app = await open(
    { content: { ...content, getVerbUses: () => Promise.reject(new Error("no connection")) } },
    actionsId,
  );
  await hear(app, "work");
  expect(shown()).toHaveLength(1);
  expect(lines()).toEqual([]);
});

test.each([
  [actionsId, 0],
  [setId, 1],
])("%s ends with %i phrases, because lines under each word take their place", async (id, count) => {
  await open({ content: withUses }, id);
  expect(document.querySelectorAll('[data-slot="closing-row"]')).toHaveLength(count);
});

test("with text twice as large on a small phone the lines stay in their row", async () => {
  await page.viewport(320, 640);
  await zoomText(2);
  const app = await open({ content: withUses }, actionsId);
  await hear(app, "work");
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
  const row = boxOf(rowOf("work"));
  const boxes = [...document.querySelectorAll(".verb-use-line > span")].map(boxOf);
  expect(Math.max(...boxes.map(({ right }) => right))).toBeLessThan(row.right);
});

test.each([
  [320, 640],
  [390, 844],
  [1024, 768],
  [1440, 900],
])("at %i px picture, word and lines stand free of each other", async (width, height) => {
  await page.viewport(width, height);
  const app = await open({ content: withUses }, actionsId);
  await hear(app, "work");
  const row = rowOf("work");
  const parts = [...row.querySelectorAll(`${picture}, .open-word-thai, .verb-use`)];
  expect(parts).toHaveLength(5);
  expectNoOverlap(parts);
  expect(Math.max(...parts.map((part) => boxOf(part).bottom))).toBeLessThanOrEqual(
    boxOf(row).bottom,
  );
  expect(boxOf(parts[0] ?? row).right - boxOf(parts[0] ?? row).left).toBeGreaterThan(200);
});

test.each([
  [1024, 600],
  [390, 640],
])(
  "at %i px a row that is tapped right after a scroll opens from its place",
  async (width, height) => {
    await page.viewport(width, height);
    await setMotion("no-preference");
    await open({ content: withUses }, actionsId);
    const row = rowOf("wake up");
    row.scrollIntoView({ block: "center" });
    const tappedAt = boxOf(row).top;
    await holdAnimations();
    clickWithoutScroll(row);
    await expect.poll(() => row.querySelectorAll(picture).length).toBe(1);
    expect(boxOf(row).top).toBeCloseTo(tappedAt, 0);
  },
);

test.each([
  [1366, 650],
  [1024, 768],
  [1024, 800],
  [1280, 800],
  [1280, 720],
  [1280, 600],
])("in a low window of %i by %i px the last line stands above the fade", async (width, height) => {
  await page.viewport(width, height);
  const app = await open({ content: withUses }, actionsId);
  await hear(app, "work");
  const last = [...rowOf("work").querySelectorAll(".verb-use")].at(-1);
  const foot = document.querySelector('[data-slot="screen-footer"]');
  if (last === undefined || foot === null) throw new Error("no line or no foot");
  const free = () => {
    const end = foot.querySelector(".bottom-full") ?? foot;
    return boxOf(end).top - boxOf(last).bottom;
  };
  await expect.poll(free).toBeGreaterThanOrEqual(0);
  expect(boxOf(rowOf("work")).top).toBeGreaterThanOrEqual(0);
});

test("on a desktop the last line of the last verb stands free above the foot of the page", async () => {
  await page.viewport(1440, 900);
  await setMotion("no-preference");
  const app = await open({ content: withUses }, actionsId);
  await hear(app, "wait");
  const foot = document.querySelector('[data-slot="screen-footer"]');
  if (foot === null) throw new Error("no foot");
  const covered = () => boxOf(rowOf("wait")).bottom - boxOf(foot).top;
  await expect.poll(covered).toBeLessThanOrEqual(1);
  await expect.poll(() => foot.querySelectorAll(".bottom-full").length).toBe(0);
});
