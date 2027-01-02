import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { boxOf } from "./screen-checks.ts";
import { holdAnimations } from "./stepped-motion.ts";
import { allowMotion, useTalkPage } from "./talk-harness.tsx";
import { OpenTalk } from "./talk-page-harness.tsx";
import { catalog } from "./talk-phone.ts";
import { walkTo } from "./talk-walker.ts";

useTalkPage();

const found = await catalog.loadTalkLines(["brought-you-something"]);
const timing = found.find("brought-you-something", "female")?.spoken.clip?.timing;
const { starts = [], length = 0 } = timing ?? {};

interface DeskSetup {
  hasMotion?: boolean;
  minutes?: 1 | 3;
  size?: readonly [width: number, height: number];
}

/** Evening 4: Ploy is hungry, and the Learner has four bags of mango. */
async function openDesk(words: string, setup: DeskSetup = {}): Promise<OpenTalk> {
  const { hasMotion = false, minutes = 3, size = [390, 844] } = setup;
  await page.viewport(...size);
  if (hasMotion) {
    await allowMotion();
    await holdAnimations();
  }
  const talk = new OpenTalk({ evening: 4, hasMotion });
  await talk.start(minutes);
  await walkTo(talk, (shown) => shown.includes(words));
  await expect.poll(() => bag(talk), { interval: 4 }).toBeDefined();
  return talk;
}

async function sayIt(talk: OpenTalk): Promise<void> {
  talk.audio.clips = "by hand";
  const before = talk.audio.started.length;
  talk.button(/^Speak/)?.click();
  await talk.until(() => talk.button("Done") !== undefined);
  talk.pass(2000);
  talk.button("Done")?.click();
  await talk.until(() => talk.audio.started.length > before);
}

test("the bag waits while the Learner looks for the words, and then each word moves it", async () => {
  const talk = await openDesk("Ploy is hungry", { hasMotion: true });
  expect(bag(talk)).toBe("yours");
  await sayIt(talk);
  expect(bag(talk)).toBe("yours");
  const seen: string[] = [];
  for (const start of starts) {
    talk.audio.setClipTime({ position: start + 0.05, length });
    talk.pass(50);
    await turnOfTheBrowser();
    seen.push(`${bag(talk)} ${moving(talk)}`);
  }
  expect(seen).toEqual(["yours hops", "yours rocks", "hers comes", "hers is-given", "hers bows"]);
  expect(talk.container.querySelector("[data-slot=line-picture]")).toBeNull();
});

test("after the voice a tap on a word moves the bag once more, also twice", async () => {
  const talk = await openDesk("Ploy is hungry", { hasMotion: true });
  await sayIt(talk);
  talk.audio.finish();
  await expect.poll(() => bag(talk), { interval: 4 }).toBe("hers");
  await talk.until(() => word(talk, "come")?.disabled === false);
  word(talk, "come")?.click();
  await expect.poll(() => moving(talk), { interval: 4 }).toBe("comes-again");
  word(talk, "something")?.click();
  await expect.poll(() => moving(talk), { interval: 4 }).toBe("rocks");
  expect(bag(talk)).toBe("hers");
});

test("with less motion the bag stands at Ploy's from the start of the voice", async () => {
  const talk = await openDesk("Ploy is hungry");
  expect(bag(talk)).toBe("yours");
  await sayIt(talk);
  await expect.poll(() => bag(talk), { interval: 4 }).toBe("hers");
});

test.each([1, 3] as const)(
  "in a visit of %i minutes Ploy speaks first, and then half a mango lies there",
  async (minutes) => {
    const talk = await openStory(minutes);
    expect(bag(talk)).toBe("hers");
    talk.pass(1000);
    await turnOfTheBrowser();
    expect(bag(talk)).toBe("hers");
    talk.audio.finish();
    await talk.until(() => bag(talk) === "eaten");
    expect(moving(talk)).toBe("is-eaten");
  },
);

test("with less motion half a mango lies there while Ploy speaks", async () => {
  const talk = await openDesk("She has eaten half", { minutes: 1 });
  expect(bag(talk)).toBe("eaten");
});

test.each([
  ["a small phone", [360, 640]],
  ["a phone", [390, 844]],
  ["a laptop", [1440, 900]],
] as const)("on %s the bag and the plate lie in sight", async (_, size) => {
  const talk = await openDesk("Ploy is hungry", { size });
  expectInPicture(talk, ".desk-bag-acts");
  await walkTo(talk, (shown) => shown.includes("She has eaten half"));
  await expect.poll(() => bag(talk), { interval: 4 }).toBe("eaten");
  expectInPicture(talk, ".desk-plate");
});

/** Ploy's answer, whose voice waits for `finish()`. */
async function openStory(minutes: 1 | 3): Promise<OpenTalk> {
  await page.viewport(390, 844);
  await allowMotion();
  await holdAnimations();
  const talk = new OpenTalk({ evening: 4, hasMotion: true });
  await talk.start(minutes);
  await walkTo(talk, (words, names) =>
    minutes === 1 ? names.includes("Give her one") : words.includes("Ploy is hungry"),
  );
  if (minutes === 1) {
    talk.audio.clips = "by hand";
    talk.button("Give her one")?.click();
  } else {
    await talk.speak();
    talk.audio.clips = "by hand";
    talk.button("Go on")?.click();
  }
  await talk.until(() => talk.words().includes("She has eaten half"));
  await expect.poll(() => bag(talk), { interval: 4 }).toBeDefined();
  return talk;
}

function expectInPicture(talk: OpenTalk, part: string): void {
  const thing = boxOf(talk.container.querySelector(part) ?? document.body);
  const place = boxOf(talk.container.querySelector("[data-slot=place]") ?? document.body);
  const card = talk.container.querySelector("[data-slot=speaker-card]");
  const isBeside = card !== null && boxOf(card).left >= place.right;
  const bottom = card === null || isBeside ? place.bottom : boxOf(card).top;
  expect(thing.width).toBeGreaterThan(20);
  expect(thing.left).toBeGreaterThanOrEqual(place.left);
  expect(thing.right).toBeLessThanOrEqual(place.right);
  expect(thing.bottom).toBeLessThanOrEqual(bottom + 1);
}

function word(talk: OpenTalk, meaning: string): HTMLButtonElement | undefined {
  return [
    ...talk.container.querySelectorAll<HTMLButtonElement>("[data-slot=talk-word] button"),
  ].find((one) => one.textContent.includes(meaning));
}

function bag({ container }: OpenTalk): string | undefined {
  return deskOf(container)?.dataset["at"];
}

function moving({ container }: OpenTalk): string | undefined {
  return deskOf(container)?.dataset["moves"];
}

function deskOf(container: HTMLElement): SVGElement | null {
  return container.querySelector<SVGElement>("[data-slot=bag-on-desk]");
}

function turnOfTheBrowser(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 5));
}
