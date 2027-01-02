import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import { lineChecksKey } from "../src/features/daily-talk/kept-lines.ts";
import { where } from "../src/features/three-places/where.ts";
import { useAppPage } from "./app-harness.tsx";
import { letPass, mountDays, soundEnds, type MountedDays } from "./days-device.ts";
import { dayTold, dayWithoutLine, personHeard } from "./diary-samples.ts";
import { learnedLines, twoMonths } from "./told-days.ts";

useAppPage("hear-days-test", [390, 844]);

const title = (name: string) => page.getByRole("heading", { name, level: 1, exact: true });
const answer = (name: string) => page.getByRole("heading", { name, level: 2, exact: true });
const button = (name: string) => page.getByRole("button", { name, exact: true });
const link = (name: string | RegExp) =>
  page.getByRole("link", { name, exact: typeof name === "string" });

const december = `${where.month}#2026-12`;
const lunch = `${where.held}#2026-11-11.lunch-with-ploy`;

/** Three days of December with a line, and one without. */
const fewDays = [
  dayTold("2026-12-03", { english: "I went to the gym.", line: "word-go-to-the-gym" }),
  dayWithoutLine("2026-12-04", { english: "Lasagne.", ownWord: "Lasagne" }),
  dayTold("2026-12-08"),
  dayTold("2026-12-20", { english: "I was reading.", line: "word-reading" }),
];

/** The recording of a line, once the list has asked for it. */
async function clipInList(app: MountedDays, name: string): Promise<string> {
  const find = () => app.audio.loaded.find((url) => url.includes(name));
  await expect.poll(find).toBeDefined();
  return find() ?? "";
}

/** The silence after a day. */
const rest = (app: MountedDays) => letPass(app, 1220);

test("Hear December plays the days in their order, rests after each one, and ends in the list", async () => {
  const app = await mountDays(where.days, {
    told: [...fewDays, dayTold("2026-12-21", { english: "I slept.", line: "slept-well#1" })].concat(
      dayTold("2026-12-22", { english: "It rained.", line: "its-raining" }),
    ),
  });
  await link("Hear December").click();
  await expect.element(answer("I went to the gym.")).toBeVisible();
  await expect.element(page.getByText("Thursday 3 December")).toBeVisible();
  await soundEnds(app, 1);
  await letPass(app, 1100);
  await expect.element(answer("I went to the gym.")).toBeVisible();
  await letPass(app, 120);

  for (const [clips, english] of [
    [2, "I went to the sea."],
    [3, "I was reading."],
    [4, "I slept."],
    [5, "It rained."],
  ] as const) {
    await expect.element(answer(english)).toBeVisible();
    await soundEnds(app, clips);
    await rest(app);
  }
  await expect.element(title("My days")).toBeVisible();
  await expect.element(link("Hear December")).toHaveFocus();
  expect(app.audio.started).toHaveLength(5);
});

test("the tap on Hear December starts the first sound, because a phone lets none begin later", async () => {
  const app = await mountDays(where.days, { told: twoMonths });
  await clipInList(app, "pad-thai-fresh-shrimp");
  await link("Hear December").click();
  await expect.poll(() => app.audio.started).toHaveLength(1);
  expect(app.audio.prepared).toEqual(app.audio.started);
});

test("rule 12: a month that is heard changes no strength", async () => {
  const app = await mountDays(december, { told: fewDays, learned: learnedLines });
  const before = app.local.get(lineChecksKey);
  for (const clips of [1, 2, 3]) {
    await soundEnds(app, clips);
    await rest(app);
  }
  await expect.element(title("My days")).toBeVisible();
  expect(app.local.get(lineChecksKey)).toBe(before);
});

test("the month goes silent when somebody leaves it", async () => {
  const app = await mountDays(december, { told: fewDays });
  await expect.poll(() => app.audio.started).toHaveLength(1);
  await link("Back to My days").click();
  await expect.element(title("My days")).toBeVisible();
  await expect.poll(() => app.audio.stops).toBeGreaterThan(0);
  expect(app.phone.clock.running).toBe(false);
  expect(app.audio.started).toHaveLength(1);
});

test("the month stops when another sound begins, and goes on with the same day", async () => {
  const app = await mountDays(december, { told: fewDays });
  await expect.element(button("Stop")).toBeVisible();
  await expect.poll(() => app.audio.started).toHaveLength(1);
  void app.audio.play("another.mp3");
  await expect.element(button("Play")).toBeVisible();
  await expect.element(answer("I went to the gym.")).toBeVisible();

  await button("Play").click();
  await expect.poll(() => app.audio.started).toHaveLength(3);
  expect(app.audio.started[2]).toBe(app.audio.started[0]);
  await expect.element(button("Stop")).toBeVisible();
});

test("the two arrows go through the month, and Stop keeps the day", async () => {
  const app = await mountDays(december, { told: fewDays });
  await expect.element(answer("I went to the gym.")).toBeVisible();
  await button("Later day").click();
  await expect.element(answer("I went to the sea.")).toBeVisible();
  await expect
    .element(page.getByRole("progressbar"))
    .toHaveAttribute("aria-valuetext", "Day 2 of 3");
  await button("Stop").click();
  await expect.element(button("Play")).toBeVisible();
  await button("Earlier day").click();
  await expect.element(answer("I went to the gym.")).toBeVisible();
  await button("Earlier day").click();
  await expect.element(answer("I went to the gym.")).toBeVisible();
  await expect.element(button("Stop")).toBeVisible();
  await expect.poll(() => new Set(app.audio.started).size).toBe(2);
});

test("without a signal only the days whose sound is on the phone are in the month", async () => {
  const app = await mountDays(where.days, { told: twoMonths });
  const clip = app.audio;
  const first = await clipInList(app, "pad-thai-fresh-shrimp");
  const last = await clipInList(app, "play-games");
  await link("Hear December").click();
  await expect.poll(() => clip.started).toHaveLength(1);
  await link("Back to My days").click();
  await expect.element(title("My days")).toBeVisible();

  app.phone.hasSignal = false;
  await link("Hear December").click();
  await expect
    .element(page.getByText("No sound of this month is on your phone now. It plays with a signal."))
    .toBeVisible();
  await expect.element(title("December")).toBeVisible();
  expect(app.audio.silent).toBeUndefined();
  await link("Back to My days").click();

  for (const url of [first, last]) app.phone.clips.set(url, new Blob());
  await link("Hear December").click();
  await expect.element(answer("Pad thai with fresh shrimp.")).toBeVisible();
  await button("Later day").click();
  await expect.element(answer("I played games.")).toBeVisible();
});

test("a whole talk plays line after line, and a line of it alone", async () => {
  const app = await mountDays(lunch, { told: twoMonths, learned: learnedLines });
  await expect.element(title("Lunch with Ploy")).toBeVisible();
  await expect.element(page.getByText("You and Ploy, from memory.")).toBeVisible();
  await button("Hear the whole talk").click();
  await expect.element(button("Stop").first()).toBeVisible();
  const lines = document.querySelectorAll('[data-slot="spoken-row"]').length;
  expect(lines).toBe(9);
  for (let clips = 1; clips <= lines; clips += 1) await soundEnds(app, clips);
  await expect.element(button("Hear the whole talk")).toBeVisible();

  await page.getByRole("group", { name: "Let's go eat!" }).getByRole("button").click();
  await soundEnds(app, lines + 1);
  await expect.element(button("Stop")).not.toBeInTheDocument();
  expect(app.audio.started).toHaveLength(lines + 1);
});

test("a call ends the whole talk, and no line of it begins by itself after that", async () => {
  const app = await mountDays(lunch, { told: twoMonths, learned: learnedLines });
  await button("Hear the whole talk").click();
  await soundEnds(app, 1);
  await expect.poll(() => app.audio.started).toHaveLength(2);
  app.audio.fail(new DOMException("a call", "AbortError"));
  await expect.element(button("Hear the whole talk")).toBeVisible();
  await expect.element(button("Stop")).not.toBeInTheDocument();
  expect(app.audio.started).toHaveLength(2);
});

test("a line whose sound is not on the phone says so until something plays, and ends the talk", async () => {
  const app = await mountDays(lunch, { told: twoMonths, learned: learnedLines });
  const note = page.getByText("No sound right now. Read it.");
  await button("Hear the whole talk").click();
  await expect.poll(() => app.audio.started).toHaveLength(1);
  app.audio.fail(new ClipPlaybackError("first.mp3"));
  await expect.element(note).toBeVisible();
  await expect.element(button("Hear the whole talk")).toBeVisible();
  expect(app.audio.started).toHaveLength(1);

  await page.getByRole("group", { name: "Let's go eat!" }).getByRole("button").click();
  await expect.element(note).not.toBeInTheDocument();
});

test("Play of a line keeps the focus while it sounds and after it", async () => {
  const app = await mountDays(lunch, { told: twoMonths, learned: learnedLines });
  const play = page.getByRole("group", { name: "Let's go eat!" }).getByRole("button");
  await expect.element(play).toBeVisible();
  const key = play.element();
  if (key instanceof HTMLElement) key.focus();
  await userEvent.keyboard("{Enter}");
  await expect.element(play).toHaveAttribute("aria-pressed", "true");
  await expect.element(play).toHaveFocus();
  await soundEnds(app, 1);
  await expect.element(play).toHaveAttribute("aria-pressed", "false");
  await expect.element(play).toHaveFocus();
});

test("a whole talk leads to the same talk again, and to the other ones", async () => {
  const app = await mountDays(where.days, { told: twoMonths });
  await link(/^6 ?whole talks from memory$/).click();
  await expect.element(title("At the market")).toBeVisible();
  await link(/^Lunch with Ploy\./).click();
  await expect.element(title("Lunch with Ploy")).toBeVisible();
  await link("Have this talk again").click();
  await expect.poll(app.address).toBe(`${where.talk}#lunch-with-ploy`);
});

test("a whole talk with help does not say that it was from memory", async () => {
  await mountDays(where.held, {
    told: twoMonths.flatMap((told) => {
      if (told.kind !== "talk") return [];
      const { isFromMemory: _, ...withHelp } = told;
      return withHelp;
    }),
  });
  await expect.element(title("At the market")).toBeVisible();
  await expect.element(page.getByText("You and Ploy.", { exact: true })).toBeVisible();
  await expect.element(page.getByText("from memory", { exact: false })).not.toBeInTheDocument();
});

test("the real people speak in the voice that is not the one of the Learner", async () => {
  const app = await mountDays(where.days, { told: twoMonths });
  await link(/^6 ?real people you heard$/).click();
  await expect.element(title("Six real people you heard")).toBeVisible();
  await expect
    .element(page.getByText("A neighbour said a lot, and you caught one word, 29 Dec"))
    .toBeVisible();
  await expect.element(page.getByText("A cook asked, 12 Nov")).toBeVisible();
  await page.getByRole("group", { name: "“How spicy?”" }).getByRole("button").click();
  await expect.poll(() => app.audio.started[0]).toMatch(/female/);
});

test("one real person is one person, and a line that is gone still has its words", async () => {
  await mountDays(where.people, { told: [personHeard("2026-11-05", { line: "gone" })] });
  await expect.element(title("One real person you heard")).toBeVisible();
  await expect.element(page.getByText("“I've eaten already.”")).toBeVisible();
  await expect.element(button("Play")).not.toBeInTheDocument();
});
