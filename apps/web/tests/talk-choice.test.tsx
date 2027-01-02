import { momentNow, type MomentOf } from "@streetthai/talk";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { expectNoHorizontalOverflow, expectTargets, expectWordsWhole } from "./screen-checks.ts";
import { useTalkPage } from "./talk-harness.tsx";
import { OpenTalk } from "./talk-page-harness.tsx";
import { TalkPhone } from "./talk-phone.ts";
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
  expect(talk.button(/^Speak/)).toBeUndefined();
  expect(talk.button("Help")).toBeDefined();
  const { line } = turnOf(talk);
  await choose(talk, "fits");
  await walkToTheEnd(talk);
  expect(talk.results).toContain(`${line} passed`);
});

test("after the line that doesn't fit, the one that does stands there, and no word says wrong", async () => {
  const talk = await neverSpeaks();
  const { line } = turnOf(talk);
  await choose(talk, "other");
  expect(momentNow(talk.talk.store.read())).toMatchObject({ kind: "line", clip: { line } });
  expect(wordsOfScreen(talk)).not.toMatch(/wrong|mistake|sorry|no,/i);
  await walkToTheEnd(talk);
  expect(talk.results).toContain(`${line} failed`);
});

test("who can't talk here chooses, too, and their line stays unsaid", async () => {
  const talk = await cannotTalkHere();
  const { line } = turnOf(talk);
  await choose(talk, "fits");
  await walkToTheEnd(talk);
  expect(talk.results).toContain(`${line} unsaid`);
});

test("“I can talk now” brings “Speak” back in the place of the two lines", async () => {
  const talk = await cannotTalkHere();
  await talk.press("I can talk now");
  expect(rows(talk)).toEqual([]);
  expect(talk.button(/^Speak/)).toBeDefined();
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

test("the picture of a line never stands beside the two lines, and it comes once the line is solved", async () => {
  const phone = new TalkPhone();
  phone.open().switches.neverSpeak.set(true);
  const talk = new OpenTalk({ phone, evening: 13 });
  const picture = () => talk.container.querySelector('[data-slot="line-picture"]');
  await talk.start(3);
  let solved = 0;
  for (;;) {
    await walkTo(
      talk,
      () => rows(talk).length > 0 || momentNow(talk.talk.store.read())?.kind === "done",
    );
    if (rows(talk).length === 0) break;
    expect(picture()).toBeNull();
    const { line } = turnOf(talk);
    await choose(talk, "other");
    if (line !== "delicious") continue;
    await expect.poll(picture).not.toBeNull();
    solved += 1;
  }
  expect(solved).toBe(1);
});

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
  { width: 360, height: 640 },
  { width: 320, height: 568 },
  { width: 1024, height: 768 },
])("every choice of an evening fits on $width x $height", async ({ width, height }) => {
  await page.viewport(width, height);
  const phone = new TalkPhone();
  phone.open().switches.neverSpeak.set(true);
  const talk = new OpenTalk({ phone, evening: 17 });
  await talk.start(6);
  let choices = 0;
  await walkToTheEnd(talk, undefined, () => {
    const middle = talk.container.querySelector('[data-slot="talk-middle"]');
    if (rows(talk).length === 0 || middle === null) return;
    choices += 1;
    expectNoHorizontalOverflow(middle);
    expectWordsWhole(middle);
    expectTargets(middle);
  });
  expect(choices).toBeGreaterThan(1);
});

class NoTurnError extends Error {
  override readonly name = "NoTurnError";
}
