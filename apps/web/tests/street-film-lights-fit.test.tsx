import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { boxOf, type Box } from "./screen-checks.ts";
import {
  hits,
  meets,
  useStreetPage,
  mountFilm,
  jumpTo,
  isInPicture,
  lampsOverLogo,
  moonInTheWay,
} from "./street-film-harness.tsx";

useStreetPage();

test.for([
  [360, 640],
  [756, 860],
  [820, 1180],
  [640, 360],
  [667, 375],
  [844, 390],
  [1024, 700],
  [1280, 720],
  [1440, 900],
  [2560, 1300],
] as const)(
  "in a window of %i by %i the phrase of every light fits its place",
  async ([width, height]) => {
    await page.viewport(width, height);
    const { landing } = await mountFilm();
    await jumpTo("lights", landing);
    const faults: string[] = [];
    const link = landing.querySelector("#street-see-all");
    const pool = landing.querySelector(".pool");
    if (link === null || pool === null) throw new Error("The lights have no link or no pool.");
    const { left: from, top: over, width: long, height: tall } = boxOf(link);
    for (const share of [0.02, 0.25, 0.5, 0.75, 0.98])
      if (!hits(link, from + share * long, over + tall / 2)) faults.push("a light on the link");
    const texts = [...landing.querySelectorAll("#street-lights :is(h2, .row, #street-see-all)")];
    const lines = [
      ...landing.querySelectorAll("#street-lights > :is(h2, .light-hint:not(.further), a)"),
    ]
      .map(boxOf)
      .toSorted((one, other) => one.top - other.top);
    expect(lines).toHaveLength(3);
    for (const [at, line] of lines.entries())
      if (line.top + line.height > (lines[at + 1]?.top ?? height) + 1)
        faults.push("the lines over the lights lie on each other");
    const lights = [...landing.querySelectorAll<HTMLElement>(".bulb")];
    const others = [...landing.querySelectorAll("#street-bar :is(a, button)"), ...texts];
    const around = others.filter(isInPicture).map(boxOf);
    expect(around.length).toBeGreaterThan(2);
    const hasNames = width >= 1024;
    expect(seenIn(landing, ".lamp-name")).toBeUndefined();
    const overFree = seenIn(landing, ".free-mark")?.textContent;
    if (hasNames && overFree !== "3 free topics") faults.push("no word over the free lights");
    for (const [at, light] of [...lights.entries()].toReversed()) {
      const { left: lampFrom, top: lampOver, width: lampWide, height: lampHigh } = boxOf(light);
      const [middle, level] = [lampFrom + lampWide / 2, lampOver + lampHigh / 2];
      const onLamp = [-1, 0, 1].map(
        (side) => middle + side * Math.min(20, 0.3 * gapAround(lights, at)),
      );
      if (onLamp.some((x) => x > 0 && x < width && level < height && !hits(light, x, level)))
        faults.push(`a tap on light ${at + 1} meets another one`);
      light.click();
      const card = landing.querySelector(".topic-card:not(.is-out)");
      const name = card?.querySelector(".topic-name")?.textContent;
      const [tag, mark] = [seenIn(landing, ".lamp-name"), seenIn(landing, ".free-mark")];
      const inTheWay = mark === undefined ? around : [...around, boxOf(mark)];
      if (hasNames && tag?.textContent !== name) faults.push(`${name}: the light has no name`);
      if (mark !== undefined && hasNames && light.classList.contains("is-free"))
        faults.push(`${name}: the word over the free lights stays`);
      if (tag !== undefined && inTheWay.some((other) => meets(boxOf(tag), other)))
        faults.push(`${name}: the name at the light lies on the words`);
      if (tag !== undefined && (boxOf(tag).left < 0 || boxOf(tag).left + boxOf(tag).width > width))
        faults.push(`${name}: the name at the light leaves the window`);
      const boxes = (part: string) => [...(card?.querySelectorAll(part) ?? [])].map(boxOf);
      for (const part of [".topic-name", ".to-topic", ".english", ".tone-sound", ".word-meaning"]) {
        expect(boxes(part).length).toBeGreaterThan(0);
        for (const { left, top, width: wide, height: high } of boxes(part))
          if (left < 8 || left + wide > width - 8 || top + high > height)
            faults.push(`${name}: ${part} leaves the window`);
      }
      for (const part of [".topic-name", ".english", ".tone-sound"])
        for (const { left, top, width: wide, height: high } of boxes(part))
          if (![left, left + wide].every((x) => isOnRound(boxOf(pool), x, top + high / 4)))
            faults.push(`${name}: ${part} leaves the pool of light`);
      const meanings = boxes(".word-meaning");
      for (const [index, { left, width: wide }] of meanings.entries())
        if (left + wide > (meanings[index + 1]?.left ?? width))
          faults.push(`${name}: a meaning lies on the next one`);
      const picture = boxes(".topic-picture")[0];
      const words = [".topic-name", ".to-topic", ".english"].flatMap(boxes);
      if (picture !== undefined && words.some((box) => meets(box, picture)))
        faults.push(`${name}: words on the picture`);
      const phrase = [".disc", ".tone-sound"].flatMap(boxes);
      const about = [".topic-name", ".to-topic"].flatMap(boxes);
      if (about.some((box) => phrase.some((other) => meets(withRoom(box, 8), other))))
        faults.push(`${name}: the name on the phrase`);
      const access = card?.querySelector(".is-included");
      const beside = [".to-topic", ".topic-picture"].flatMap(boxes);
      if (access && beside.some((box) => meets(boxOf(access), box)))
        faults.push(`${name}: the word on the trial lies on the link or the picture`);
    }
    expect(faults.join("; ")).toBe("");
    const isTall = height > width;
    await jumpTo(isTall ? "last-light" : "door", landing);
    await expect.poll(() => (isTall ? moonInTheWay : lampsOverLogo)(landing)).toEqual([]);
  },
);

test("in both voices the meanings of a line keep apart", async () => {
  await page.viewport(360, 640);
  const { landing } = await mountFilm();
  const changeVoice = () => landing.querySelector<HTMLElement>(".change-word")?.click();
  for (const word of ["kráp", "ká"]) {
    await expect.poll(() => landing.querySelector("#street-glass")?.textContent).toContain(word);
    for (const light of landing.querySelectorAll<HTMLElement>(".bulb")) {
      light.click();
      for (const line of landing.querySelectorAll(
        ".topic-card:not(.is-out) .tone-line, .stop .say",
      ))
        expect(leastGap([...line.querySelectorAll(".word-meaning")])).toBeGreaterThan(4);
    }
    changeVoice();
  }
});

function seenIn(landing: HTMLElement, part: string): Element | undefined {
  const one = landing.querySelector(`${part}:not(.is-out)`);
  if (one === null) return undefined;
  const { visibility, display } = getComputedStyle(one);
  return visibility === "hidden" || display === "none" ? undefined : one;
}

function leastGap(texts: readonly Element[]): number {
  const boxes = texts.map((text) => {
    const words = document.createRange();
    words.selectNodeContents(text);
    return words.getBoundingClientRect();
  });
  const gaps = boxes
    .slice(1)
    .map((box, at) => ({ box, before: boxes[at] }))
    .filter(({ box, before }) => before !== undefined && box.top < before.bottom)
    .map(({ box, before }) => box.left - (before?.right ?? 0));
  return Math.min(99, ...gaps);
}

function gapAround(lights: readonly Element[], at: number): number {
  const [own, ...beside] = [lights[at], lights[at - 1], lights[at + 1]].flatMap((light) =>
    light === undefined ? [] : [middleOf(light)],
  );
  return Math.min(...beside.map((other) => Math.abs(other - (own ?? other))));
}

function middleOf(light: Element): number {
  return boxOf(light).left + boxOf(light).width / 2;
}

function isOnRound({ left, top, width, height }: Box, x: number, y: number): boolean {
  const [across, down] = [(2 * (x - left)) / width - 1, (2 * (y - top)) / height - 1];
  return across ** 2 + down ** 2 <= 1;
}

function withRoom(box: Box, room: number): Box {
  const { left, top, width, height } = box;
  return {
    ...box,
    left: left - room,
    top: top - room,
    width: width + 2 * room,
    height: height + 2 * room,
  };
}
