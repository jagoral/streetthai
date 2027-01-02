import { beforeEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { linesOfFirstWeeks, nameOf, OpenTalk } from "./talk-page-harness.tsx";
import { catalog, daysBefore, TalkPhone } from "./talk-phone.ts";
import { useTalkPage } from "./talk-harness.tsx";
import {
  walkTo,
  walkToTheEnd,
  waysOn,
  wordsOfScreen,
  type Hand,
  type ScreenSeen,
} from "./talk-walker.ts";

useTalkPage();
beforeEach(() => page.viewport(390, 844));

type Length = 1 | 3 | 6;

async function opened(evening: number, minutes: Length = 3, more = {}): Promise<OpenTalk> {
  const talk = new OpenTalk({ evening, ...more });
  await talk.start(minutes);
  await talk.settle();
  return talk;
}

/** Taps the first of these that stands there, and otherwise goes on. */
const taps =
  (...wanted: readonly string[]): Hand =>
  (names) =>
    Math.max(
      0,
      names.findIndex((name) => wanted.includes(name)),
    );

const asksForFood = (words: string) => words.includes("What was it?");
const isPlate = (words: string) => words.includes("She puts a plate in front of you.");
const voicesIn = (seen: readonly ScreenSeen[]) =>
  seen.flatMap(({ moment }) => moment?.told.filter((one) => one.is === "voice") ?? []);

test("rule 8: a line said after one step of help is unsure, and after the whole line it is failed", async () => {
  for (const { helps, result } of [
    { helps: 1, result: "unsure" },
    { helps: 2, result: "failed" },
  ]) {
    const talk = await opened(4);
    for (let help = 0; help < helps; help += 1) await talk.press("Help");
    await talk.speak();
    await talk.press("Go on");
    expect(talk.results).toEqual([`like-it-a-lot ${result}`]);
    talk.close();
  }
});

test("rule 14: a plate that is right stays right, and no two words are compared after it", async () => {
  for (const way of ["Just nod", "Speak"]) {
    const phone = new TalkPhone();
    const talk = await opened(2, 3, { phone, random: () => 0.1 });
    await walkTo(talk, isPlate);
    const plate = talk.audio.started.at(-1);
    talk.close();
    const again = new OpenTalk({ phone, random: () => 0.9 });
    await again.press(/^Go on/);
    expect(again.audio.started.at(-1)).toBe(plate);
    if (way === "Speak") await again.speak();
    else await again.press(way);
    expect(wordsOfScreen(again)).not.toContain("You ordered");
    await walkToTheEnd(again);
    again.close();
  }
});

test("rule 15: the plate is the dish that the Learner told Ploy, with something else in it", async () => {
  const talk = await opened(2, 3, { random: () => 0.9 });
  const seen = await walkToTheEnd(talk, taps("Fried rice", "Pork"));
  const pair = seen.find(({ words }) => words.includes("You ordered"));
  expect(pair?.words).toMatch(/She brought .+ (chicken|shrimp|seafood) You ordered .*mǔu.* pork/);
});

test("rule 15: who told a word of their own gets no plate", async () => {
  const talk = await opened(2);
  await walkTo(talk, asksForFood);
  await talk.press("Something else");
  await userEvent.fill(page.getByRole("searchbox"), "lasagne");
  await talk.press("Say my own word: lasagne");
  expect(wordsOfScreen(talk)).toMatch(
    /There is no recording of lasagne\. .+ Answer her: Lasagne\./,
  );
  const seen = await walkToTheEnd(talk);
  expect(seen.filter(({ words }) => isPlate(words))).toEqual([]);
  expect(wordsOfScreen(talk)).toContain("Done for now.");
});

test("rule 15: who didn't eat gets no plate", async () => {
  const talk = await opened(2);
  await walkTo(talk, asksForFood);
  await talk.press("I didn't eat");
  const seen = await walkToTheEnd(talk);
  expect(seen.filter(({ words }) => isPlate(words))).toEqual([]);
  expect(wordsOfScreen(talk)).toContain("Done for now.");
});

test("rule 16: nothing says that somebody is wrong before the Learner had their turn", async () => {
  for (const evening of [2, 4, 5, 8, 17]) {
    const talk = await opened(evening);
    const seen = await walkToTheEnd(talk);
    const before = seen.filter(({ kind }) => kind === "speak").map(({ words }) => words);
    expect(before.length).toBeGreaterThan(1);
    expect(before.filter((words) => /\b(wrong|right|not true|mistake)\b/i.test(words))).toEqual([]);
    talk.close();
  }
});

test("rule 18: a question that the Learner has met is a voice and “In English”, and a new one has its English", async () => {
  const english = "What did you have?";
  const first = await opened(2);
  await walkTo(first, asksForFood);
  expect(wordsOfScreen(first)).toContain(english);
  expect(first.button("In English")).toBeUndefined();
  first.close();
  const met = await opened(2, 3, { knows: [...linesOfFirstWeeks, "eaten-already#1"] });
  await walkTo(met, asksForFood);
  expect(wordsOfScreen(met)).not.toContain(english);
  await met.press("In English");
  expect(wordsOfScreen(met)).toContain(english);
});

test("rule 19: who never said a line gets it as a new one that grows, also when an Evening needs it", async () => {
  const long = await opened(4, 3);
  const [taught] = linesGrownIn(await walkToTheEnd(long));
  long.close();
  const phone = new TalkPhone();
  const short = await opened(4, 1, { phone });
  expect(linesGrownIn(await walkToTheEnd(short))).toEqual([]);
  short.close();
  phone.day = daysBefore(phone.day, -1);
  const next = await opened(5, 3, { phone });
  const seen = await walkToTheEnd(next);
  expect(taught).toBeDefined();
  expect(seen.find(({ moment }) => lineIn(moment) === taught)?.kind).toBe("grow");
});

test.each([1, 3] as const)(
  "rule 20: a new line comes back before all others in the next visit, also in %i minute",
  async (minutes) => {
    const phone = new TalkPhone();
    const last = await opened(5, 3, { phone });
    const grown = linesGrownIn(await walkToTheEnd(last));
    expect(grown.length).toBeGreaterThan(0);
    last.close();
    phone.day = daysBefore(phone.day, -1);
    const next = await opened(6, minutes, { phone });
    const turns = (await walkToTheEnd(next)).filter(({ kind }) => /^(speak|say-after)$/.test(kind));
    const said = turns.map(({ moment }) => lineIn(moment));
    for (const line of grown.slice(0, minutes)) expect(said).toContain(line);
    const [first] = turns.filter(({ beat }) => beat === "comes-back");
    expect(grown).toContain(lineIn(first?.moment));
  },
);

test("rule 22: on Evening 2 only the cook says a dish, and it is the order of that evening", async () => {
  const talk = await opened(2, 3, { random: () => 0.9 });
  const voices = voicesIn(await walkToTheEnd(talk));
  const lists = await catalog.loadLists();
  const isDish = (line: string) =>
    lists.dishes.some(({ slug }) => line.startsWith(`order-${slug}`)) || line.startsWith("word-");
  const dishes = voices.filter(({ clip }) => isDish(clip.line));
  expect(dishes.map(({ who }) => who.id)).toEqual(["cook"]);
});

test.each(["light", "dark"])(
  "rule 26: the night of Evening 17 is dark in the %s theme and in all three lengths, and Today is as before",
  async (theme) => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    const usual = theme === "dark";
    for (const minutes of [1, 3, 6] as const) {
      const phone = new TalkPhone();
      const talk = await opened(17, minutes, { phone });
      const isDark: boolean[] = [];
      const seen = await walkToTheEnd(talk, undefined, () => isDark.push(isPageDark(talk)));
      const from = seen.findIndex(({ beat, place }) => beat === "stays-open" && place === "stall");
      const night = seen.flatMap(({ beat, place }, at) =>
        at >= from && beat === "stays-open" && place === "stall" ? [isDark[at]] : [],
      );
      expect(night.length).toBeGreaterThan(1);
      expect(night).not.toContain(false);
      expect(new Set(isDark.slice(0, from))).toEqual(new Set([usual]));
      talk.close();
      const today = new OpenTalk({ phone });
      await today.settle();
      expect(isPageDark(today)).toBe(usual);
      today.close();
    }
  },
);

test("rule 30: in one minute no sentence of Evening 4 speaks of what was left out", async () => {
  const short = await opened(4, 1);
  const words = (await walkToTheEnd(short)).map((one) => one.words).join(" ");
  expect(words).not.toMatch(/\b(fourth|four|knocking)\b/i);
  short.close();
  const long = await opened(4, 3);
  const all = (await walkToTheEnd(long)).map((one) => one.words).join(" ");
  expect(all).toMatch(/fourth/);
  expect(waysOn(long).map(nameOf)).toEqual(["One more talk now"]);
});

function linesGrownIn(seen: readonly ScreenSeen[]): readonly string[] {
  return seen.flatMap(({ kind, moment }) => (kind === "grow" ? (lineIn(moment) ?? []) : []));
}

function lineIn(moment: ScreenSeen["moment"]): string | undefined {
  if (moment === undefined) return undefined;
  if (moment.kind === "speak") return moment.line;
  return "clip" in moment ? moment.clip?.line : undefined;
}

/** Whether the ground of the page is darker than its words. */
function isPageDark({ container }: OpenTalk): boolean {
  const main = container.querySelector("main");
  if (main === null) return false;
  const { color, backgroundColor } = getComputedStyle(main);
  return lightness(backgroundColor) < lightness(color);
}

function lightness(color: string): number {
  const canvas = new OffscreenCanvas(1, 1).getContext("2d");
  if (canvas === null) throw new Error("This browser draws nothing.");
  canvas.fillStyle = color;
  canvas.fillRect(0, 0, 1, 1);
  const [red = 0, green = 0, blue = 0] = canvas.getImageData(0, 0, 1, 1).data;
  return red + green + blue;
}
