import { momentNow, type MomentOf } from "@streetthai/talk";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { loadWordPicture } from "../src/features/words/moving/word-pictures.ts";
import {
  boxOf,
  expectNoHorizontalOverflow,
  expectTargets,
  expectWordsWhole,
} from "./screen-checks.ts";
import { iSaidIt } from "../src/features/daily-talk/said-button.tsx";
import { holdAnimations } from "./stepped-motion.ts";
import { allowMotion, useTalkPage } from "./talk-harness.tsx";
import { linesOfFirstWeeks, OpenTalk } from "./talk-page-harness.tsx";
import { catalog, TalkPhone } from "./talk-phone.ts";
import { walkTo, walkToTheEnd, wordsOfScreen } from "./talk-walker.ts";

useTalkPage();

type SpeakMoment = MomentOf<"speak">;

const rows = ({ container }: OpenTalk) => [
  ...container.querySelectorAll<HTMLElement>('[data-slot="lines-to-choose"] li'),
];

const turnOf = ({ talk }: OpenTalk): SpeakMoment => {
  const moment = momentNow(talk.store.read());
  if (moment?.kind !== "speak") throw new NoTurnError();
  return moment;
};

const rowOf = (talk: OpenTalk, which: "fits" | "other") => {
  const { line, toChoose = [] } = turnOf(talk);
  return rows(talk)[toChoose.findIndex(({ clip }) => (clip.line === line) === (which === "fits"))];
};

const choose = async (talk: OpenTalk, which: "fits" | "other") => {
  rowOf(talk, which)?.querySelector("button")?.click();
  await talk.settle();
};

async function neverSpeaks(evening = 4): Promise<OpenTalk> {
  const phone = new TalkPhone();
  phone.open().switches.neverSpeak.set(true);
  const talk = new OpenTalk({ phone, evening });
  await talk.start(3);
  await walkTo(talk, () => rows(talk).length > 0);
  return talk;
}

async function cannotTalkHere(): Promise<OpenTalk> {
  const talk = new OpenTalk({ evening: 4 });
  await talk.start(3);
  await talk.settle();
  await talk.press("I can't talk here");
  await walkTo(talk, () => rows(talk).length > 0);
  return talk;
}

test("who never speaks chooses between two lines by their sounds, and nothing asks them to speak", async () => {
  const talk = await neverSpeaks();
  expect(rows(talk)).toHaveLength(2);
  for (const row of rows(talk)) {
    const [line, play] = row.querySelectorAll("button");
    const thai = line?.querySelector('[lang="th"]')?.textContent ?? "";
    await expect.element(play ?? null).toHaveAccessibleDescription(thai);
  }
  expect(talk.button("Done")).toBeUndefined();
  expect(talk.button(iSaidIt)).toBeUndefined();
  expect(talk.button("Help")).toBeDefined();
  const { line } = turnOf(talk);
  await choose(talk, "fits");
  await walkToTheEnd(talk);
  expect(talk.results).toContain(`${line} passed`);
});

test("a tap on the line that doesn't fit is named in a friendly way, and the one that fits stands there", async () => {
  const talk = await neverSpeaks();
  const { line } = turnOf(talk);
  await choose(talk, "other");
  expect(wordsOfScreen(talk)).toMatch(/Not quite\. You chose “.+” Here you say:/);
  expect(momentNow(talk.talk.store.read())).toMatchObject({ kind: "line", clip: { line } });
  expect(wordsOfScreen(talk)).not.toMatch(/wrong|mistake|sorry|no,/i);
  await walkToTheEnd(talk);
  expect(talk.results).toContain(`${line} failed`);
});

test("who can't talk here chooses, too, and the right line counts as for whoever never speaks", async () => {
  const talk = await cannotTalkHere();
  const { line } = turnOf(talk);
  await choose(talk, "fits");
  await walkToTheEnd(talk);
  expect(talk.results).toContain(`${line} passed`);
});

test("“I can talk now” brings “I said it aloud” back in the place of the two lines", async () => {
  const talk = await cannotTalkHere();
  await talk.press("I can talk now");
  expect(rows(talk)).toEqual([]);
  expect(talk.button(iSaidIt)).toBeDefined();
});

test("each of the two can be heard first, as often as somebody likes", async () => {
  const talk = await neverSpeaks();
  for (const which of ["fits", "other", "fits", "other"] as const) {
    const before = talk.audio.started.length;
    rowOf(talk, which)?.querySelector<HTMLElement>('[aria-label="Play"]')?.click();
    await talk.settle();
    expect(talk.audio.started.length).toBe(before + 1);
  }
  const [first, second, third] = talk.audio.started.slice(-4);
  expect(first).not.toBe(second);
  expect(first).toBe(third);
  expect(rows(talk)).toHaveLength(2);
});

test("help gives the English first, and then the whole line in the place of the two", async () => {
  const talk = await neverSpeaks(8);
  const { line } = turnOf(talk);
  while (talk.button("Help") !== undefined) await talk.press("Help");
  expect(rows(talk)).toEqual([]);
  await talk.press("Done");
  await walkToTheEnd(talk);
  expect(talk.results).toContain(`${line} failed`);
});

test("no picture stands there while somebody chooses, and after the other line its page has the one that fits", async () => {
  const talk = await neverSpeaks(13);
  while (turnOf(talk).line !== "delicious") {
    expect(pictureOn(talk)).toBeUndefined();
    await choose(talk, "other");
    await walkTo(talk, () => rows(talk).length > 0);
  }
  expect(pictureOn(talk)).toBeUndefined();
  await choose(talk, "other");
  await expect.poll(() => pictureOn(talk)).toBe("word-tasty");
});

test.each([
  { width: 390, height: 844 },
  { width: 360, height: 640 },
])(
  "on $width x $height the picture comes in the place of the buttons once the right line is chosen, and moves inside the voice",
  async ({ width, height }) => {
    await page.viewport(width, height);
    await loadWordPicture("word-do-go");
    await allowMotion();
    await holdAnimations();
    const phone = new TalkPhone();
    phone.open().switches.neverSpeak.set(true);
    const talk = new OpenTalk({
      phone,
      evening: 8,
      hasMotion: true,
      knows: [...linesOfFirstWeeks, "so-full"],
    });
    await talk.start(3);
    await walkTo(talk, () => rows(talk).length > 0 && turnOf(talk).line === "lets-go-eat#1");
    expect(pictureOn(talk)).toBeUndefined();
    const foot = talk.container.querySelector('[data-slot="talk-foot"]') ?? document.body;
    const before = boxOf(foot);
    talk.audio.clips = "by hand";
    rowOf(talk, "fits")?.querySelector("button")?.click();
    await expect.poll(() => stepOf(talk), { interval: 4 }).toBe("0");
    expect(pictureOn(talk)).toBe("word-do-go");
    expect(boxOf(foot)).toEqual(before);
    const drawn = boxOf(foot.querySelector('[data-slot="line-picture"]') ?? document.body);
    expect(drawn.top).toBeGreaterThanOrEqual(before.top);
    expect(drawn.bottom).toBeLessThanOrEqual(height);

    const { starts = [], length = 0 } = clipOf("lets-go-eat#1") ?? {};
    talk.audio.setClipTime({ position: (starts[0] ?? 0) + 0.05, length });
    talk.pass(50);
    await expect.poll(() => stepOf(talk), { interval: 4 }).toBe("1");
    expect(talk.audio.clipTime()).toBeDefined();
  },
);

const spoken = await catalog.loadTalkLines(["lets-go-eat#1"]);
const clipOf = (line: string) => spoken.find(line, "female")?.spoken.clip?.timing;

const pictureOn = ({ container }: OpenTalk) =>
  container.querySelector<HTMLElement>('[data-slot="line-picture"]')?.dataset["picture"];

const stepOf = ({ container }: OpenTalk) =>
  container.querySelector<HTMLElement>('[data-slot="moving-picture"]')?.dataset["step"];

test.each([1, 2])("on a laptop %s chooses its line, and Space does nothing", async (key) => {
  await page.viewport(1440, 900);
  const talk = await neverSpeaks();
  const { at, line, toChoose = [] } = turnOf(talk);
  await userEvent.keyboard(" ");
  await talk.settle();
  expect(turnOf(talk).at).toBe(at);
  await userEvent.keyboard(`${key}`);
  await talk.settle();
  await walkToTheEnd(talk);
  const isRight = toChoose[key - 1]?.clip.line === line;
  expect(talk.results).toContain(`${line} ${isRight ? "passed" : "failed"}`);
});

test("on a low phone both lines stand there at once, also under somebody who has spoken", async () => {
  await page.viewport(360, 640);
  const talk = await cannotTalkHere();
  expect(talk.container.querySelector('[data-slot="speaker-card"]')).not.toBeNull();
  const foot = talk.container.querySelector('[data-slot="talk-foot"]');
  const end = rows(talk).at(-1)?.getBoundingClientRect().bottom;
  expect(end).toBeLessThanOrEqual(foot?.getBoundingClientRect().top ?? 0);
});

test.each([
  { width: 360, height: 640, evening: 2 },
  { width: 360, height: 640, evening: 7 },
  { width: 360, height: 640, evening: 17 },
  { width: 320, height: 568, evening: 17 },
  { width: 1024, height: 768, evening: 17 },
])(
  "every choice of evening $evening fits on $width x $height",
  async ({ width, height, evening }) => {
    await page.viewport(width, height);
    const phone = new TalkPhone();
    phone.open().switches.neverSpeak.set(true);
    const talk = new OpenTalk({ phone, evening });
    await talk.start(6);
    let choices = 0;
    await walkToTheEnd(talk, undefined, () => {
      const middle = talk.container.querySelector('[data-slot="talk-middle"]');
      if (rows(talk).length === 0 || middle === null) return;
      choices += 1;
      const end = rows(talk).at(-1)?.getBoundingClientRect().bottom ?? 0;
      const room = height < 640 ? Infinity : middle.getBoundingClientRect().bottom;
      expect(end).toBeLessThanOrEqual(room);
      expectNoHorizontalOverflow(middle);
      expectWordsWhole(middle);
      expectTargets(middle);
    });
    expect(choices).toBeGreaterThan(1);
  },
);

class NoTurnError extends Error {
  override readonly name = "NoTurnError";
}
