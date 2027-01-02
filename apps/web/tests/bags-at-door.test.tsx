import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { boxOf } from "./screen-checks.ts";
import { holdAnimations } from "./stepped-motion.ts";
import { allowMotion, useTalkPage } from "./talk-harness.tsx";
import { OpenTalk } from "./talk-page-harness.tsx";
import { walkTo } from "./talk-walker.ts";

useTalkPage();

interface DoorSetup {
  hasMotion?: boolean;
  minutes?: 1 | 3;
  size?: readonly [width: number, height: number];
}

/** Evening 4, an hour after the landlady has heard that the Learner likes mango. */
async function openDoor({
  hasMotion = true,
  minutes = 3,
  size = [390, 844],
}: DoorSetup = {}): Promise<OpenTalk> {
  await page.viewport(size[0], size[1]);
  if (hasMotion) {
    await allowMotion();
    await holdAnimations();
  }
  const talk = new OpenTalk({ evening: 4, hasMotion });
  await talk.start(minutes);
  await walkTo(talk, (words) => words.includes("Golf brought you a mango"));
  await expect.poll(() => isGeckoReady(talk), { interval: 4 }).toBe(true);
  await talk.settle();
  talk.button(/^Speak/)?.click();
  await talk.until(() => talk.button("Done") !== undefined);
  talk.pass(2000);
  talk.button("Done")?.click();
  await talk.until(() => bags(talk).length === 3);
  return talk;
}

/** The landlady stands at the door, and her voice waits for `finish()`. */
async function openToHer(talk: OpenTalk): Promise<void> {
  talk.audio.clips = "by hand";
  const before = talk.audio.started.length;
  talk.button("Open the door")?.click();
  await talk.until(() => talk.audio.started.length > before);
}

test("three bags fall on the knob, and then nothing moves but the gecko, who goes to look", async () => {
  const talk = await openDoor();
  expect(highest(talk)).toBeLessThan(0);
  expect(moves(talk)).toBe("knock");
  const before = noseOf(talk);
  talk.pass(2400);
  const hanging = drawingOf(talk);
  talk.pass(4000);
  expect(drawingOf(talk)).toBe(hanging);
  const [nose, nearest] = [noseOf(talk), leftOf(talk, "bag")];
  expect(nose).toBeGreaterThan(before + 5);
  expect(nearest - nose).toBeGreaterThan(60);
});

test("nothing moves while she speaks, and after it a fourth bag takes the peg", async () => {
  const talk = await openDoor();
  talk.pass(6000);
  await openToHer(talk);
  const [hanging, gecko] = [drawingOf(talk), geckoOf(talk).outerHTML];
  await new Promise((resolve) => setTimeout(resolve, 5));
  expect([drawingOf(talk), geckoOf(talk).outerHTML, fourth(talk)]).toEqual([
    hanging,
    gecko,
    "away",
  ]);
  talk.audio.finish();
  await talk.until(() => fourth(talk) === "comes");
  talk.pass(3000);
  expect(talk.container.querySelectorAll('[data-part="fourth-bag"]')).toHaveLength(1);
  expect(leftOf(talk, "fourth-bag") - noseOf(talk)).toBeGreaterThan(20);
});

test("on a small phone the gap of the door and the peg stand clear of the buttons", async () => {
  const talk = await openDoor({ size: [360, 640], hasMotion: false });
  await openToHer(talk);
  const [close, sound] = [/^Leave|^Close/, /^Sound/].map((name) =>
    boxOf(talk.button(name) ?? document.body),
  );
  const part = (name: string) =>
    boxOf(
      talk.container.querySelector(`[data-slot="bags-at-door"] [data-part="${name}"]`) ??
        document.body,
    );
  expect(part("gap").right).toBeLessThanOrEqual(sound?.left ?? 0);
  expect(part("fourth-bag").left).toBeGreaterThanOrEqual(close?.right ?? Infinity);
  expect(part("fourth-bag").top).toBeGreaterThanOrEqual(0);
});

test("who taps too early finds three bags on the knob, and a gecko who stands still", async () => {
  const talk = await openDoor();
  talk.pass(700);
  await openToHer(talk);
  expect(highest(talk)).toBeGreaterThan(0);
  expect(moves(talk)).toBeUndefined();
});

test("with less motion the bags hang there, and the fourth one while she speaks", async () => {
  const talk = await openDoor({ hasMotion: false });
  expect(highest(talk)).toBeGreaterThan(0);
  await openToHer(talk);
  expect(talk.container.querySelectorAll('[data-part="fourth-bag"]')).toHaveLength(1);
});

test("in a visit of one minute nobody knocks, and there are only three", async () => {
  const talk = await openDoor({ minutes: 1 });
  const before = noseOf(talk);
  talk.pass(5000);
  expect([moves(talk), fourth(talk), noseOf(talk)]).toEqual([undefined, "away", before]);
});

test.each([
  ["a small phone", [360, 640]],
  ["a laptop", [1440, 900]],
] as const)("on %s all three bags are in the picture", async (_, size) => {
  const talk = await openDoor({ size });
  talk.pass(3000);
  const place = boxOf(talk.container.querySelector("[data-slot=place]") ?? document.body);
  for (const bag of bags(talk)) {
    const { left, right, bottom } = boxOf(bag);
    expect([left >= place.left, right <= place.right, bottom <= place.bottom]).toEqual([
      true,
      true,
      true,
    ]);
  }
});

function bags({ container }: OpenTalk): readonly Element[] {
  return [...container.querySelectorAll('[data-slot="bags-at-door"] [data-part="bag"]')];
}

function drawingOf(talk: OpenTalk): string {
  return bags(talk)
    .map(({ outerHTML }) => outerHTML)
    .join("");
}

function fourth({ container }: OpenTalk): string | undefined {
  return container.querySelector<SVGElement>('[data-slot="bags-at-door"]')?.dataset["fourth"];
}

function moves({ container }: OpenTalk): string | undefined {
  return container.querySelector<HTMLElement>('[data-slot="talk-screen"]')?.dataset["moves"];
}

/** The height of the loop that hangs the highest, on the wall. */
function highest(talk: OpenTalk): number {
  const heights = bags(talk).map((bag) =>
    Number(/translate\(\S+ (\S+)\)/.exec(bag.getAttribute("transform") ?? "")?.[1]),
  );
  return Math.min(...heights);
}

/** What moves him and his parts are both in the page. They load on their own, in any order. */
function isGeckoReady({ container }: OpenTalk): boolean {
  return ['[data-slot="walking-gecko"]', '[data-part="gecko"]'].every(
    (part) => container.querySelector(part) !== null,
  );
}

function geckoOf({ container }: OpenTalk): Element {
  const gecko = container.querySelector('[data-part="gecko"]');
  if (gecko === null) throw new Error("the gecko is not on his wall");
  return gecko;
}

function noseOf(talk: OpenTalk): number {
  return boxOf(geckoOf(talk)).right;
}

function leftOf({ container }: OpenTalk, part: string): number {
  const found = [...container.querySelectorAll(`[data-slot="bags-at-door"] [data-part="${part}"]`)];
  return Math.min(...found.map((one) => boxOf(one).left));
}
